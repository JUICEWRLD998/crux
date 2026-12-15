# CRUX — Implementation Plan

> **Evidence-Weighted Thesis Engine, Live Hyperliquid & Multi-Asset Book X-Ray, Telegram Alert & X-Ray Bot, and AI Agent Pre-Trade Firewall**
>
> Built for the **Centaur Builder Challenge** (Dec 2–16, 2026) on Centaur API v2 & MCP.

---

## 1. Product Thesis & Why CRUX Wins

Centaur’s own research establishes three truths about social trading intelligence:
1. **The Verification Gap:** Audience size has zero correlation with trading performance — *capital should follow evidence, not popularity*.
2. **Leaderboards Mislead:** Past return rank has ~0.02 out-of-sample correlation; sustainable edge comes from **hit rate + independence** (uncorrelated bets).
3. **The Take Is Not the Trade:** Plain-English AI baskets collapse into ~0.91-correlated macro beta; real alpha lives in **trade expression, trade management (knowing when a thesis breaks), and portfolio construction**.

Yet Centaur’s brand-new **Theses** API (shipped Dec 4, 2026) ranks live theses by `importance`, which is weighted by **`reachWeight × boost × decay` (audience reach)**.

**CRUX closes that exact gap across three unified surfaces powered by one shared engine:**

| Surface | What it does | Why judges care |
|---|---|---|
| **1. Interactive Web Terminal** | **Conviction Radar** (Reach vs. Evidence Quadrant), **Crux Debate Courtroom** (Bull vs. Bear re-weighted by verified asset-specific skill + real open holdings), **Thesis Graveyard** (Exit Discipline — who exited before `end.at` vs. who bagheld), **Live Book X-Ray** (any Hyperliquid wallet or multi-asset Crypto/Stocks/Commodities/FX book + Effective Independent Bets overlap graph + Shareable OG Cards), and **Pre-Trade Gate** + **AI Red-Team Analyst**. | Deepest possible use of Centaur’s newest Dec 4 `Theses` + all 6 `Position Intelligence` views + `Trade Views` + `Trader Performance` + `thesis-feedback` write-back. Zero cold-start empty states. |
| **2. Telegram Bot (`@CruxCentaurBot`)** | Native commands in DMs and trading group chats: `/xray <0xAddress>`, `/check <ASSET> <long|short>`, `/debate <ASSET>`, `/ask <question>` (grounded AI Red-Team), and **`/watch` (Live Thesis Stop-Loss Alerts)** — pings when a thesis backing your position gets `invalidated`/`stale`, when top specialists silently exit (`holding` → `null`), or when `Crowd Fade` triggers. Replies with crisp generated PNG report cards. | Puts Centaur’s verified intelligence *where traders already live* (Telegram alpha chats). Every `/xray` or `/check` in a group chat is organic distribution & reach (25% of rubric). Works with polling on free keys (no partner-only webhook blocker). |
| **3. AI Layer + MCP Pre-Trade Firewall** | **(a) Grounded AI Analyst:** Plain-English *"Anti-Supertake"* Take → Verified Specialist Expression translator + streaming IC Red-Team cross-examination on any Debate or Wallet X-Ray (with graceful deterministic fallback if no LLM key is set). **(b) Drop-in MCP Server (`crux-mcp`):** Exposes `evaluate_trade_gate`, `xray_wallet`, `get_conviction_radar`, and `get_crux_debate` so Claude, Cursor, Virtuals, or Hyperliquid agents must pass Centaur verification before risking capital. | Turns Centaur from passive analytics into an **active decision & risk firewall** for both humans and autonomous AI trading agents. |

### Rubric Alignment (25% Each)
- **Centaur data drives it (25%):** 14+ Centaur v2 endpoints actively compute re-weighted conviction scores, portfolio overlap math, exit discipline, Telegram stop-loss alerts, and deterministic PASS/CAUTION/BLOCK gates. Remove Centaur and 0% of CRUX exists.
- **Originality, creativity, and reach (25%):** First Reach-vs-Evidence thesis re-scorer, first live Hyperliquid + Multi-Asset Thesis X-Ray with shareable X/Telegram PNG cards, first Thesis Exit Discipline forensics, and first AI Agent Pre-Trade Firewall.
- **Works end to end (25%):** Live production deployment (Next.js on Vercel + live Telegram Bot + runnable MCP server), 100% live Centaur + Hyperliquid public API data, zero partner-only blockers, smart server caching.
- **Docs and demo (25%):** 75-second X submission video X-raying a real live Hyperliquid whale + showing Radar, Debate, TG Bot, and AI Agent Block; clean 10-minute README (`clone → set CENTAUR_API_KEY → npm run dev`).

---

## 2. How AI and the Telegram Bot Fit In (Without Adding Bloat)

### Why AI Is a Genuine Multiplier Here (With Strict Guardrails)
- **Deterministic Core First:** Conviction Scores, Effective Independent Bets, Crowd Fade / Smart Money verdicts, Exit Discipline, and Pre-Trade Gate PASS/CAUTION/BLOCK are **100% deterministic TypeScript math** — reproducible, auditable, zero hallucinations.
- **Grounded AI Layer On Top:** Uses an LLM (Gemini 2.5 Flash / OpenAI / Anthropic via Vercel AI SDK — **single configurable env var, completely optional with deterministic fallback**) strictly for four high-value tasks:
  1. **Plain-English Take → Specialist Expression ("Anti-Supertake"):** Maps a user's plain-English market idea (*"AI power bottlenecks cap datacenter GPUs"*) to live Centaur theses, flags crowded consensus expressions, and surfaces less-crowded `Specialist Ideas` / `Early Opportunities`.
  2. **IC Red-Team Brief & Interactive Q&A:** Synthesizes structured Centaur debate/X-Ray payloads + cited source messages + `contextNote` web checks into a sharp institutional memo and answers follow-up questions in Web & Telegram (`/ask`).
  3. **Optional Polymarket Catalyst Matcher:** Semantically links active Centaur macro/crypto theses to live Polymarket events (public Gamma API, no key needed) to highlight **Verified Trader Conviction vs. Prediction Market Odds Divergence** (shown only when a high-confidence match exists).
  4. **Strict Prompt-Injection Defense:** Per Centaur’s security warning, all thesis text, `contextNote`, and `source.preview.text` are treated strictly as untrusted data inside `<untrusted_evidence>` XML boundaries and HTML-sanitized before display.

### Why the Telegram Bot Is a Genuine Multiplier Here
- **Zero duplicated logic:** Built with `grammY` calling the **exact same `src/lib/crux/` core engine** and PNG card generator (`@vercel/og` / `satori`) as the web app.
- **Solves the Retention + Distribution loop:**
  - In **group chats**, anyone running `/xray 0x...` or `/check SOL long` drops a visual Centaur-powered PNG verdict card straight into the chat with a deep link to the interactive web app.
  - In **DMs / Watchlists**, `/watch <0xAddress | ASSET>` powers a real **Thesis Stop-Loss ("Reason Stop")** monitor via a lightweight background poller (using standard read scopes — works on any free key, no `webhooks.manage` partner gate required!).
- **Dual execution mode:** Supports both webhook mode (`/api/telegram/webhook` for zero-cost Vercel production) and local long-polling (`npm run bot:dev` for instant local verification).

---

## 3. System Architecture

```text
                      ┌──────────────────────────────────────────┐
                      │         External Live Data Layer         │
                      ├────────────────────┬─────────────────────┤
                      │  Centaur API v2    │ Free Public APIs    │
                      │  (14+ endpoints,   │ • Hyperliquid /info │
                      │   standard free    │ • Polymarket Gamma  │
                      │   read scopes)     │ • Public Candles    │
                      └─────────┬──────────┴──────────┬──────────┘
                                │                     │
                                ▼                     ▼
         ┌──────────────────────────────────────────────────────────────┐
         │      Shared CRUX Core Engine  (src/lib/crux/*)               │
         │  • Centaur Client + Directory Cache + Rate-Limit Guard       │
         │  • Evidence-Weighted Conviction Scorer (Reach vs. Evidence)  │
         │  • Thesis Graveyard & Exit-Discipline Analyzer               │
         │  • Hyperliquid + Multi-Asset Book X-Ray & Overlap Math       │
         │  • Deterministic Pre-Trade Execution Gate (PASS/WARN/BLOCK)  │
         │  • Grounded AI Red-Team Analyst (Optional LLM + Fallback)    │
         │  • Satori / OG Visual Report Card Renderer (Web + TG PNG)    │
         │  • Watchlist & Thesis-Stop Diff Poller (SQLite / KV Store)   │
         └──────────┬───────────────────────┬───────────────────────┬───┘
                    │                       │                       │
                    ▼                       ▼                       ▼
         ┌────────────────────┐  ┌────────────────────┐  ┌────────────────────┐
         │  Next.js Web App   │  │   Telegram Bot     │  │  CRUX MCP Server   │
         │  (App Router UI)   │  │   (grammY)         │  │  (stdio / HTTP)    │
         │  • Conviction Radar│  │  • /xray <0x|book> │  │  • evaluate_trade  │
         │  • Crux Debates    │  │  • /check <A> <dir>│  │  • xray_wallet     │
         │  • Book X-Ray      │  │  • /debate <ASSET> │  │  • conviction_radar│
         │  • Trade Gate + AI │  │  • /watch (alerts) │  │  • crux_debate     │
         │  • /xray/[id] OG   │  │  • /ask (AI brief) │  │  (Claude/Cursor/   │
         └────────────────────┘  └────────────────────┘  │   Trading Agents)  │
                                                         └────────────────────┘
```

---

## 4. Tech Stack & Repository Layout

- **Framework:** Next.js 15 (App Router, TypeScript, Tailwind CSS)
- **Visualization:** Recharts / custom SVG interactive Quadrant & Overlap Graph + Lucide icons
- **Visual Cards:** `next/og` (`satori` + `@resvg/resvg-js` for Telegram PNG buffer reuse)
- **Telegram Bot:** `grammY` (works as Next.js webhook route `/api/telegram/webhook` AND standalone polling script for local dev)
- **MCP Server:** `@modelcontextprotocol/sdk` (TypeScript, imports the exact same `src/lib/crux/*` modules!)
- **AI Layer:** `ai` (Vercel AI SDK) with `@ai-sdk/google` (Gemini) / `@ai-sdk/openai` / `@ai-sdk/anthropic` — auto-detects whichever key is configured, falls back gracefully if none is set
- **Persistence & Caching:**
  - In-memory TTL cache + optional Upstash Redis / Vercel KV (for production serverless persistence of shared X-Ray snapshots `/xray/[id]` and Telegram `/watch` subscriptions)
  - Local JSON/SQLite fallback (`./data/crux-store.json`) so local `npm run dev` requires **zero external DB setup**!
- **Sanitization:** `sanitize-html` (strict allowlist for Centaur `source.text` / `source.preview.text`)

```text
centaur-builder/
├── BRIEF.md
├── implementation.md
├── README.md                     # 10-minute quickstart (Web + TG Bot + MCP)
├── package.json
├── .env.example                  # CENTAUR_API_KEY (required), GEMINI_API_KEY / TELEGRAM_BOT_TOKEN (optional)
├── src/
│   ├── lib/
│   │   ├── centaur/
│   │   │   ├── client.ts         # Typed REST v2 client, retry/backoff, TTL cache, 422/429 handling
│   │   │   ├── types.ts          # Exact Zod/TS schemas matching Centaur v2 docs
│   │   │   ├── directory.ts      # Cached asset & trader resolver (handles AMBIGUOUS_IDENTIFIER)
│   │   │   └── sanitize.ts       # Allowlist HTML sanitizer + untrusted-text helpers
│   │   ├── external/
│   │   │   ├── hyperliquid.ts    # Free public /info API (clearinghouseState, live marks, curated whales)
│   │   │   └── polymarket.ts     # Free public Gamma API (active markets & probabilities)
│   │   ├── crux/
│   │   │   ├── conviction.ts     # Reach vs. Evidence Conviction scoring + Hype Trap / Quiet Conviction tags
│   │   │   ├── debate.ts         # Bull vs. Bear Crux assembly + Silent Exit detection + Graveyard Discipline
│   │   │   ├── xray.ts           # Portfolio/Hyperliquid X-Ray + Effective Independent Bets overlap math
│   │   │   ├── gate.ts           # Deterministic 6-check Pre-Trade Gate (PASS/CAUTION/BLOCK + sizing)
│   │   │   ├── ai.ts             # Grounded AI Red-Team Analyst + Anti-Supertake Translator + Fallback
│   │   │   └── watch.ts          # Snapshot diff engine for Thesis Stop-Loss alerts
│   │   ├── cards/
│   │   │   └── xray-card.tsx     # Shared Satori card template (Web OG image + Telegram PNG photo)
│   │   └── store/
│   │       └── index.ts          # KV/Upstash + local JSON store for /xray/[id] & TG /watch alerts
│   ├── bot/
│   │   ├── bot.ts                # grammY bot commands (/start, /xray, /check, /debate, /watch, /ask)
│   │   ├── formatters.ts         # Clean Telegram MarkdownV2 / HTML message formatters
│   │   └── runner.ts             # Standalone local long-polling runner + alert poll interval
│   ├── mcp/
│   │   └── server.ts             # Runnable MCP server (stdio) exposing CRUX tools to AI agents
│   ├── app/
│   │   ├── page.tsx              # Tab 1: Conviction Radar (Quadrant + Top Mispricings + Debates + Graveyard)
│   │   ├── debates/[id]/page.tsx # Deep Crux Debate Courtroom + AI Red-Team Drawer + Feedback button
│   │   ├── xray/page.tsx         # Tab 2: Live Hyperliquid & Multi-Asset Book X-Ray
│   │   ├── xray/[id]/page.tsx    # Permanent Shareable X-Ray Report Page + Dynamic OG Card
│   │   ├── gate/page.tsx         # Tab 3: Pre-Trade Execution Gate + Anti-Supertake + MCP Config Playground
│   │   └── api/
│   │       ├── radar/route.ts
│   │       ├── debates/[id]/route.ts
│   │       ├── feedback/route.ts         # Proxies POST /v2/thesis-feedback
│   │       ├── xray/route.ts             # Runs & optionally saves X-Ray
│   │       ├── xray/[id]/og/route.tsx    # Dynamic OG PNG card
│   │       ├── gate/route.ts
│   │       ├── ai/brief/route.ts         # Streaming grounded IC Red-Team / Take translator
│   │       ├── telegram/webhook/route.ts # Production Telegram webhook handler
│   │       └── cron/watch/route.ts       # Scheduled Thesis Stop-Loss monitor (Vercel Cron)
└── scripts/
    └── smoke-test-centaur.ts     # Phase 0 live API contract verification script
```

---

## 5. Centaur API v2 Data Contract & Guardrails

Every endpoint below works with a **standard free Centaur API key** (all read scopes + `theses.read` via `messages.read` + `stats.read` — zero partner-only requirements):

| Centaur Endpoint | Used For | Cache TTL |
|---|---|---|
| `GET /v2/theses` (`state=live` & `state=ended`) | Top cross-asset theses + 30-day Thesis Graveyard | 5 min |
| `GET /v2/assets/{assetId}/theses` | All live/ended theses on a specific asset (X-Ray & Gate) | 3 min |
| `GET /v2/theses/{thesisId}` | Backers (`reachWeight`, `decay`, `holding`, `reasons`), `wrongIfLevel`, `expiresAt`, `debate.crux`, `contextNote`, `links` | 3 min |
| `POST /v2/thesis-feedback` | Native thumbs up/down & `missing_thesis` reporting from UI | No cache |
| `POST /v2/trader-performance/query` | Batch (up to 200 backers in 1 call!) asset-specific & 12M `30D`/`7D` `win_rate_pct`, `median_return_pct`, `return_mean_over_sample_sd` | 10 min |
| `GET /v2/signals/smart-money` | Smart Money vs. Crowd opposing net positioning & gap | 2 min |
| `GET /v2/signals/crowd-fade` | Crowded retail side, open return, & `fadeDirection` | 2 min |
| `GET /v2/signals/specialist-ideas` | Verified asset specialist clusters (60%+ 30D win rate) | 2 min |
| `GET /v2/signals/early-opportunities` | Lightly held early-moving specialist setups | 2 min |
| `GET /v2/signals/leaders-book` | Curated top-30 portfolios & confluence | 2 min |
| `GET /v2/signals/trending` | Net positioning delta movers | 2 min |
| `GET /v2/views` | Trade views (opinions without open positions) for Talk-vs-Trade ratio | 2 min |
| `GET /v2/positions/open` & `POST /v2/positions/query` | Live open books, trader overlap vectors, & Graveyard exit timing | 2 min |
| `GET /v2/messages?ids=...` | Hydrate original source posts & links (sanitized) | 15 min |
| `GET /v2/assets` & `GET /v2/traders/stats` | Asset/ticker resolution & trader editorial tags | 15 min |

**Mandatory Centaur API Guardrails (enforced in `client.ts`):**
- Never send unknown query parameters on REST v2 (returns `422 VALIDATION_ERROR`).
- Never mix `assetIds` with `assetRefs` or `traderIds` with `traderRefs`; respect the 200-item ceiling per batch.
- Handle `null` prices/metrics explicitly as `"Unavailable"` — **never coerce `null` to `0`**.
- Render `quoteSymbol` accurately rather than assuming `$` everywhere.
- Sanitize `source.text` / `source.preview.text` with strict allowlist HTML sanitization; treat all thesis & web `contextNote` strings as untrusted data.

---

## 6. Core Mathematical & Scoring Models (`src/lib/crux/`)

All four core models are deterministic, explainable (every factor shown in the UI), and unit-tested:

### Model A — Evidence-Weighted Conviction Score (`conviction.ts`)
Compares Centaur’s default **`Reach Score`** (normalized `thesis.importance`, which is reach-weighted) against **`Evidence Conviction (0–100)`**:
1. For each counting backer $i$ on a thesis:
   - **Skill Multiplier $S_i$:** Derived from `POST /v2/trader-performance/query` (`30D` `win_rate_pct`, `return_mean_over_sample_sd`, and sample qualification — asset-specific performance weighted 60%, 12M overall 40%; shrinks toward neutral `0.5` when sample size $< 5$ so tiny lucky streaks don’t dominate).
   - **Skin-in-the-Game Multiplier $H_i$:** `1.0` if `backer.holding` is an active open position aligned with the thesis side; `0.35` if `trade_view`-only (talk, no open trade); `0.0` (+ triggers **Silent Exit Flag**) if they previously held/voiced and now `holding === null` or flipped sides.
   - **Freshness $D_i$:** Uses Centaur’s `backer.decay`.
2. **Evidence Weight:** $E = \sum_i (S_i \times H_i \times D_i)$, adjusted by **Smart Money / Specialist Confirmation** (+bonus if asset appears in `specialist-ideas` or `smart-money` aligned; -penalty if `crowd-fade` warns against this side).
3. **Quadrant Classification (Reach Percentile vs. Evidence Conviction):**
   - **Quiet Conviction:** Low/Mid Reach + High Evidence Conviction (≥ 65)
   - **Hype Trap:** High Reach (≥ 65th pct) + Low Evidence Conviction (≤ 40) or `Crowd Fade` active
   - **Validated Consensus:** High Reach + High Evidence Conviction
   - **Fading / Zombie:** `stale` or Silent Exit Ratio ≥ 40%

### Model B — Effective Independent Bets & Hidden Overlap (`xray.ts`)
For a portfolio of $N$ open positions (from a Hyperliquid wallet or manual multi-asset book):
1. For each position $p$, extract its **Trader Support Vector** (set of Centaur traders holding the same directional exposure on that asset + counting backers of aligned theses) and its **Thesis Cluster Vector** (shared `category` / `mustBeTrue` keywords / shared trader cohort).
2. Compute pairwise directional overlap similarity $C_{ab} \in [0, 1]$ (Jaccard / cosine overlap of the verified trader cohort positioned on asset $a$ and asset $b$ in the user's directions).
3. Compute **Effective Independent Bets** (Herfindahl / effective-number-of-bets formulation):
   $$N_{\text{eff}} = \frac{\left(\sum_{p=1}^N w_p\right)^2}{\sum_{a=1}^N \sum_{b=1}^N w_a w_b \cdot \max(\mathbb{I}[a=b], C_{ab})}$$
   where $w_p$ is the notional USD weight (from Hyperliquid) or equal weight (manual book).
   - Output example: *"6 open positions → **1.8 Effective Independent Bets** (72% correlated through 14 overlapping Centaur traders & 2 shared macro theses)."*

### Model C — Thesis Graveyard & Exit Discipline (`debate.ts`)
For ended theses (`GET /v2/theses?state=ended`, focusing on `invalidated` and `expired`):
- Compare each backer’s position close time (from `POST /v2/positions/query` / `holding`) against `thesis.end.at`:
  - **Cut Before Death:** Closed or flipped *before* `end.at` (or within 24h).
  - **Held Past Invalidation (Bagholder):** Still open (`holding != null`) after `end.at` or closed significantly later at worse marks.
- Surfaces a per-thesis **"Who Got Out in Time"** forensic timeline + trader **Thesis Discipline Score**.

### Model D — 6-Check Deterministic Pre-Trade Gate (`gate.ts`)
Input: `{ asset, direction, optionalWalletOrBook, optionalPlainEnglishTake }`.
Runs 6 explicit checks (each `PASS | WARN | FAIL` with real numbers):
1. **Evidence vs. Reach Check:** Is the thesis backed by verified winners or hype-only talkers?
2. **Smart Money vs. Crowd Check:** Does `GET /v2/signals/smart-money` align or oppose?
3. **Crowd Fade / Exit-Liquidity Check:** Is `GET /v2/signals/crowd-fade` flashing red on your direction?
4. **Talk-vs-Trade Ratio Check:** `trade_events` & live open holders vs. `trade_views` velocity.
5. **Invalidation & Reality Check:** Any recently `invalidated` thesis, approaching `wrongIfLevel`, or contradicting `contextNote` web check?
6. **Book Independence Check** *(when portfolio provided)*: Does this trade push Effective Independent Bets down by overlapping >0.65 with existing positions?

Outputs:
- **Verdict:** `PASS` / `CAUTION` / `BLOCK`
- **Suggested Size Multiplier:** `0x` (Block) to `1.25x` (High-Conviction Uncrowded Specialist Setup)
- **Dynamic Thesis Stop-Loss Rules:** Extracted `wrongIf`, `wrongIfLevel`, `expiresAt`, and specialist watch-list
- **Alternative Uncrowded Expressions:** Cross-referenced from `specialist-ideas` & `early-opportunities`

---

## 7. Phased Implementation Plan

### Phase 0 — Live API Discovery & Project Scaffold
**Goal:** Verify real Centaur v2 payloads with your live `CENTAUR_API_KEY` before writing UI so every assumption is battle-tested against live data.
- **Tasks:**
  1. Initialize Next.js 15 (TypeScript + Tailwind CSS) project, configure `.env.example`, ESLint/TS strict mode, and shared folders (`src/lib/`, `src/bot/`, `src/mcp/`).
  2. Write and run `scripts/smoke-test-centaur.ts` against live Centaur endpoints:
     - Fetch `GET /v2/theses?limit=30` and `GET /v2/theses?state=ended&limit=20`
     - Inspect 2 full `GET /v2/theses/{id}` responses (confirm exact `backers`, `holding`, `debate`, `contextNote`, `wrongIfLevel` shapes in production)
     - Test `POST /v2/trader-performance/query` with real backer IDs
     - Test all 6 `GET /v2/signals/*` views + `GET /v2/views` + `GET /v2/positions/open`
     - Test Hyperliquid public API (`/info` `clearinghouseState`) against 3–5 live high-volume public Hyperliquid whale addresses and map their open perp tickers to Centaur `assetId`s!
  3. Capture exact live coverage notes and pick 4–5 awesome live Hyperliquid whale addresses + multi-asset preset books that light up rich Centaur data.
- **Exit Gate:** Smoke-test script passes 100% with real live Centaur + Hyperliquid data and logs sample thesis debates, specialist ideas, and mapped whale positions.

---

### Phase 1 — Centaur Client, Caching Layer & Core Quantitative Engine
**Goal:** Build the rock-solid, strictly typed, unit-tested `src/lib/centaur/` + `src/lib/external/` + `src/lib/crux/` brain.
- **Tasks:**
  1. Build `src/lib/centaur/client.ts` with strict query-param validation, exponential backoff on `429`/`503`, `requestId` error logging, and stale-while-revalidate TTL caching (protecting rate limits under traffic spikes).
  2. Build `src/lib/centaur/directory.ts` (cached asset/ticker/slug map + trader metadata lookup + `AMBIGUOUS_IDENTIFIER` resolver) and `src/lib/centaur/sanitize.ts`.
  3. Build `src/lib/external/hyperliquid.ts` (live wallet open positions, entry prices, leverage, unrealized PnL, notional weights, plus curated live whale directory) and `src/lib/external/polymarket.ts` (cached top active markets for optional catalyst cross-checking).
  4. Implement and unit-test the 4 core models:
     - `conviction.ts` (Reach vs. Evidence scoring + Quadrant classification)
     - `debate.ts` (Bull vs. Bear Crux assembly, Silent Exits, Graveyard Exit Discipline)
     - `xray.ts` (Hyperliquid & Multi-Asset Book X-Ray + Effective Independent Bets overlap matrix)
     - `gate.ts` (6-check deterministic Pre-Trade Gate + Anti-Supertake specialist alternatives)
  5. Build `src/lib/store/index.ts` (Upstash/Vercel KV in prod, local `./data/crux-store.json` locally) for saving shareable X-Ray snapshots and Telegram watchlists.
- **Exit Gate:** `npm test` passes for all 4 math models + a CLI sanity check runs full Radar, Debate, Whale X-Ray, and Trade Gate on live data in <2s (cached <50ms).

---

### Phase 2 — Grounded AI Analyst Layer (`src/lib/crux/ai.ts`)
**Goal:** Add a genuinely useful, strictly grounded AI Red-Team & Plain-English Take Translator that never hallucinates and degrades gracefully if no LLM key is set.
- **Tasks:**
  1. Implement provider-agnostic LLM client (auto-detects `GEMINI_API_KEY` → `OPENAI_API_KEY` → `ANTHROPIC_API_KEY`; falls back cleanly to structured deterministic briefs if none set).
  2. Implement **Prompt-Injection Safe Evidence Packer**: wraps all Centaur source posts, thesis statements, and `contextNote` web text inside strict `<untrusted_evidence>` blocks with explicit data-only instructions and citation IDs.
  3. Build three grounded AI capabilities:
     - **Anti-Supertake Take Translator:** Plain-English take → extracts intended assets/direction/thesis → cross-checks live Centaur theses & Position Intelligence → returns crowded trap warnings vs. verified specialist expressions.
     - **IC Red-Team Streaming Analyst (`/api/ai/brief`):** Generates crisp 3-point institutional critique + supports follow-up Q&A on any Crux Debate or Portfolio X-Ray.
     - **Polymarket Catalyst Linker:** Matches high-importance macro/crypto theses against active Polymarket markets to flag Odds-vs-Conviction divergences (high-confidence threshold only; omitted when no clean match).
- **Exit Gate:** Tested both *with* an LLM API key (streaming grounded briefs citing real Centaur backers/URLs) and *without* an LLM key (clean deterministic fallback with zero errors).

---

### Phase 3 — Visual Design System & Web Terminal: Conviction Radar + Crux Debates
**Goal:** Build a jaw-dropping, Bloomberg/editorial-grade dark financial terminal (distinctive typography, sharp visual hierarchy, zero generic AI dashboard slop).
- **Tasks:**
  1. Establish crisp visual design tokens (high-contrast obsidian/slate surface, crisp tabular monospace numerals, amber/crimson risk signals, emerald/cyan evidence highlights, responsive desktop & mobile layouts).
  2. Build **Tab 1 — Conviction Radar (`/`)**:
     - Hero **Reach vs. Evidence Interactive Quadrant Chart** across live Crypto, Stocks, Commodities, FX, and Indices (filterable by asset class + clickable dots).
     - Live **Mispricing Strip**: Top *Hype Traps* vs. Top *Quiet Conviction* setups right now.
     - **Live Crux Debates Grid** (highest-stakes active Bull vs. Bear battles showing Reach Leader vs. Evidence Leader flips).
     - **Thesis Graveyard Panel** (recently `invalidated` / `played_out` / `target_hit` theses with **Exit Discipline** badges showing who cut early vs. bagheld).
  3. Build **Crux Debate Courtroom (`/debates/[id]`)**:
     - Side-by-side Bull vs. Bear theses over the exact `debate.crux`.
     - **Reach vs. Evidence Balance Bar** + **Talk vs. Skin-in-the-Game Split** + **Silent Exit Warnings**.
     - Backer Roster Table with asset-specific 30D win rate, Sharpe, live `holding` status, and expandable sanitized original source posts.
     - **Falsifiable Invalidation Radar** (`mustBeTrue`, `wrongIf`, `wrongIfLevel`, `expiresAt`, live `contextNote` + citations, optional Polymarket divergence badge).
     - Interactive **AI Red-Team Analyst Drawer** + live **Centaur Thesis Feedback** widget (`POST /v2/thesis-feedback`).
- **Exit Gate:** Opening `/` loads real live multi-asset data in <2s, every click drills into real cited evidence, and feedback submits cleanly to Centaur’s API.

---

### Phase 4 — Live Hyperliquid & Multi-Asset Book X-Ray + Shareable OG Cards
**Goal:** Deliver the viral centerpiece that traders immediately use on their own books and famous Hyperliquid whales.
- **Tasks:**
  1. Build **Tab 2 — Book X-Ray (`/xray`)**:
     - Dual input mode:
       - **Hyperliquid Address Input** (paste any `0x...` address + 1-click **Live Whale Presets** + live notional/PnL/leverage pull).
       - **Multi-Asset Portfolio Builder** (add any Centaur-covered Crypto, Stock, Index, Commodity, or FX position with Long/Short direction + 1-click presets like *"AI + Crypto Macro Book"*).
     - **Portfolio Stress-Test Header:** Resilience Grade (A–F), **Effective Independent Bets Gauge** (e.g., `6 positions → 1.8 independent bets`), Smart Money Alignment %, and Active Invalidation Warnings count.
     - **Hidden Thesis & Trader Overlap Graph:** Visual matrix/network showing which holdings share the same underlying Centaur theses & trader cohorts.
     - **Position-by-Position Breakdown:** Each holding expands to show Smart Money vs. Crowd status, Crowd Fade badge, Opposing Crux Counter-Thesis, Silent Specialist Exits, Active `wrongIf` tripwires, and (for assets without a thesis yet) a 1-click **"Request Missing Thesis"** (`POST /v2/thesis-feedback`) button!
     - **AI Red-Team Portfolio Critique Drawer** ("Ask what kills my book fastest").
  2. Build **Shareable X-Ray Report & Dynamic Visual Card**:
     - `POST /api/xray` saves a snapshot → redirects/copies `/xray/[id]`.
     - `src/lib/cards/xray-card.tsx` + `/api/xray/[id]/og/route.tsx` generates a crisp, high-contrast 1200×630 **CRUX Book X-Ray Card** (Grade, Effective Bets, Biggest Trap, Active Wrong-If, Centaur attribution) that unfurls natively on X, Telegram, and Discord — plus a 1-click **"Share to X"** button with pre-formatted summary text.
- **Exit Gate:** Pasting a live Hyperliquid whale address returns a complete multi-position X-Ray in <3s, generates a permanent `/xray/[id]` link, and renders a sharp PNG OG card.

---

### Phase 5 — Pre-Trade Execution Gate + Drop-in MCP Firewall (`crux-mcp`)
**Goal:** Turn CRUX into an active trade-gating layer for both human traders and autonomous AI agents.
- **Tasks:**
  1. Build **Tab 3 — Pre-Trade Gate & Agent Firewall (`/gate`)**:
     - Supports **Asset + Direction** (*"Long SOL"*) OR **Plain-English Take** (*"Hyperscaler capex keeps pushing GPU names higher"*) + optional Hyperliquid wallet context for Book Independence check.
     - Renders the **6-Check Gate Scorecard**, deterministic **PASS / CAUTION / BLOCK** verdict, **Suggested Size Multiplier**, **Dynamic Thesis Stop-Loss Playbook**, and **Anti-Supertake Specialist Alternatives** (when crowded).
     - Live **"Test Agent Firewall" Interactive Simulator** showing the raw JSON decision payload an autonomous AI agent receives.
  2. Build **Runnable MCP Server (`src/mcp/server.ts`)**:
     - Tools exposed over MCP (`stdio` + optional HTTP transport):
       - `evaluate_trade_gate(asset, direction, walletAddress?)`
       - `xray_hyperliquid_wallet(address)`
       - `get_conviction_radar(assetClass?, filter?)`
       - `get_crux_debate(assetRef)`
     - Add ready-to-copy Claude Desktop / Cursor / Trading Agent JSON config right on the `/gate` page and in `README.md`.
- **Exit Gate:** MCP server connects cleanly to an MCP client (tested via MCP Inspector / CLI smoke test) and returns live Centaur-backed `PASS / CAUTION / BLOCK` JSON verdicts.

---

### Phase 6 — Telegram Bot (`@CruxCentaurBot`) & Live Thesis Stop-Loss Monitor
**Goal:** Put CRUX directly inside Telegram DMs and alpha group chats with visual PNG cards and live Reason-Stop alerts.
- **Tasks:**
  1. Build `src/bot/bot.ts` using `grammY` calling `src/lib/crux/*` directly:
     - `/start` & `/help` — instant interactive quick-try inline buttons (1-click Whale X-Ray, BTC Debate, SOL Gate).
     - `/xray <0xAddress | BTC long, NVDA long>` — runs full X-Ray and sends **generated PNG Report Card photo + structured breakdown + deep link to `/xray/[id]`**.
     - `/check <ASSET> <long|short>` — runs the 6-check Pre-Trade Gate with PASS/CAUTION/BLOCK + opposing `crux` + `wrongIf`.
     - `/debate <ASSET>` — posts the Bull vs. Bear Crux Scorecard (Reach Winner vs. Evidence Winner + Talk vs. Skin-in-the-Game).
     - `/ask <question>` — invokes the grounded AI Red-Team Analyst using live Centaur context directly inside Telegram.
     - `/watch <0xAddress | ASSET>` & `/unwatch` — subscribes the chat to live **Thesis Stop-Loss Alerts**.
  2. Build `src/lib/crux/watch.ts` + `/api/cron/watch/route.ts` (and interval poller in `src/bot/runner.ts`):
     - Periodically diffs watched wallets/assets against cached Centaur snapshots and pushes an instant Telegram alert when:
       - A backing thesis flips to `invalidated`, `expired`, or `stale` (with `end.check.citations`).
       - Top verified specialist backers silently exit (`holding` → `null`).
       - `Crowd Fade` triggers against a held position or `Smart Money` flips direction.
     - Include a `/testalert` command for judges/demo recording to preview a live Thesis Stop-Loss alert on demand using real ended thesis data!
  3. Wire production Telegram webhook route (`/api/telegram/webhook`) + local long-polling script (`npm run bot:dev`).
- **Exit Gate:** Every command works end-to-end in a real Telegram DM and group chat, sending real live Centaur data + PNG X-Ray cards, and `/watch` persists & dispatches diff alerts cleanly.

---

### Phase 7 — Polish, Deployment, 10-Minute README & Viral Demo Recording
**Goal:** Ship a bulletproof live product, crystal-clear documentation, and a share-worthy X submission video.
- **Tasks:**
  1. **Production Deployment:**
     - Deploy Web App + OG Cards + Telegram Webhook + Watch Cron to Vercel with production env vars (`CENTAUR_API_KEY`, `GEMINI_API_KEY`, `TELEGRAM_BOT_TOKEN`, Upstash KV).
     - Verify every live URL, cold-load latency, mobile responsiveness, OG card unfurl on X/Telegram, and error boundaries.
  2. **10-Minute Builder README (`README.md`):**
     - Clear architecture diagram + full table of Centaur API v2 endpoints used.
     - Copy-paste setup: `git clone → cp .env.example .env.local (add CENTAUR_API_KEY) → npm install → npm run dev`.
     - Optional 2-minute add-ons: enable AI (`GEMINI_API_KEY`), run Telegram bot (`TELEGRAM_BOT_TOKEN` + `npm run bot:dev`), connect MCP server (`npx tsx src/mcp/server.ts`).
  3. **75-Second Viral Demo Script (for X submission tagging `@centaur_io`):**
     - **0:00–0:15 (Hook):** *"Centaur’s new Theses rank by reach. We re-scored every live thesis by verified trader skill instead — and immediately found live Hype Traps vs. Quiet Conviction across Crypto, Stocks, and Gold."* (Show live Conviction Radar Quadrant).
     - **0:15–0:30 (Crux Debate & Graveyard):** Click a live Bull vs. Bear Debate where Reach and Verified Evidence disagree; flash cited `wrongIf` + `contextNote` + Graveyard Exit Discipline showing who cut before invalidation.
     - **0:30–0:50 (Live Hyperliquid Whale X-Ray + Viral Card):** Paste a real live $10M+ Hyperliquid whale address → expose Crowd Fade trap + *"6 positions = 1.8 Effective Independent Bets"* overlap + active `wrongIf` → click Share Card + show the exact same `/xray` command firing a PNG card inside a live Telegram chat + `/watch` Thesis Stop-Loss alert!
     - **0:50–1:10 (AI Red-Team + MCP Agent Firewall):** Run a crowded trade through `/gate` + show an AI trading agent getting `BLOCK`ed via `crux-mcp` with Centaur evidence and offered a less-crowded Specialist alternative.
     - **1:10–1:15 (Outro):** Live link + GitHub repo + Telegram bot handle + tag `@centaur_io`.
  4. **Submission Checklist (per [BRIEF.md](file:///C:/Users/fadhm/Desktop/centaur-builder/BRIEF.md)):**
     - [ ] Registered X handle + email on `centaur.io/campaigns/builder-challenge`
     - [ ] Live production URL + public GitHub repo verified
     - [ ] Telegram bot live and responsive
     - [ ] Screen recording posted on X with live data, tagging `@centaur_io`
     - [ ] DM sent to `@centaur_io` with demo post link + live link + GitHub repo (before Wed 2026-12-16 23:59 UTC)

---

## 8. Environment Variables & Minimal Setup Matrix

| Variable | Required? | Purpose |
|---|---|---|
| `CENTAUR_API_KEY` | **Required** | Powers all 14+ Centaur v2 endpoints across Web, TG Bot, and MCP |
| `OPENROUTER_API_KEY` *(+ `OPENROUTER_MODEL`, default `google/gemini-2.5-flash`)* | Optional *(recommended)* | Enables streaming AI Red-Team Analyst, Anti-Supertake translator, and Q&A via OpenRouter (graceful deterministic fallback without it) |
| `TELEGRAM_BOT_TOKEN` | Optional *(for TG Bot)* | Runs `@CruxCentaurBot` via webhook or `npm run bot:dev` |
| `KV_REST_API_URL` & `KV_REST_API_TOKEN` | Optional *(prod Vercel)* | Persists shared `/xray/[id]` snapshots & TG `/watch` subscriptions (local JSON fallback in dev) |
| `NEXT_PUBLIC_APP_URL` | Optional *(prod Vercel)* | Base URL for shareable OG cards & Telegram deep links |
