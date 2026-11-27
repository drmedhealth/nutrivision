# Contributing to NutriVision

Thanks for helping make nutrition coaching private and accessible.

## Ground rules

- **Local-first, always.** Do not add a backend, analytics, telemetry or third-party scripts. User data stays in the browser. Network calls go only to the AI provider the user selected.
- **Health content must be careful.** Rules in `src/lib/nutrition/` should follow mainstream guidance (ADA, DASH, KDOQI, WHO, ACOG). Cite sources in your PR. Keep the "estimates only, not medical advice" disclaimer visible.
- **Design system.** Use the CSS tokens in `src/app/globals.css`. Solid colours only, with **no gradients**. Check every change in light _and_ dark themes and at phone width.
- **Accessibility.** Aim for WCAG 2.2 AA: labelled controls, visible focus, keyboard operability, at least 4.5:1 text contrast, and `prefers-reduced-motion` respected.

## Getting started

```bash
npm install          # also installs the Husky pre-commit hook
npm run dev
```

Requires Node.js ≥ 22.12.

## Before you open a PR

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e     # optional: needs `npx playwright install chromium`
```

The pre-commit hook runs ESLint and Prettier on staged files.

## Project structure

| Path                    | Purpose                                                                                                               |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `src/app/`              | Routes (thin server components), metadata, manifest, OG image                                                         |
| `src/features/*`        | Feature modules: analyze, dashboard, planner, chat, profile, settings, demo, home                                     |
| `src/components/ui`     | Reusable, accessible primitives (Button, Field, Sheet, Segmented…)                                                    |
| `src/components/layout` | App shell, navigation, providers, command palette                                                                     |
| `src/components/three`  | R3F scenes (lazy-loaded, client-only)                                                                                 |
| `src/lib/`              | Pure, framework-free logic: `schemas.ts` (all zod schemas and types), `nutrition/`, `ai/`, `crypto/`, `db/`, `image/` |
| `src/stores/`           | zustand stores                                                                                                        |
| `e2e/`                  | Playwright smoke tests                                                                                                |

Keep logic pure and testable in `src/lib`. Components should compose it.

## Adding an AI provider

1. Add the id to `PROVIDER_IDS` in `src/lib/ai/types.ts` and metadata in `providers.ts`.
2. Implement `AIProvider` in `src/lib/ai/adapters/<name>.ts`. Map HTTP failures with `errorFromResponse` and network failures with `errorFromFetchFailure`, and always validate JSON with `parseModelJson`.
3. Register it in `createProvider` (`client.ts`).
4. Add tests with a mocked `fetch` (see `adapters/test-utils.ts`).
5. Add the API origin to the CSP `connect-src` in `render.yaml` and update the README provider matrix.

## Commit style

Use clear, imperative messages (for example `feat(planner): add budget presets`). Conventional Commits are welcome but not required.
