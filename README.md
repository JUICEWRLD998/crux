# CRUX — Evidence-Weighted Thesis Intelligence & Pre-Trade Firewall

> **Popularity is not conviction.** Centaur ranks live market theses by social reach. **CRUX** re-scores every live narrative by verified 30-day trader skill and real open holdings, stress-tests any Hyperliquid wallet or cross-asset book for hidden crowding, and blocks autonomous AI agents from buying retail exit liquidity — across **Web**, **Telegram (`@cruxii_bot`)**, and **MCP (`crux-mcp`)**.

Built on **Centaur API v2** for the **Centaur Builder Challenge**.

- **Live Web Terminal:** [cruxcentaur.vercel.app](https://cruxcentaur.vercel.app) ([Radar](https://cruxcentaur.vercel.app/radar) · [NVDA Debate](https://cruxcentaur.vercel.app/debates/7237) · [Book X-Ray](https://cruxcentaur.vercel.app/xray) · [Pre-Trade Gate](https://cruxcentaur.vercel.app/gate?asset=BTC&direction=long) · [Proof of Position](https://cruxcentaur.vercel.app/proof) · [Agents & MCP](https://cruxcentaur.vercel.app/agents))
- **Live Telegram Desk:** [@cruxii_bot](https://t.me/cruxii_bot)
- **Live Service Health:** [`/api/health`](https://cruxcentaur.vercel.app/api/health)
- **Runnable MCP Server:** `crux-mcp` (4 stdio tools for Claude Desktop, Cursor & autonomous trading agents)
- **Proof of Position + Chrome extension:** [/proof](https://cruxcentaur.vercel.app/proof) and `extension/` (CRUX for X: a live check under every tweet with a `$ticker`)

![CRUX Live Landing Page](docs/screenshots/landing.jpg)

---

## Why CRUX Exists

Social trading intelligence breaks down in three predictable places:

1. **Reach ≠ Skill:** High-follower accounts dominate narrative visibility even when their 30-day track record is poor or they only talk without holding an open position.
2. **Illusory Diversification:** Traders think 10 open perp positions mean 10 independent bets, when in reality 8 of those positions are held by the exact same crowded trader cohort and macro thesis.
3. **Unchecked AI Execution:** Autonomous trading agents read loud market takes and chase crowded retail setups straight into `Crowd Fade` exit liquidity with no falsifiable stop-loss triggers.

**CRUX turns Centaur API v2's Theses and Position Intelligence into four deterministic, live decision surfaces** backed by real market data (zero mock datasets, zero hardcoded narratives).

---

## Product Tour (Live Screenshots)

### 1. Evidence-Weighted Conviction Radar (`/radar`)
Re-scores live Centaur theses across Crypto, Equities, Commodities, Indices, and FX by **Bayesian-shrunk 30D asset-specific + 12M skill × active open holding × freshness**, exposing the exact gap between **Social Reach** and **Verified Evidence** alongside a **Thesis Graveyard** tracking which backers cut before invalidation vs. bagheld.

![Evidence-Weighted Conviction Radar](docs/screenshots/radar.jpg)

### 2. Bull vs. Bear Crux Debate Courtroom (`/debates/[id]`)
Puts opposing theses side-by-side over Centaur's `debate.crux`, comparing **Reach Balance** against **Verified 30D Skill Balance**, surfacing concrete price/expiry `wrongIf` tripwires, live web verification `contextNote` citations, Polymarket odds checks, expandable sanitized source messages, an **IC Red-Team AI Analyst**, and native **Centaur Thesis Feedback** (`POST /v2/thesis-feedback`).

![Crux Debate Courtroom](docs/screenshots/debate.jpg)

### 3. Live Hyperliquid & Multi-Asset Book X-Ray (`/xray` & `/xray/[id]`)
Paste any live **`0x` Hyperliquid mainnet address** (pulled live via `api.hyperliquid.xyz/info`) or construct a cross-asset book (Equities + Crypto + Gold). CRUX computes a **Resilience Grade (A–F)**, **Effective Independent Bets** (Herfindahl cohort overlap), pairwise hidden trader overlaps, position-by-position Crowd Fade / Invalidation diagnostics, 1-click **"Request Missing Thesis"** feedback, and mints a permanent shareable snapshot (`/xray/[id]`) with a dynamically generated **1200×630 PNG OG Card** (`/api/xray/[id]/og`).

![Live Hyperliquid Book X-Ray](docs/screenshots/xray.jpg)

**Auto-generated 1200×630 PNG Share Card** (unfurls natively on X, Discord, and Telegram):

![Generated 1200x630 PNG Book X-Ray Card](docs/screenshots/xray-og-card.png)

### 4. Pre-Trade Execution Gate & Runnable MCP Firewall (`/gate` & `crux-mcp`)
Deterministic 6-point audit for human traders and autonomous AI agents. Accepts either `{ asset, direction }` or a plain-English take (*Anti-Supertake* mode via OpenRouter AI), plus an optional `0x` Hyperliquid wallet for Check #6 (Book Independence). Outputs **`PASS` / `CAUTION` / `BLOCK`**, a **0x–1.25x Size Multiplier**, **Dynamic Thesis Stop-Loss Playbook**, **Uncrowded Specialist Alternatives**, and a runnable **`crux-mcp`** stdio server for Claude Desktop, Cursor, or custom trading bots.

![Pre-Trade Execution Gate and MCP Firewall](docs/screenshots/gate.jpg)

The **Agents & MCP** page (`/agents`) holds the copy-paste `crux-mcp` config for Claude Desktop, Cursor and the CLI, a live sample of the JSON an agent receives, and the matching Telegram commands.

![Agents and MCP setup page](docs/screenshots/agents.jpg)

### 5. Proof of Position & CRUX for X (`/proof`, `/api/proof`, `extension/`)
Anyone can post a call. CRUX checks whether the caller put money behind it. Enter an X handle and a ticker: CRUX matches the handle to the Centaur trader behind the post and shows whether they are **in the trade**, talk only, flipped sides, or have no scored position, next to their 30-day win rate, the crowd-vs-evidence gap and the live gate verdict. The page also lists every tracked caller on that ticker, ranked by who actually holds.

**CRUX for X** (Chrome, Manifest V3) runs the same check inside X. Every post with a `$ticker` gets a pill such as `CRUX $NVDA · BLOCK · gap -73 · in trade ✓` that links to the full proof. The screenshot below is the live extension script running on a real public X post: Ren's `$NVDA` call, verified as in the trade from Centaur position data.

![CRUX for X on a real X post](docs/screenshots/extension-x.jpg)

Install: download `/crux-for-x.zip` from the site (or use `extension/`), unzip, open `chrome://extensions`, turn on Developer mode, click **Load unpacked**. It works on the logged-in timeline and on logged-out post pages. Public endpoint: `GET /api/proof?asset=NVDA&handle=ren_stocks` (CORS enabled, cached 2 minutes; add `board=1` for every caller on the ticker). Verify live with `npm run verify:proof`.

![Proof of Position](docs/screenshots/proof.jpg)

### 6. Live Telegram Desk & Reason-Based Stop-Loss Monitor (`@cruxii_bot`)
Full thesis intelligence inside Telegram DMs and alpha group chats — powered by `grammY`, in-process 1200×630 PNG card rendering, and persistent `/watch` Thesis Stop-Loss diff alerts:

| Command | Live Behavior |
|---|---|
| `/start` | Interactive quick-try inline menu (`Top Hype Traps`, `X-Ray Live Whale`, `Gate BTC Long`, `NVDA Debate`, `Graveyard`) |
| `/radar [traps\|quiet\|debates\|crypto\|stocks]` | Live Reach vs. Verified Evidence Conviction Radar with 1-tap filter buttons |
| `/xray <0xAddress \| BTC long, NVDA long>` | Stress-tests any Hyperliquid wallet or custom book and sends a **1200×630 PNG X-Ray Card** |
| *(Paste bare `0x...` in DM)* | Auto-detects any Hyperliquid address and immediately runs Book X-Ray + PNG Card |
| `/check <ASSET> <long\|short>` or plain-English take | Runs the 6-check Pre-Trade Gate (`PASS` / `CAUTION` / `BLOCK`) with specialist alternatives |
| `/debate <ASSET \| thesisId>` | Bull vs. Bear Crux Scorecard (Reach vs. Verified Evidence + `wrongIf` tripwires) |
| `/ask <question>` | Grounded OpenRouter IC Red-Team Analyst citing only live Centaur evidence |
| `/watch <0xAddress \| ASSET>` | Subscribes chat to automated Thesis Stop-Loss diff alerts (invalidations, stale decay, Crowd Fade) |
| `/watchlist` & `/unwatch <target \| all>` | View or remove active watch subscriptions |
| `/graveyard` | Inspect live recently invalidated Centaur theses, backer exit discipline, and web verification citations |

---

## System Architecture

```text
┌───────────────────────────────────────────────────────────────────────────┐
│                           LIVE DATA SOURCES                               │
│  Centaur API v2 (14+ endpoints)  │  Hyperliquid /info  │  Polymarket      │
│  OpenRouter AI (grounded brief & take parser; deterministic fallback)     │
└────────────────────────────────────┬──────────────────────────────────────┘
                                     ▼
┌───────────────────────────────────────────────────────────────────────────┐
│               TYPED CLIENT & QUANTITATIVE ENGINE (src/lib/)               │
│  • centaur/client.ts   : Stale-while-revalidate TTL cache, retry, batching│
│  • centaur/sanitize.ts : Allowlist HTML sanitization & prompt-injection   │
│                          <untrusted_evidence> wrapping                    │
│  • crux/conviction.ts  : Reach vs. Verified 30D Skill & Quadrant Engine   │
│  • crux/debate.ts      : Bull vs. Bear Crux & Graveyard Exit Discipline   │
│  • crux/xray.ts        : Herfindahl Effective Independent Bets & Overlaps │
│  • crux/gate.ts        : 6-Check Deterministic Gate & Specialist Reroutes │
│  • crux/watch.ts       : Stateful Reason-Based Thesis Stop-Loss Differ    │
└───────────┬────────────────────────┬────────────────────────┬─────────────┘
            ▼                        ▼                        ▼
┌──────────────────────┐  ┌─────────────────────┐  ┌────────────────────────┐
│  Next.js 15 Web App  │  │  Telegram Bot       │  │  crux-mcp Server       │
│  /, /radar, /xray,   │  │  @cruxii_bot        │  │  stdio MCP (4 tools)   │
│  /xray/[id] + PNG OG │  │  Webhook + Polling  │  │  Claude / Cursor /     │
│  /debates/[id], /gate│  │  + Watch Cron       │  │  Autonomous Agents     │
└──────────────────────┘  └─────────────────────┘  └────────────────────────┘
```

---

## Centaur API v2 Coverage

Every endpoint is typed, cached with stale-while-revalidate TTLs, guarded against unknown query parameters (`422`), and respects the 200-item batch ceiling and explicit `null` handling (never coercing missing metrics to `0`):

| Endpoint | Used For |
|---|---|
| `GET /healthz` | Service health check (`/api/health`) |
| `GET /v2/assets` | Ticker / Hyperliquid symbol resolution & asset metadata directory |
| `GET /v2/theses` (`live` & `ended`) | Conviction Radar universe & Thesis Graveyard invalidations |
| `GET /v2/theses/{thesisId}` | Backer rosters, live `holding`, `wrongIfLevel`, `debate.crux`, `contextNote` |
| `GET /v2/assets/{assetId}/theses` | Per-asset Bull/Bear lookup for Book X-Ray, Gate, MCP & Telegram |
| `POST /v2/thesis-feedback` | Native thumbs up/down & `missing_thesis` reporting directly from the UI |
| `POST /v2/trader-performance/query` | Batched asset-specific & 12M `30D` win rate, Sharpe, and sample counts |
| `GET /v2/signals/smart-money` | Smart Money vs. Crowd opposing direction & gap scoring |
| `GET /v2/signals/crowd-fade` | Retail crowding / exit-liquidity detection across Radar, X-Ray, Gate, Watch |
| `GET /v2/signals/specialist-ideas` | Verified asset specialist setups for Anti-Supertake reroutes |
| `GET /v2/signals/early-opportunities` | Lightly held early-moving setups before crowding |
| `GET /v2/signals/leaders-book` | Top-trader consensus highlights |
| `GET /v2/signals/trending` | Net positioning delta highlights |
| `GET /v2/views` | Talk-only trade views for Talk-vs-Skin-in-the-Game ratios |
| `GET /v2/positions/open` | Live open directional books & shared trader cohort overlap vectors |
| `GET /v2/messages?ids=...` | Hydrated source posts (strictly allowlist-sanitized) |

---

## Core Quantitative Models

All four models live in [`src/lib/crux/`](src/lib/crux/) and are deterministic, explainable, and unit-tested:

1. **Evidence-Weighted Conviction (`conviction.ts`):** For every counting backer, computes Bayesian-shrunk skill $S_i$ (60% asset-specific 30D + 40% overall 30D, shrunk toward neutral when `scored < 5`) × skin-in-the-game $H_i$ (`1.0` aligned live holding, `0.35` talk-only view, `0.0` silent exit/flip) × freshness `decay`, adjusted by Smart Money / Specialist / Crowd Fade signals. Classifies every thesis into *Hype Trap*, *Quiet Conviction*, *Validated Consensus*, or *Fading / Neutral*.
2. **Effective Independent Bets (`xray.ts`):** Builds a Centaur trader & thesis cohort vector per holding and computes pairwise directional overlap $C_{ab} \in [0, 1]$ to derive Herfindahl Effective Independent Bets:
   $$N_{\text{eff}} = \frac{\left(\sum_p w_p\right)^2}{\sum_a \sum_b w_a w_b \cdot \max(\mathbb{I}[a=b], C_{ab})}$$
3. **Graveyard Exit Discipline (`debate.ts`):** Audits ended/invalidated theses to distinguish backers who cut before invalidation from bagholders still open past `end.at`.
4. **6-Check Pre-Trade Gate (`gate.ts`):** Evaluates *Evidence vs. Reach*, *Smart Money & Open Skew*, *Crowd Fade Risk*, *Talk vs. Skin-in-the-Game*, *Invalidation Radar*, and *(optional)* *Book Independence* to produce `PASS` / `CAUTION` / `BLOCK` and a deterministic size multiplier (`0x`–`1.25x`).

---

## Quick Start (10-Minute Local Setup)

### Prerequisites
- Node.js **22+** (Vercel no longer deploys Node 20)
- A free Centaur API key from [app.centaur.io/settings/api-keys](https://app.centaur.io/settings/api-keys)

### 1. Clone, Install & Configure

```bash
git clone https://github.com/JUICEWRLD998/crux.git
cd crux
npm install
cp .env.example .env.local
```

Add your Centaur key in `.env.local`:

```env
# REQUIRED
CENTAUR_API_KEY=your_centaur_api_key

# OPTIONAL — Enables streaming AI Red-Team & Anti-Supertake take parsing via OpenRouter
# (Clean deterministic fallback runs automatically if omitted)
OPENROUTER_API_KEY=your_openrouter_key
OPENROUTER_MODEL=google/gemini-3.8-flash

# OPTIONAL — Enables Telegram Bot (@cruxii_bot)
TELEGRAM_BOT_TOKEN=your_botfather_token
TELEGRAM_WEBHOOK_SECRET=any_random_secret_string
CRON_SECRET=any_random_cron_secret

# OPTIONAL — Production KV persistence (local ./data/crux-store.json fallback in dev)
KV_REST_API_URL=
KV_REST_API_TOKEN=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 2. Run the Web Terminal

```bash
npm run dev
```

Open:
- `http://localhost:3000` — Live-Data Landing Page
- `http://localhost:3000/radar` — Conviction Radar & Thesis Graveyard
- `http://localhost:3000/debates/7237` — Bull vs. Bear Debate Courtroom
- `http://localhost:3000/xray` — Live Hyperliquid & Multi-Asset Book X-Ray
- `http://localhost:3000/gate` — Pre-Trade Execution Gate
- `http://localhost:3000/agents` — Agents & MCP setup (live agent sample)
- `http://localhost:3000/proof` — Proof of Position (does the caller on X hold the trade?)

### 3. Run the Telegram Bot Locally (Long Polling)

```bash
npm run bot:dev
```

### 4. Connect the Runnable MCP Server (`crux-mcp`)

`crux-mcp` exposes CRUX's live Centaur v2 decision engine over stdio (`@modelcontextprotocol/sdk`) so Claude Desktop, Cursor, or autonomous trading agents can gate orders and inspect books directly before execution:

| MCP Tool | Inputs | Live Output |
|---|---|---|
| `evaluate_trade_gate` | `{ asset, direction }` or `{ take }`, optional `walletAddress` | `PASS` / `CAUTION` / `BLOCK`, `0x`–`1.25x` size multiplier, 6-check audit, dynamic thesis stops & specialist reroutes |
| `xray_hyperliquid_wallet` | `{ address, maxPositions? }` | Live Hyperliquid perps stress-test: Resilience Grade (`A`–`F`), Effective Independent Bets, cohort overlaps & Crowd Fade traps |
| `get_conviction_radar` | `{ assetClass?, filter?, limit? }` | Live Reach vs. Verified 30D Skill scores (`hype_traps`, `quiet_conviction`, `active_debates`) |
| `get_crux_debate` | `{ thesisId }` or `{ asset }` | Bull vs. Bear Crux scorecard, Reach vs. Evidence verdict flip, `wrongIf` tripwires & Polymarket matches |

Add to **Claude Desktop** (`claude_desktop_config.json`) or **Cursor** MCP config:

```json
{
  "mcpServers": {
    "crux": {
      "command": "npx",
      "args": ["tsx", "src/mcp/server.ts"],
      "cwd": "/absolute/path/to/crux",
      "env": {
        "CENTAUR_API_KEY": "your_centaur_api_key",
        "OPENROUTER_API_KEY": "optional_openrouter_key"
      }
    }
  }
}
```

Or run and verify directly from the CLI:

```bash
npm run mcp         # Start stdio MCP server
npm run verify:mcp  # Live client-to-server check across all 4 tools
```

Example agent prompt once connected:
> *"Before I go long BTC with $25k, run `evaluate_trade_gate` against my Hyperliquid wallet `0xf5d81a135f756ca16544e53c20fc20643ec3ad53` and show me any uncrowded specialist alternatives if it blocks."*

---

## Deploying to Vercel (24/7 Serverless Web + Telegram + Watch Cron)

1. Import `JUICEWRLD998/crux` on Vercel and add your environment variables (`CENTAUR_API_KEY`, `OPENROUTER_API_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `CRON_SECRET`, `NEXT_PUBLIC_APP_URL=https://<your-domain>.vercel.app`, and optional Upstash/Vercel KV credentials).
2. Deploy (`vercel.json` is pre-configured with 30s API route timeouts and a Hobby-safe cron trigger on `/api/cron/watch`).
3. Register the production Telegram webhook in **one command**:
   ```bash
   npm run bot:webhook -- https://<your-domain>.vercel.app
   ```
   *(To switch back to local polling anytime: `npm run bot:webhook -- --delete`.)*
4. *(Optional, for 15-minute `/watch` polling on Vercel Free Hobby tier)* Add GitHub repository secrets `CRUX_APP_URL` and `CRON_SECRET` — [`.github/workflows/watch-cron.yml`](.github/workflows/watch-cron.yml) automatically pings `/api/cron/watch` every 15 minutes 24/7.

---

## Verification & Test Suite

Every layer ships with runnable unit tests and live end-to-end verifiers:

```bash
npm run typecheck      # Strict TypeScript check
npm run lint           # ESLint (0 warnings)
npm test               # 15 Vitest unit tests (models, sanitizer, AI guardrails, watch diff, Telegram HTML)
npm run smoke          # 18 live Centaur API v2 + Hyperliquid + Polymarket endpoint checks
npm run verify:engine  # Live Radar, Debate, Hyperliquid Whale X-Ray, and Trade Gate check
npm run verify:ai      # Live OpenRouter Red-Team & Anti-Supertake parser check
npm run verify:mcp     # Live MCP stdio client-to-server verification across all 4 tools
npm run verify:bot     # Live Telegram auth + all 11 bot features including in-process PNG card rendering
```

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, `shadcn/ui` primitives
- **Data:** Centaur API v2, Hyperliquid Mainnet `/info`, Polymarket Gamma API
- **AI Layer:** OpenRouter (`google/gemini-3.8-flash` with automatic fallback + strict `<untrusted_evidence>` prompt-injection guardrails)
- **Bot & Agent Surfaces:** `grammY` (Telegram Webhook + Polling), `next/og` (`ImageResponse` 1200×630 PNG cards), `@modelcontextprotocol/sdk` (`crux-mcp` stdio server)
- **Persistence:** Upstash / Vercel KV in production with zero-config local JSON fallback in development

---

## What's Next for CRUX

CRUX is designed as an ongoing verification and risk layer on top of Centaur — not a one-off prototype. Near-term milestones:

1. **Multi-Venue Portfolio X-Ray & Execution Hooks**
   Extend Book X-Ray beyond Hyperliquid to Lighter, dYdX, Drift, and read-only CEX/brokerage portfolios, and ship drop-in pre-trade signing middleware so autonomous vaults and trading bots enforce `crux-mcp` size caps automatically before orders hit the wire.
2. **Hosted `crux-mcp` & Publishable npm Package**
   Publish `crux-mcp` to npm (`npx crux-mcp`) alongside an authenticated Streamable HTTP MCP endpoint so Claude, Cursor, LangGraph, and custom execution agents can connect in one line without cloning the repo.
3. **Historical Calibration & Brier-Score Ledger**
   Track every CRUX Reach-vs-Evidence divergence score and `BLOCK` / `PASS` verdict against forward 7-day and 30-day realized outcomes, exposing transparent backtest calibration curves and per-asset-class Bayesian shrinkage tuning.
4. **Alpha Group Desks & Automated Social Cards**
   Bring `@cruxii_bot` into multi-trader Telegram and Discord alpha rooms with shared watchlists, custom Thesis Stop-Loss severity thresholds, and instant 1200×630 PNG invalidation cards whenever a high-reach thesis breaks its `wrongIf` tripwire.
5. **Prediction Market Divergence Radar**
   Deepen Polymarket and Kalshi integration so traders can spot live mispricings where Centaur's verified 30D specialist conviction sharply diverges from live prediction market implied odds.
