import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

// Load .env.local first, then .env (without overriding existing process.env)
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const CENTAUR_BASE = (
  process.env.CENTAUR_API_BASE_URL || "https://api.centaur.io"
).replace(/\/+$/, "");
const CENTAUR_API_KEY = process.env.CENTAUR_API_KEY?.trim() || "";
const HYPERLIQUID_INFO_URL = "https://api.hyperliquid.xyz/info";
const HYPERLIQUID_LEADERBOARD_URL =
  "https://stats-data.hyperliquid.xyz/Mainnet/leaderboard";
const POLYMARKET_GAMMA_URL =
  "https://gamma-api.polymarket.com/events?active=true&closed=false&limit=10&order=volume24hr&ascending=false";

type CheckStatus = "PASS" | "WARN" | "SKIP" | "FAIL";

interface CheckResult {
  name: string;
  status: CheckStatus;
  ms: number;
  summary: string;
  sample?: unknown;
}

const results: CheckResult[] = [];

function logResult(r: CheckResult) {
  results.push(r);
  const badge =
    r.status === "PASS"
      ? "[PASS]"
      : r.status === "WARN"
        ? "[WARN]"
        : r.status === "SKIP"
          ? "[SKIP]"
          : "[FAIL]";
  console.log(`${badge} ${r.name} (${r.ms}ms) — ${r.summary}`);
}

async function timed<T>(fn: () => Promise<T>): Promise<{ value: T; ms: number }> {
  const start = Date.now();
  const value = await fn();
  return { value, ms: Date.now() - start };
}

async function fetchJson(
  url: string,
  init: RequestInit = {},
  timeoutMs = 15000
): Promise<{ status: number; ok: boolean; body: unknown }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    const text = await res.text();
    let body: unknown = text;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      // Keep raw text when response is not JSON
    }
    return { status: res.status, ok: res.ok, body };
  } finally {
    clearTimeout(timer);
  }
}

async function centaurGet(pathname: string) {
  return fetchJson(`${CENTAUR_BASE}${pathname}`, {
    headers: {
      "x-api-key": CENTAUR_API_KEY,
      accept: "application/json",
    },
  });
}

async function centaurPost(pathname: string, payload: unknown) {
  return fetchJson(`${CENTAUR_BASE}${pathname}`, {
    method: "POST",
    headers: {
      "x-api-key": CENTAUR_API_KEY,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify(payload),
  });
}

// ============================================================================
// 1. Centaur /healthz (unauthenticated)
// ============================================================================
async function testCentaurHealth() {
  try {
    const { value: res, ms } = await timed(() =>
      fetchJson(`${CENTAUR_BASE}/healthz`)
    );
    if (res.ok) {
      logResult({
        name: "Centaur GET /healthz",
        status: "PASS",
        ms,
        summary: `HTTP ${res.status}`,
        sample: res.body,
      });
    } else {
      logResult({
        name: "Centaur GET /healthz",
        status: "FAIL",
        ms,
        summary: `HTTP ${res.status}: ${JSON.stringify(res.body).slice(0, 180)}`,
      });
    }
  } catch (err) {
    logResult({
      name: "Centaur GET /healthz",
      status: "FAIL",
      ms: 0,
      summary: `Network error: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
}

// ============================================================================
// 2. Hyperliquid Public API (Universe + Live Active Whales)
// ============================================================================
interface DiscoveredWhale {
  address: string;
  displayName: string | null;
  accountValueUsd: number;
  openPositionCount: number;
  coins: string[];
}

async function testHyperliquid(): Promise<{
  perpSymbols: Set<string>;
  whales: DiscoveredWhale[];
}> {
  const perpSymbols = new Set<string>();
  const whales: DiscoveredWhale[] = [];

  try {
    const { value: metaRes, ms } = await timed(() =>
      fetchJson(HYPERLIQUID_INFO_URL, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: "metaAndAssetCtxs" }),
      })
    );

    if (metaRes.ok && Array.isArray(metaRes.body) && metaRes.body.length >= 2) {
      const meta = metaRes.body[0] as { universe?: Array<{ name: string }> };
      const universe = meta?.universe ?? [];
      for (const item of universe) {
        if (item?.name) perpSymbols.add(item.name.toUpperCase());
      }
      logResult({
        name: "Hyperliquid metaAndAssetCtxs",
        status: "PASS",
        ms,
        summary: `${perpSymbols.size} live perp markets discovered (sample: ${Array.from(
          perpSymbols
        )
          .slice(0, 8)
          .join(", ")})`,
      });
    } else {
      logResult({
        name: "Hyperliquid metaAndAssetCtxs",
        status: "FAIL",
        ms,
        summary: `HTTP ${metaRes.status}`,
      });
    }
  } catch (err) {
    logResult({
      name: "Hyperliquid metaAndAssetCtxs",
      status: "FAIL",
      ms: 0,
      summary: err instanceof Error ? err.message : String(err),
    });
  }

  // Discover live Hyperliquid whales with active open positions
  try {
    const { value: lbRes, ms } = await timed(() =>
      fetchJson(HYPERLIQUID_LEADERBOARD_URL, {}, 20000)
    );
    const lbObj = lbRes.body as {
      leaderboardRows?: Array<{
        ethAddress?: string;
        accountValue?: string;
        displayName?: string | null;
      }>;
    };
    const rows = Array.isArray(lbObj?.leaderboardRows)
      ? lbObj.leaderboardRows
      : [];

    if (!lbRes.ok || rows.length === 0) {
      logResult({
        name: "Hyperliquid Leaderboard & Whale Discovery",
        status: "WARN",
        ms,
        summary: `Leaderboard unavailable (HTTP ${lbRes.status}); can still query any 0x address directly via clearinghouseState`,
      });
      return { perpSymbols, whales };
    }

    // Sort top accounts by accountValue descending and probe top 20 for multi-position active books
    const topCandidates = [...rows]
      .filter((r) => r.ethAddress && Number(r.accountValue || 0) >= 500_000)
      .sort((a, b) => Number(b.accountValue || 0) - Number(a.accountValue || 0))
      .slice(0, 20);

    const probeStart = Date.now();
    for (const candidate of topCandidates) {
      if (whales.length >= 5) break;
      const addr = candidate.ethAddress!;
      const stateRes = await fetchJson(HYPERLIQUID_INFO_URL, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: "clearinghouseState", user: addr }),
      });
      if (!stateRes.ok || typeof stateRes.body !== "object" || !stateRes.body) {
        continue;
      }
      const state = stateRes.body as {
        marginSummary?: { accountValue?: string };
        assetPositions?: Array<{
          position?: { coin?: string; szi?: string };
        }>;
      };
      const openPositions = (state.assetPositions ?? []).filter(
        (ap) => ap.position && Number(ap.position.szi || 0) !== 0
      );
      if (openPositions.length >= 2) {
        whales.push({
          address: addr,
          displayName: candidate.displayName || null,
          accountValueUsd: Math.round(
            Number(state.marginSummary?.accountValue || candidate.accountValue || 0)
          ),
          openPositionCount: openPositions.length,
          coins: openPositions
            .map((p) => p.position?.coin?.toUpperCase())
            .filter((c): c is string => Boolean(c)),
        });
      }
    }

    logResult({
      name: "Hyperliquid Live Whale clearinghouseState",
      status: whales.length > 0 ? "PASS" : "WARN",
      ms: Date.now() - probeStart,
      summary:
        whales.length > 0
          ? `Found ${whales.length} active whales with >=2 open positions (top: ${whales[0]!.address.slice(0, 10)}... $${whales[0]!.accountValueUsd.toLocaleString()} holding ${whales[0]!.coins.slice(0, 6).join(", ")})`
          : "No top-20 candidates had >=2 open positions right now",
      sample: whales,
    });
  } catch (err) {
    logResult({
      name: "Hyperliquid Live Whale clearinghouseState",
      status: "WARN",
      ms: 0,
      summary: `Whale discovery error: ${err instanceof Error ? err.message : String(err)}`,
    });
  }

  return { perpSymbols, whales };
}

// ============================================================================
// 3. Polymarket Gamma Public API (Optional Catalyst Layer)
// ============================================================================
async function testPolymarket() {
  try {
    const { value: res, ms } = await timed(() => fetchJson(POLYMARKET_GAMMA_URL));
    if (res.ok && Array.isArray(res.body) && res.body.length > 0) {
      const titles = (res.body as Array<{ title?: string }>)
        .slice(0, 3)
        .map((e) => e.title);
      logResult({
        name: "Polymarket Gamma Public Events",
        status: "PASS",
        ms,
        summary: `Fetched ${res.body.length} active high-volume events (top: "${titles[0]}")`,
        sample: titles,
      });
    } else {
      logResult({
        name: "Polymarket Gamma Public Events",
        status: "WARN",
        ms,
        summary: `HTTP ${res.status}`,
      });
    }
  } catch (err) {
    logResult({
      name: "Polymarket Gamma Public Events",
      status: "WARN",
      ms: 0,
      summary: err instanceof Error ? err.message : String(err),
    });
  }
}

// ============================================================================
// 4. Authenticated Centaur API v2 Suite
// ============================================================================
async function testCentaurAuthenticated(whales: DiscoveredWhale[]) {
  if (!CENTAUR_API_KEY) {
    logResult({
      name: "Centaur API v2 Authenticated Suite",
      status: "SKIP",
      ms: 0,
      summary:
        "CENTAUR_API_KEY is not set. Add it to .env.local and run `npm run smoke` to verify all 14+ endpoints live.",
    });
    return;
  }

  // 4a. Assets directory & Hyperliquid ticker overlap
  const centaurSymbols = new Set<string>();
  try {
    const { value: res, ms } = await timed(() => centaurGet("/v2/assets?limit=200"));
    const data = (res.body as { data?: { results?: Array<{ id: number; symbol?: string; slug?: string; assetClass?: string }> } })?.data;
    const rows = data?.results ?? [];
    if (res.ok && rows.length > 0) {
      for (const a of rows) {
        if (a.symbol) centaurSymbols.add(a.symbol.toUpperCase());
      }
      const whaleCoins = Array.from(new Set(whales.flatMap((w) => w.coins)));
      const matched = whaleCoins.filter((c) => centaurSymbols.has(c));
      logResult({
        name: "Centaur GET /v2/assets",
        status: "PASS",
        ms,
        summary: `${rows.length} assets returned. Whale coin overlap on first page: ${matched.length}/${whaleCoins.length} (${matched.slice(0, 8).join(", ")})`,
        sample: rows.slice(0, 3),
      });
    } else {
      logResult({
        name: "Centaur GET /v2/assets",
        status: "FAIL",
        ms,
        summary: `HTTP ${res.status}: ${JSON.stringify(res.body).slice(0, 220)}`,
      });
    }
  } catch (err) {
    logResult({
      name: "Centaur GET /v2/assets",
      status: "FAIL",
      ms: 0,
      summary: err instanceof Error ? err.message : String(err),
    });
  }

  // 4b. Live Theses
  let sampleThesisId: number | null = null;
  let sampleThesisAssetId: number | null = null;
  try {
    const { value: res, ms } = await timed(() => centaurGet("/v2/theses?limit=25"));
    const theses =
      (res.body as {
        data?: {
          theses?: Array<{
            id: number;
            assetId: number;
            side: string;
            title: string;
            importance: number;
            backerCount: number;
            debate: { id: number; crux: string; counterpartIds: number[] } | null;
          }>;
        };
      })?.data?.theses ?? [];

    if (res.ok && theses.length > 0) {
      const withDebate = theses.filter((t) => t.debate !== null);
      const chosen = withDebate[0] ?? theses[0]!;
      sampleThesisId = chosen.id;
      sampleThesisAssetId = chosen.assetId;
      logResult({
        name: "Centaur GET /v2/theses (live)",
        status: "PASS",
        ms,
        summary: `${theses.length} live theses (${withDebate.length} with active Bull/Bear Debate). Top: #${chosen.id} "${chosen.title.slice(0, 60)}" (importance=${chosen.importance}, backers=${chosen.backerCount})`,
        sample: theses.slice(0, 2),
      });
    } else {
      logResult({
        name: "Centaur GET /v2/theses (live)",
        status: res.ok ? "WARN" : "FAIL",
        ms,
        summary: `HTTP ${res.status}: ${JSON.stringify(res.body).slice(0, 220)}`,
      });
    }
  } catch (err) {
    logResult({
      name: "Centaur GET /v2/theses (live)",
      status: "FAIL",
      ms: 0,
      summary: err instanceof Error ? err.message : String(err),
    });
  }

  // 4c. Ended Theses (Thesis Graveyard)
  try {
    const { value: res, ms } = await timed(() =>
      centaurGet("/v2/theses?state=ended&limit=20")
    );
    const theses =
      (res.body as {
        data?: {
          theses?: Array<{
            id: number;
            status: string;
            end?: { reason?: string; check?: { citations?: unknown[] } } | null;
          }>;
        };
      })?.data?.theses ?? [];
    if (res.ok) {
      const byStatus = theses.reduce<Record<string, number>>((acc, t) => {
        acc[t.status] = (acc[t.status] ?? 0) + 1;
        return acc;
      }, {});
      const withCitations = theses.filter(
        (t) => (t.end?.check?.citations?.length ?? 0) > 0
      ).length;
      logResult({
        name: "Centaur GET /v2/theses?state=ended",
        status: theses.length > 0 ? "PASS" : "WARN",
        ms,
        summary: `${theses.length} ended theses (${JSON.stringify(byStatus)}), ${withCitations} with web-check citations`,
        sample: theses.slice(0, 2),
      });
    } else {
      logResult({
        name: "Centaur GET /v2/theses?state=ended",
        status: "FAIL",
        ms,
        summary: `HTTP ${res.status}`,
      });
    }
  } catch (err) {
    logResult({
      name: "Centaur GET /v2/theses?state=ended",
      status: "FAIL",
      ms: 0,
      summary: err instanceof Error ? err.message : String(err),
    });
  }

  // 4d. Thesis Detail + Backers + Trader Performance + Message Hydration
  let backerTraderIds: number[] = [];
  let sampleMessageId: string | null = null;
  if (sampleThesisId !== null) {
    try {
      const { value: res, ms } = await timed(() =>
        centaurGet(`/v2/theses/${sampleThesisId}?backerLimit=20&limit=20`)
      );
      const data = (res.body as {
        data?: {
          backers?: {
            total: number;
            items: Array<{
              traderId: number;
              traderName: string;
              holding: unknown;
              reachWeight: number;
              decay: number;
              reasons: Array<{ source?: { messageId?: string } | null }>;
            }>;
          };
          contextNote?: unknown;
          links?: { total: number; items: Array<{ kind: string }> };
        };
      })?.data;

      if (res.ok && data?.backers) {
        const items = data.backers.items ?? [];
        backerTraderIds = items.map((b) => b.traderId).slice(0, 20);
        const holdingCount = items.filter((b) => b.holding !== null).length;
        sampleMessageId =
          items
            .flatMap((b) => b.reasons ?? [])
            .map((r) => r.source?.messageId)
            .find((id): id is string => Boolean(id)) ?? null;
        logResult({
          name: `Centaur GET /v2/theses/${sampleThesisId}`,
          status: "PASS",
          ms,
          summary: `${items.length}/${data.backers.total} backers (${holdingCount} actively holding), ${data.links?.total ?? 0} linked events/views, contextNote=${Boolean(data.contextNote)}`,
          sample: items.slice(0, 1),
        });
      } else {
        logResult({
          name: `Centaur GET /v2/theses/${sampleThesisId}`,
          status: "FAIL",
          ms,
          summary: `HTTP ${res.status}: ${JSON.stringify(res.body).slice(0, 220)}`,
        });
      }
    } catch (err) {
      logResult({
        name: `Centaur GET /v2/theses/${sampleThesisId}`,
        status: "FAIL",
        ms: 0,
        summary: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // 4e. Batch Trader Performance Query
  if (backerTraderIds.length > 0) {
    try {
      const { value: res, ms } = await timed(() =>
        centaurPost("/v2/trader-performance/query", {
          traderIds: backerTraderIds,
          sample: sampleThesisAssetId
            ? { assetIds: [sampleThesisAssetId] }
            : undefined,
          horizons: ["7D", "30D"],
          metrics: [
            "win_rate_pct",
            "mean_return_pct",
            "median_return_pct",
            "return_mean_over_sample_sd",
          ],
          minimumScoredPositions: 3,
        })
      );
      if (res.ok) {
        logResult({
          name: "Centaur POST /v2/trader-performance/query",
          status: "PASS",
          ms,
          summary: `Scored ${backerTraderIds.length} backers on asset #${sampleThesisAssetId}`,
          sample: (res.body as { data?: unknown })?.data,
        });
      } else {
        logResult({
          name: "Centaur POST /v2/trader-performance/query",
          status: "FAIL",
          ms,
          summary: `HTTP ${res.status}: ${JSON.stringify(res.body).slice(0, 220)}`,
        });
      }
    } catch (err) {
      logResult({
        name: "Centaur POST /v2/trader-performance/query",
        status: "FAIL",
        ms: 0,
        summary: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // 4f. All 6 Position Intelligence Views
  const signalViews = [
    "smart-money",
    "crowd-fade",
    "specialist-ideas",
    "early-opportunities",
    "leaders-book",
    "trending",
  ];
  for (const view of signalViews) {
    try {
      const qs = view === "leaders-book" ? "" : "?limit=10";
      const { value: res, ms } = await timed(() =>
        centaurGet(`/v2/signals/${view}${qs}`)
      );
      const data = (res.body as { data?: { results?: unknown[]; portfolios?: unknown[] } })
        ?.data;
      const count = Array.isArray(data?.results)
        ? data.results.length
        : Array.isArray(data?.portfolios)
          ? data.portfolios.length
          : 0;
      logResult({
        name: `Centaur GET /v2/signals/${view}`,
        status: res.ok ? "PASS" : "FAIL",
        ms,
        summary: res.ok
          ? `${count} rows returned`
          : `HTTP ${res.status}: ${JSON.stringify(res.body).slice(0, 180)}`,
      });
    } catch (err) {
      logResult({
        name: `Centaur GET /v2/signals/${view}`,
        status: "FAIL",
        ms: 0,
        summary: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // 4g. Trade Views (beta), Open Positions, Source Messages
  const extraEndpoints: Array<[string, string]> = [
    ["Centaur GET /v2/views", "/v2/views?limit=10"],
    ["Centaur GET /v2/positions/open", "/v2/positions/open?limit=10"],
  ];
  if (sampleMessageId) {
    extraEndpoints.push([
      "Centaur GET /v2/messages (hydration)",
      `/v2/messages?ids=${encodeURIComponent(sampleMessageId)}`,
    ]);
  }
  for (const [label, ep] of extraEndpoints) {
    try {
      const { value: res, ms } = await timed(() => centaurGet(ep));
      const rows = (res.body as { data?: { results?: unknown[] } })?.data?.results ?? [];
      logResult({
        name: label,
        status: res.ok ? "PASS" : "FAIL",
        ms,
        summary: res.ok
          ? `${rows.length} rows returned`
          : `HTTP ${res.status}: ${JSON.stringify(res.body).slice(0, 180)}`,
        sample: rows.slice(0, 1),
      });
    } catch (err) {
      logResult({
        name: label,
        status: "FAIL",
        ms: 0,
        summary: err instanceof Error ? err.message : String(err),
      });
    }
  }
}

async function main() {
  console.log("=== CRUX Phase 0 Live API Smoke Test ===");
  console.log(`Centaur Host : ${CENTAUR_BASE}`);
  console.log(`API Key Set  : ${CENTAUR_API_KEY ? "YES" : "NO (external + healthz only)"}`);
  console.log("");

  await testCentaurHealth();
  const { whales } = await testHyperliquid();
  await testPolymarket();
  await testCentaurAuthenticated(whales);

  const reportPath = path.resolve(process.cwd(), ".crux-smoke-report.json");
  fs.writeFileSync(
    reportPath,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        centaurBase: CENTAUR_BASE,
        centaurKeyConfigured: Boolean(CENTAUR_API_KEY),
        discoveredWhales: whales,
        checks: results,
      },
      null,
      2
    ),
    "utf8"
  );

  const failed = results.filter((r) => r.status === "FAIL");
  const passed = results.filter((r) => r.status === "PASS");
  const skipped = results.filter((r) => r.status === "SKIP");
  console.log("");
  console.log(
    `Summary: ${passed.length} PASS, ${results.filter((r) => r.status === "WARN").length} WARN, ${skipped.length} SKIP, ${failed.length} FAIL`
  );
  console.log(`Saved full payload report to ${reportPath}`);

  if (failed.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Smoke test crashed:", err);
  process.exit(1);
});
