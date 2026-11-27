# Architecture

NutriVision is a **static, client-only** Next.js (App Router) application. `next build` runs with `output: "export"` and emits plain files to `out/`. There are no API routes, server actions or runtime server, and all state lives in the browser.

## Layers

```mermaid
flowchart TB
  subgraph Routes["src/app (thin server components)"]
    P1["/ (home)"]
    P2["/analyze"]
    P3["/dashboard"]
    P4["/planner"]
    P5["/chat"]
    P6["/profile"]
  end
  subgraph Features["src/features/* (client UI + orchestration)"]
    F1[analyze]
    F2[dashboard]
    F3[planner]
    F4[chat]
    F5[profile]
    F6[settings]
    F7[demo]
  end
  subgraph Shared["src/components"]
    UI["ui/* primitives"]
    L["layout/* shell, palette, providers"]
    T["three/* R3F scenes (lazy)"]
  end
  subgraph Stores["src/stores (zustand)"]
    S1[settings]
    S2[profile]
    S3[log]
    S4[analysis]
    S5[ui]
  end
  subgraph Lib["src/lib (pure TypeScript)"]
    SC["schemas.ts (zod + types)"]
    N["nutrition/ targets · scoring · totals"]
    A["ai/ adapters · client · retry · json · prompts"]
    C["crypto/keystore"]
    D["db/meals (idb)"]
    I["image/compress"]
  end
  Routes --> Features --> Shared
  Features --> Stores --> Lib
  Features --> Lib
```

**Rule of thumb:** `src/lib` contains no React and holds all business rules, so it is unit-tested in isolation. Features compose lib functions and stores. UI primitives know nothing about nutrition.

## Data flow: analysing a meal

```mermaid
sequenceDiagram
  actor U as User
  participant V as AnalyzeView
  participant H as useAnalyze
  participant IMG as image/compress
  participant P as AIProvider (+ retry)
  participant Z as zod
  participant S as analysis-store
  participant R as scoring/totals
  U->>V: take photo / upload
  V->>H: analyzeFile(blob)
  H->>IMG: downscale to 1280px, JPEG ≤ 900 KB
  H->>P: generateJSON(MealAnalysisLLMSchema, prompt, image, signal)
  P-->>H: raw JSON (structured output)
  H->>Z: repair + validate
  Z-->>H: MealAnalysisLLM
  H->>S: succeed(draft with per-100 g items)
  S-->>V: render items, 3D burst
  V->>R: sumItems / scoreMeal (on every edit)
  U->>V: Save to log
  V->>S: log-store.saveMeal → IndexedDB
```

## AI provider abstraction

```ts
interface AIProvider {
  generateJSON<T>(schema, messages, images?, options?): Promise<T>;
  streamText(messages, options?): AsyncGenerator<string>;
  testConnection(signal?): Promise<void>;
}
```

| Concern                                                                       | Where                                         |
| ----------------------------------------------------------------------------- | --------------------------------------------- |
| Provider-specific request shapes                                              | `lib/ai/adapters/*`                           |
| Strict JSON Schema from zod (OpenAI strict, Gemini, Ollama)                   | `lib/ai/json-schema.ts`                       |
| Tolerant JSON extraction, repair and zod validation                           | `lib/ai/json.ts`                              |
| Typed errors with friendly per-provider messages (401, 429, CORS/Ollama hint) | `lib/ai/errors.ts`                            |
| Exponential backoff with jitter, Retry-After, abortable                       | `lib/ai/retry.ts`, `client.ts#withResilience` |
| Prompts (profile-grounded, disclaimer baked in)                               | `lib/ai/prompts.ts`                           |

**Anthropic specifics** (`claude-opus-5-5`): official SDK in the browser (`dangerouslyAllowBrowser`); structured outputs through `output_config.format`; explicit `output_config.effort: "medium"`; no `temperature`, `top_p` or `top_k`; no `thinking` override (adaptive is the model default); no assistant prefill (the adapter rejects conversations that don't end on a user turn); server-side refusal fallbacks (`betas: ["server-side-fallback-2026-07-01"]`, `fallbacks: "default"`); `stop_reason` is checked for `refusal` and `max_tokens` before content is read.

Streams are retried only if they fail **before the first token**, so users never see duplicated text.

## Scoring engine

`lib/nutrition/scoring.ts` is a list of small rule functions (general, goal, glycaemic for T2D and PCOS, hypertension, CKD, cholesterol, pregnancy, allergy, diet). Each rule adds or subtracts points from a baseline of 70 and records a human-readable reason with its source. Swaps come from keyword matches (`keywords.ts`) filtered by the concerns the meal actually raised, merged with the model's swap suggestions and de-duplicated. The engine is deterministic, so the same meal and profile always give the same score.

## Persistence

| Store                | Tech                                                                     | Contents                                  |
| -------------------- | ------------------------------------------------------------------------ | ----------------------------------------- |
| Meal log             | IndexedDB `nutrivision` (`idb`), indexes `by-day` and `by-created`       | `Meal` records validated with zod on read |
| Keystore             | IndexedDB `nutrivision-keystore`                                         | Non-extractable AES-GCM `CryptoKey`       |
| Secrets              | `localStorage` `nutrivision.secrets.v1`                                  | `{ iv, ct }` per provider                 |
| Settings and profile | `localStorage` (zustand `persist`, `skipHydration`, rehydrated on mount) | Non-secret settings and profile           |

## 3D

- Canvases are loaded with `next/dynamic(..., { ssr: false })` and wrapped in an error boundary. When 3D is off, a static fallback renders instead.
- Particles use one `InstancedMesh` with per-instance colours. Layout (`burst-layout.ts`) is a pure, seeded function, so it is deterministic and unit-tested.
- Quality: `auto` uses drei's `PerformanceMonitor` to downgrade (DPR 1, fewer particles, no bloom) on sustained low FPS. Users can force `high`, `low` or `off`.
- `prefers-reduced-motion`: scenes render the settled state with `frameloop="demand"`.
- Palettes are solid colours per theme. Bloom is enabled only in dark mode at high quality.

## Theming

`next-themes` (`attribute="class"`) injects a blocking script that sets `.dark` or `.light` before paint, so there is no flash. Tokens are CSS variables in `globals.css`, mapped to Tailwind colours through `@theme inline`. Solid colours only. The `<meta name="theme-color">` tag follows the resolved theme.

## Static export notes

- `trailingSlash: true` gives every route its own `index.html`, so static hosts need no SPA rewrite.
- `scripts/flatten-segment-prefetch.mjs` (postbuild) aliases nested segment-prefetch files to the flattened names the client router requests, which avoids 404s on static hosts.
- `public/sw.js` caches the app shell and hashed assets for offline use. It never intercepts cross-origin (AI provider) requests.
