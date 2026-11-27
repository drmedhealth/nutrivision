# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.2.0] - 2026-11-27

### Added

- Production domain https://getnutrivision.com (default site URL, sitemap, canonical, Render config) and real repository links.
- `/privacy`, `/terms` (with an accessibility statement) and `/support` pages; branded 404 with `noindex`.
- Donations: GitHub Sponsors, Ko-fi, Buy Me a Coffee, BTC and ETH with build-time QR codes and pinned addresses; `.github/FUNDING.yml`.
- First-run onboarding (welcome, quick profile, add a key or use the demo) and a "Using a default profile" notice next to scores until a profile is saved.
- Add food without a photo: manual entry (per 100 g or per portion), Open Food Facts search and barcode lookup (`BarcodeDetector` camera scan where supported, typed barcode everywhere). Open Food Facts is credited (ODbL).
- Dedicated "No food detected" state; date and time picker when saving so meals can be logged to past days.
- Dashboard date navigation (previous/next day, month calendar with logged-day markers, `?day=` links) with history beyond 7 days and a 7/30-day trend.
- Edit saved meals (items, portions, meal type, date and time), "Log again", and favorites.
- Water tracking (computed or custom daily goal, quick-add, ring) and a weight log with a trend chart that updates the profile weight and targets.
- Metric / US units for height, weight, portions and water (stored in metric).
- Planner: the latest plan is saved and restored, with copy, print, clear and "Log" for planned meals; demo plans respect the Days slider.
- Chat history is saved on the device with a Clear button.
- Backup/restore: versioned JSON export (never includes API keys), import with validation, migration, preview and merge or replace; "Delete all my data".
- Mobile header menu, demo/live badge on mobile, footer links (GitHub, star, report an issue, privacy, terms, support).
- Service worker "Update available — Reload" prompt.

### Changed

- Items at 0 g are not counted, scored, used by allergen or pregnancy rules, or saved; Save is disabled until something has a portion above 0.
- Zero-calorie meals (water, black coffee) are "n/a" instead of 0/poor.
- Images are decoded once (the thumbnail comes from the compressed copy), transparent PNGs get a white background, and undecodable formats such as HEIC/AVIF show a friendly message (`createImageBitmap`, then `<img>` fallback).
- Dropping an image in demo or no-key mode no longer navigates away.
- Feature pages wait for saved settings to load, so users with a key no longer see a flash of demo mode.
- All destructive actions use an accessible confirm dialog or an undo toast (no `window.confirm`).
- Planner shows diet labels instead of raw values; "Private by design" links to the privacy page; consistent US spelling ("Analyze", "fiber").
- IndexedDB schema v2 (favorites, water, weights, key/value stores) with an automatic upgrade from v1.
- Filtered the upstream `THREE.Clock` deprecation warning logged by React Three Fiber.

## [0.1.0] - 2026-11-27

### Added

- Meal photo analysis (camera, upload, drag and drop) with on-device compression and EXIF stripping.
- Itemised nutrition (macros, fibre, sugar, sodium and key micronutrients) with confidence scores, editable items and portions, and live totals.
- Deterministic, explainable condition-aware meal score for type 2 diabetes, PCOS, hypertension, CKD, high cholesterol, pregnancy, allergies and diet styles, with swap suggestions.
- Health profile with Mifflin-St Jeor targets.
- IndexedDB daily log, macro rings, remaining budget and 7-day trend chart.
- Streaming AI meal planner with a parsed shopping list.
- "Ask NutriVision" streaming chat grounded in the profile and today's log.
- BYOK provider layer for Anthropic (default `claude-opus-5-5`), OpenAI, Google Gemini, OpenRouter and Ollama, with AES-GCM key storage, test connection, retries with backoff, cancellation and JSON repair with zod validation.
- Demo mode with sample meals, plan and chat.
- 3D hero and "nutrient burst" scenes (R3F, GPU instancing, adaptive quality, reduced-motion support).
- Light, dark and system themes; command palette; keyboard shortcuts; toasts; installable PWA with offline shell.
- Static export with a Render Blueprint, security headers, CI, unit and e2e tests.

[Unreleased]: https://github.com/drmedhealth/nutrivision/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/drmedhealth/nutrivision/releases/tag/v0.2.0
