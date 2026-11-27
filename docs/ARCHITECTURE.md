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
    P7["/privacy · /terms · /support"]
  end
  subgraph Features["src/features/* (client UI + orchestration)"]
    F1[analyze]
    F2[dashboard]
    F3[planner]
    F4[chat]
    F5[profile]
    F6[settings]
    F7[demo]
    F8[food: manual · search · barcode]
    F9[onboarding]
    F10[support]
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
    S6[favorites]
    S7[body: water · weight]
    S8[confirm]
  end
  subgraph Lib["src/lib (pure TypeScript)"]
    SC["schemas.ts (zod + types)"]
    N["nutrition/ targets · scoring · totals · manual · water · weight"]
    FD["food/open-food-facts"]
    U["units · backup · support · site"]
    A["ai/ adapters · client · retry · json · prompts"]
    C["crypto/keystore"]
    D["db/ core · meals · records (idb)"]
    I["image/compress"]
  end
  Routes --> Features --> Shared
  Features --> Stores --> Lib
  Features --> Lib
```

**Rule of thumb:** `src/lib` contains no React and holds all business rules, so it is unit-tested in isolation. Features compose lib functions and stores. UI primitives know nothing about nutrition.

## Data flow: analyzing a meal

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
  H->>IMG: decode once, downscale to 1280px on white, JPEG ≤ 900 KB, thumbnail from that canvas
  H->>P: generateJSON(MealAnalysisLLMSchema, prompt, image, signal)
  P-->>H: raw JSON (structured output)
  H->>Z: repair + validate
  Z-->>H: MealAnalysisLLM
  H->>S: succeed(draft with per-100 g items)
  S-->>V: render items, 3D burst
  V->>R: sumItems / scoreMeal (on every edit)
  U->>V: add/remove items, pick date & time, Save to log
  V->>S: log-store.saveMeal (0 g items dropped) → IndexedDB
```

When the model returns no items, or the user chooses "Log food by hand", the view shows a no-food state with the add-food panel (`features/food`): Open Food Facts search, barcode lookup and manual entry all produce a per-100 g `FoodItem` via `lib/nutrition/manual.ts`.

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

`lib/nutrition/scoring.ts` is a list of small rule functions (general, goal, glycemic for T2D and PCOS, hypertension, CKD, cholesterol, pregnancy, allergy, diet conflicts, keto). Items at 0 g are filtered out first, so they never trigger rules. A meal with no counted items, or with zero calories (water, black coffee), gets grade `"na"`; the safety rules (allergy, pregnancy, diet conflicts) still run for zero-calorie items. Each rule adds or subtracts points from a baseline of 70 and records a human-readable reason with its source. Swaps come from keyword matches (`keywords.ts`) filtered by the concerns the meal actually raised, merged with the model's swap suggestions and de-duplicated. The engine is deterministic, so the same meal and profile always give the same score.

## Persistence

| Store                | Tech                                                                        | Contents                                                        |
| -------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Meal log             | IndexedDB `nutrivision` v2 store `meals`, indexes `by-day` and `by-created` | `Meal` records validated with zod on read; loaded per day range |
| Favorites            | IndexedDB `nutrivision` store `favorites`                                   | Saved meals for one-tap logging                                 |
| Water / weight       | IndexedDB stores `water` (key: day) and `weights` (index `by-day`)          | ml per day; weigh-ins (newest updates the profile)              |
| Plan and chat        | IndexedDB store `kv` (`plan.latest`, `chat.history`)                        | Latest plan and conversation                                    |
| Keystore             | IndexedDB `nutrivision-keystore`                                            | Non-extractable AES-GCM `CryptoKey`                             |
| Secrets              | `localStorage` `nutrivision.secrets.v1`                                     | `{ iv, ct }` per provider                                       |
| Settings and profile | `localStorage` (zustand `persist`, `skipHydration`, rehydrated on mount)    | Non-secret settings and profile                                 |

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
- `public/sw.js` caches the app shell and hashed assets for offline use. It never intercepts cross-origin requests (AI providers, Open Food Facts). Its `VERSION` is stamped with the build ID at postbuild. A new worker waits; `src/pwa/register.ts` shows an "Update available — Reload" toast that posts `SKIP_WAITING` and reloads once the new worker controls the page.

## Data ownership

- `lib/backup.ts`: versioned (`version: 1`) JSON format validated with zod, migration from a bare meal list, summary for the import preview, and merge-by-id or replace. API keys are never part of the data model, and the serializer strips any key-like field as a second guard.
- `features/settings/data-controls.ts`: collects/applies backups across IndexedDB and the zustand stores, and `wipeEverything()` deletes the databases, storage, caches and service worker.
- Destructive actions go through `confirmAction()` (`stores/confirm-store.ts` + `components/ui/confirm-host.tsx`, a native `<dialog>` alertdialog with optional type-to-confirm) or an undo toast.

## Units

Values are stored in metric. `lib/units.ts` converts at the UI edge (ft/in, lb, oz, fl oz) based on the `units` setting.

## Hydration

Persisted stores use `skipHydration` and rehydrate on mount. Feature views (analyze, dashboard, planner, chat) render inside `HydrationGate`, so mode-dependent UI never flashes the default demo state before saved settings load.
