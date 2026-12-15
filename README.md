# CRUX

**Evidence-Weighted Thesis Engine, Live Hyperliquid & Multi-Asset Book X-Ray, Telegram Alert Bot, and AI Pre-Trade Firewall** — built on the [Centaur API v2](https://docs.centaur.io).

> Status: **Phase 0** (Project scaffold + live Centaur & Hyperliquid smoke-test suite). See [implementation.md](./implementation.md) for the full roadmap (Phases 0–7).

## Quickstart

```bash
git clone https://github.com/JUICEWRLD998/crux.git
cd crux
cp .env.example .env.local
# Add your free CENTAUR_API_KEY from https://app.centaur.io/settings/api-keys
npm install
npm run smoke
npm run dev
```

## Scripts

- `npm run dev` — Run the Next.js web terminal locally (`http://localhost:3000`)
- `npm run smoke` — Live API contract smoke test against Centaur API v2, Hyperliquid public `/info`, and Polymarket Gamma API
- `npm run typecheck` — Strict TypeScript check (`tsc --noEmit`)
- `npm run test` — Run unit tests (`vitest`)
- `npm run build` — Production Next.js build
