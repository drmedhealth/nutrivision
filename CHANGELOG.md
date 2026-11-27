# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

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
