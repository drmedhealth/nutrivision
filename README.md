# NutriVision

**Snap a meal. Get condition-aware nutrition coaching.**

NutriVision is an open-source, local-first web app (installable PWA) that analyzes food photos with a vision LLM, estimates nutrition per item, and scores each meal for your health profile. It adapts to type 2 diabetes, PCOS, hypertension, chronic kidney disease, high cholesterol and pregnancy. It runs entirely in your browser with **your own AI key**. There is no backend, no account and no tracking.

[![CI](https://github.com/drmedhealth/nutrivision/actions/workflows/ci.yml/badge.svg)](https://github.com/drmedhealth/nutrivision/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-84cc16.svg)](LICENSE)
[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/drmedhealth/nutrivision)

**Live app:** [getnutrivision.com](https://getnutrivision.com) · ⭐ [Star on GitHub](https://github.com/drmedhealth/nutrivision)

> [!IMPORTANT]
> NutriVision gives **estimates only**. It is **not medical or dietetic advice**. Always consult a registered dietitian or your clinician, especially for **CKD**, **pregnancy**, diabetes medication or eating disorders.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/home-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/home-light.png">
  <img alt="NutriVision home page: the headline 'Snap a meal. Know what it means for your health.' next to a 3D food orb surrounded by nutrient spheres" src="docs/screenshots/home-dark.png">
</picture>

| Meal analysis (dark)                                                                                                                                                   | Daily log (light)                                                                                                                                                 |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![Demo salmon bowl analyzed: the 3D nutrient burst settling into macro rings beside 628 kcal, protein, carbs, fat and fiber totals](docs/screenshots/analyze-dark.png) | ![Dashboard with two demo meals logged: calorie and macro rings, the meal list with scores, and the remaining daily budget](docs/screenshots/dashboard-light.png) |

| Mobile (dark)                                                                                                                | Support page (light)                                                                                                                          |
| ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| ![Home page on a 390 px phone with the hero, call-to-action buttons and bottom navigation](docs/screenshots/mobile-dark.png) | ![Support page with GitHub Sponsors, Ko-fi and Buy Me a Coffee buttons and Bitcoin and Ethereum QR codes](docs/screenshots/support-light.png) |

<sub>Captured from [getnutrivision.com](https://getnutrivision.com) in demo mode (version 0.2.0).</sub>

---

## Features

- **Snap or upload a meal.** Use the camera (`<input capture>` on phones, live `getUserMedia` preview on desktop), an upload, or drag and drop. Images are decoded once, downscaled, JPEG-compressed (transparent areas filled white) and stripped of EXIF/GPS data on your device before anything is sent. Formats the browser can't decode (often HEIC/AVIF) get a clear message.
- **Itemized nutrition.** Each food gets a gram estimate plus calories, protein, carbs, fat, fiber, sugar, saturated fat, sodium, potassium, phosphorus, cholesterol, calcium, iron, vitamin C and folate, with a confidence score.
- **Editable results.** Rename items, nudge portions or remove items (with undo). Items set to 0 g are not counted, scored or saved. Totals, the 3D view and the score recalculate instantly.
- **Add food without a photo.** Search **Open Food Facts**, look up a **barcode** (camera scanning via the built-in `BarcodeDetector` where available, or type the number), or enter values by hand per 100 g or per portion. If the model finds no food, a dedicated "No food detected" state offers the same options.
- **Condition-aware meal score (0–100).** A deterministic, explainable rule engine covers glycemic load for diabetes and PCOS, sodium for hypertension, potassium, phosphorus and protein for CKD, saturated fat for cholesterol, food-safety warnings for pregnancy, allergens, and diet-style conflicts (vegan, keto, halal and more). Each result comes with reasons and concrete **swap suggestions**. Zero-calorie items (water, black coffee) get "n/a" instead of a misleading 0.
- **Health profile and targets.** A short first-run onboarding (or the full profile page) sets daily targets from **Mifflin-St Jeor** × activity factor, adjusted for your goal, pregnancy trimester and conditions. Until you save a profile, scores show "Using a default profile".
- **Metric or US units.** cm/kg/g/ml or ft-in/lb/oz/fl oz everywhere; values are stored in metric.
- **Daily log for any day.** Meals are stored in IndexedDB. Navigate day by day or with a month calendar, log to past days with a date and time picker, open any saved meal to edit items, portions, meal type and time, **log again**, and keep **favorites** for one-tap logging. The dashboard shows macro rings, remaining budget and a 7- or 30-day trend.
- **Water and weight.** A daily water goal (suggested from your weight and activity, or your own) with quick-add buttons and a ring; a weight log with a trend chart that updates your profile weight and targets.
- **AI meal planner.** Stream a 1–7 day plan that fits your targets, budget and cuisines, with a checkable **shopping list**. The latest plan is saved on your device; copy, print, or log any planned meal.
- **"Ask NutriVision" chat.** A streaming coach grounded in your profile and today's log. The conversation is saved on your device until you clear it.
- **Your data, your control.** Export everything (except API keys) to a versioned JSON backup, import it with a preview and merge or replace, or **delete all your data** in one step.
- **Demo mode.** Sample meals with pre-computed analyses, a sample plan (trimmed to the days you pick) and canned chat let you try everything with no key.
- **3D "nutrient burst".** When a meal is analyzed, a procedural food orb explodes into GPU-instanced nutrient spheres, sized by macro grams and colored per macro, which then settle into 3D macro rings. Quality is adaptive (auto, high, low or off) and drops automatically on low FPS. The scene respects `prefers-reduced-motion`.
- **Polish.** Light, dark and system themes with no flash on load, solid-color design tokens, a ⌘K command palette, keyboard shortcuts, accessible dialogs, toasts with undo, a mobile menu, and an offline-capable PWA that shows an "Update available" prompt for new versions.

## How BYOK (Bring Your Own Key) works

1. Open **Settings** (⚙ or <kbd>Ctrl/⌘</kbd>+<kbd>,</kbd>) and pick a provider.
2. Paste your API key and optionally change the model. Then **Test connection**.
3. The key is encrypted with **AES-GCM (256-bit)** using a **non-extractable device key** generated by Web Crypto and kept in IndexedDB. Only the ciphertext goes into `localStorage`.
4. When you analyze, plan or chat, the browser calls the provider's API **directly**. NutriVision has no server, so your key, photos and health data never pass through us.
5. **Clear keys** deletes all ciphertext _and_ rotates the device key.

### Provider matrix

| Provider                | Default model               | Vision             | JSON mode used                              | Streaming               | Notes                                                                                                      |
| ----------------------- | --------------------------- | ------------------ | ------------------------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------- |
| **Anthropic** (default) | `claude-opus-5-5`           | ✅                 | Structured outputs (`output_config.format`) | ✅ SSE via official SDK | Uses `@anthropic-ai/sdk` with `dangerouslyAllowBrowser`, `effort: "medium"`, server-side refusal fallbacks |
| OpenAI                  | `gpt-5.5`                   | ✅                 | `response_format: json_schema` (strict)     | ✅ SSE                  | Chat Completions API                                                                                       |
| Google Gemini           | `gemini-3.8-flash`          | ✅                 | `responseMimeType` + `responseJsonSchema`   | ✅ SSE                  | `x-goog-api-key` header                                                                                    |
| OpenRouter              | `anthropic/claude-opus-5.5` | Model-dependent    | `json_schema` (OpenAI-compatible)           | ✅ SSE                  | Any routed model                                                                                           |
| Ollama (local)          | `llama3.2-vision`           | Vision models only | `format: <JSON schema>`                     | ✅ NDJSON               | Fully offline, needs `OLLAMA_ORIGINS`                                                                      |

All model names are editable. Every JSON response is repaired if needed (code fences, trailing commas, truncation) and then **validated with zod** before use. Transient failures (429, 5xx, network) retry with exponential backoff and jitter. Every request can be cancelled.

### Ollama setup (local, free, offline)

```bash
ollama pull llama3.2-vision
# Allow the browser origin(s) that will call Ollama, then restart it:
# macOS / Linux
OLLAMA_ORIGINS="http://localhost:3000,https://getnutrivision.com" ollama serve
# Windows (PowerShell)
$env:OLLAMA_ORIGINS="http://localhost:3000,https://getnutrivision.com"; ollama serve
```

In Settings, choose **Ollama** and keep the base URL `http://localhost:11434` (or change it). If you self-host with a custom Ollama URL, add it to the CSP `connect-src` in `render.yaml`.

## Privacy and threat model

The full, plain-language policy is at [getnutrivision.com/privacy](https://getnutrivision.com/privacy/).

| Data                                           | Where it lives                                                              | Leaves the device?                                                           |
| ---------------------------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| API keys                                       | `localStorage`, AES-GCM encrypted; device key non-extractable in IndexedDB  | Only in HTTPS requests to the provider you chose; never in backups           |
| Meal log, favorites, water, weight, plan, chat | IndexedDB                                                                   | Chat history and today's meals are included in chat prompts to your provider |
| Profile and settings                           | `localStorage`                                                              | A profile summary is included in prompts to your provider                    |
| Photos                                         | Memory, then compressed on device (a small thumbnail is kept with the meal) | Sent only to your provider for analysis                                      |
| Food search text / barcodes                    | Not stored                                                                  | Sent to Open Food Facts when you search or look up a barcode                 |

**Protects against:** casual disclosure of keys (devtools glances, synced or backed-up storage, copied browser profiles) and any server-side breach (there is no server).

**Does not protect against:** malicious code running in this origin (XSS), malicious browser extensions, or someone with access to your unlocked device. A strict CSP (see `render.yaml`) and the absence of third-party scripts reduce XSS risk. Your provider's own data policies apply to requests you send. See [SECURITY.md](SECURITY.md).

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Your browser (no backend)"]
    UI["Next.js App Router UI<br/>(features/*, components/ui)"]
    Stores["zustand stores"]
    Logic["Pure domain logic<br/>targets · scoring · totals · units · backup"]
    AI["AI layer (lib/ai)<br/>adapters · retry · JSON repair · zod"]
    KS["Keystore<br/>AES-GCM + IndexedDB device key"]
    DB[("IndexedDB<br/>meals · favorites · water · weight · plan · chat")]
    LS[("localStorage<br/>settings · profile · ciphertext")]
    R3F["R3F scenes<br/>instanced particles"]
  end
  UI --> Stores --> Logic
  UI --> R3F
  Stores --> DB
  Stores --> LS
  AI --> KS --> LS
  UI --> AI
  AI -->|HTTPS, direct| P1["Anthropic"]
  AI --> P2["OpenAI"]
  AI --> P3["Gemini"]
  AI --> P4["OpenRouter"]
  AI -->|http://localhost:11434| P5["Ollama"]
  UI -->|search text / barcode| OFF["Open Food Facts"]
```

More detail is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Quick start

Requirements: **Node.js ≥ 22.12** and npm.

```bash
git clone https://github.com/drmedhealth/nutrivision.git
cd nutrivision
npm install
npm run dev          # http://localhost:3000
```

| Script                                  | What it does                                                             |
| --------------------------------------- | ------------------------------------------------------------------------ |
| `npm run dev`                           | Development server                                                       |
| `npm run build`                         | Static export to `out/` (plus post-build prefetch fix and SW versioning) |
| `npm run preview`                       | Serve `out/` locally on port 4173                                        |
| `npm run lint` / `typecheck` / `format` | ESLint (zero warnings), `tsc --noEmit`, Prettier                         |
| `npm test`                              | Vitest + React Testing Library unit tests                                |
| `npm run test:e2e`                      | Playwright smoke tests (run `npm run build` first)                       |
| `npm run icons`                         | Regenerate the PWA icon set and favicon (no external assets)             |

No environment variables are required. `NEXT_PUBLIC_SITE_URL` (see `.env.example`) overrides the site URL used for canonical, sitemap and OpenGraph URLs; it defaults to `https://getnutrivision.com`, so builds never point at localhost.

## Deploy

### Render (recommended)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/drmedhealth/nutrivision)

The included [`render.yaml`](render.yaml) Blueprint creates a **Static Site** with these settings:

- Build: `npm ci && npm run build`, publish `./out`
- `NEXT_PUBLIC_SITE_URL=https://getnutrivision.com` (forks: change to your own domain)
- Security headers: a CSP whose `connect-src` allows only the provider APIs, Open Food Facts and local Ollama, `X-Frame-Options: DENY`, `Referrer-Policy`, a `Permissions-Policy` with `camera=(self)`, HSTS and COOP
- Long-lived caching for hashed assets, `no-cache` for the service worker

### Custom domain (Render + Hostinger DNS)

1. In Render, open the static site → **Settings → Custom Domains** and add `getnutrivision.com` and `www.getnutrivision.com`. Render shows the target host (e.g. `nutrivision.onrender.com`).
2. In Hostinger **DNS / Nameservers** for the domain:
   - Apex `@`: add an **ALIAS** (or ANAME/CNAME-flattening) record to the Render host. If Hostinger only offers A records for the apex, use the A record IP that Render lists for custom domains.
   - `www`: add a **CNAME** to the Render host.
   - Remove any conflicting A/AAAA/CNAME records for `@` and `www`.
3. Back in Render, click **Verify**. Render issues TLS certificates automatically and redirects `www` to the apex (set the apex as primary).
4. Keep `NEXT_PUBLIC_SITE_URL` equal to the primary domain and redeploy if you change it.

### Anywhere else

`out/` is plain static files. Any static host (Netlify, Cloudflare Pages, GitHub Pages, nginx) works. Copy the headers from `render.yaml`.

## Support the project

NutriVision is free and open source, and you use your own AI key, so there's nothing to pay for. If it helps you, donations help cover hosting and development time. Thank you!

- [GitHub Sponsors](https://github.com/sponsors/drmedhealth)
- [Ko-fi](https://ko-fi.com/drnileshlp)
- [Buy Me a Coffee](https://buymeacoffee.com/drnileshlp)
- **Bitcoin (BTC, native SegWit bc1):** `bc1q9zzd3725w54uxh6wuty4cw2ua0myk8m42hr86t`
- **Ethereum (ETH, Ethereum mainnet only):** `0xDaE66ac4dB7FF14EE7ceEEBaAa6d5a916fB30E0d`

> [!WARNING]
> Only send to the addresses shown on the official site (getnutrivision.com) or the official GitHub repo (github.com/drmedhealth/nutrivision). Forks may change them.

QR codes are on the [support page](https://getnutrivision.com/support/). Starring the repo, reporting bugs and contributing help too.

## Roadmap

- [ ] Glucose tracking with correlation views
- [ ] Recipe mode (multi-photo, per-serving breakdown)
- [ ] CSV export of the meal log
- [ ] i18n
- [ ] On-device vision model (WebGPU) for fully offline analysis
- [ ] Optional peer-reviewed reference tables per condition, with citations in the UI

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md). For security issues, see [SECURITY.md](SECURITY.md). Bugs and ideas: [open an issue](https://github.com/drmedhealth/nutrivision/issues/new/choose).

## Credits

- Packaged-food data: [Open Food Facts](https://world.openfoodfacts.org), available under the [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/1-0/).
- Developed by **Dr. Nilesh Panchal**.

## Disclaimer

NutriVision provides **estimates for general education only**. Food recognition and portion estimates can be wrong, and nutrient values are approximations. It does **not** diagnose, treat or replace professional care, and it is not FDA-cleared. **Consult a registered dietitian** or your healthcare provider before changing your diet, and especially if you have chronic kidney disease, are pregnant, take glucose-lowering medication or have a history of disordered eating. In an emergency, call your local emergency number. See the [terms](https://getnutrivision.com/terms/).

## License

[MIT](LICENSE) © NutriVision contributors
