# ASTRA — Your Personal Cosmic Guide

Free, local-first astrology app. React + TypeScript + Vite. No paid services, accounts or API keys needed.

## Run
    npm install
    npm run dev      # http://localhost:5173
    npm test         # engine tests
    npm run build

## What works today (all computed, nothing fabricated)
- Western natal chart (tropical; Placidus / Whole Sign / Equal), aspects, wheel
- Vedic kundli (Lahiri sidereal, whole-sign), North/South Indian charts, D9/D10, nakshatras, Vimshottari dasha (maha/antar/pratyantar), graha drishti, yogas with rules, Sade Sati, Gochar
- Vedic vs Western comparison, transit-based daily readings
- Numerology (Pythagorean, with calculation shown), tarot (78 cards, crypto-random), cosmic calendar (moon phases, eclipses, stations, ingresses), journal, library, synastry aspects, on-device palm photo quality check
- Birth data, journal and readings stay in browser localStorage; export/delete in Settings

## Free stack
astronomy-engine (MIT ephemeris) · Open-Meteo geocoding (no key; only the typed place name is sent) · browser Intl tz database for historical DST.

## Not implemented (shown as setup states, never faked)
Auth/sync (Supabase free tier; swap `src/lib/store.ts`), palm line detection, payments, admin, Ashtakoota, composite/progressions/solar return, Chiron, other ayanamsas, push/email notifications.

## Accuracy notes
Lahiri ayanamsa is the standard formula (arc-second level). Rahu/Ketu use the mean node. Planetary positions are astronomy-engine apparent geocentric. Swiss Ephemeris was not used because of its AGPL/commercial licence.

## AI Astrologer
Runs in the visitor's browser with [WebLLM](https://github.com/mlc-ai/web-llm) (needs WebGPU). The model downloads once and is cached; chart data and questions are not sent to any server. Small models can make mistakes. Llama models are under Meta's Llama Community License ("Built with Llama").

## Deploy
Pushing to `main` builds, tests and publishes to GitHub Pages (`.github/workflows/deploy.yml`). In the repository, set Settings → Pages → Source to "GitHub Actions".
