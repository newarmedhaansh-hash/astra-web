# ASTRA — Your Personal Cosmic Guide

Free, local-first astrology app. React + TypeScript + Vite. No paid services, accounts or API keys needed.

## Run
    npm install
    npm run dev      # http://localhost:5173
    npm test         # engine tests
    npm run build

## Features (all computed or typed by you, nothing faked)
- **Birth charts:** Western (Placidus / Whole Sign / Equal, aspects, Chiron, nodes) and Vedic (Lahiri, Raman, KP or Fagan-Bradley; North/South Indian wheels; D1–D30 vargas; nakshatras; Vimshottari dasha; yogas and doshas with their rules; Ashtakavarga; Sade Sati; Gochar), side by side, never merged
- **Timing:** transits, solar return, secondary progressions
- **Reports and horoscopes:** daily to yearly, by sign or personalised, with share cards
- **Compatibility:** Ashtakoota (36 points), synastry, composite, numerology
- **Palm reading:** on-device hand detection; you trace the lines; report, history, comparison, optional photo storage
- **Tarot, numerology, cosmic calendar** (with `.ics` reminders), **library, journal, in-app notifications**
- **AI Astrologer:** grounded in the calculated chart

Birth data, journal, readings and photos stay in the browser; export, import and delete are in Settings.

## Free stack
astronomy-engine (MIT ephemeris) · Chiron integrated from NASA/JPL Horizons reference states · Open-Meteo geocoding (no key; only the typed place name is sent) · MediaPipe Hand Landmarker · browser Intl tz database for historical DST.

## Not included
Sign-in and cross-device sync, payments, admin dashboard, push or email notifications (each needs a server), languages other than English, and automatic palm line detection.

## Accuracy notes
Lahiri ayanamsa is the standard formula (arc-second level). Rahu/Ketu use the mean node. Planetary positions are astronomy-engine apparent geocentric. Swiss Ephemeris was not used because of its AGPL/commercial licence.

## AI Astrologer
Runs in the visitor's browser with [WebLLM](https://github.com/mlc-ai/web-llm) (needs WebGPU). One model is used, Llama 3.2 3B (about 1.8 GB). It downloads once and is cached; chart data and questions are not sent to any server. Small models can make mistakes. Llama models are under Meta's Llama Community License ("Built with Llama").

## Deploy
Pushing to `main` builds, tests and publishes to GitHub Pages (`.github/workflows/deploy.yml`). In the repository, set Settings → Pages → Source to "GitHub Actions".
