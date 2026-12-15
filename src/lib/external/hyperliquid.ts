import type { Direction } from "../centaur/types";

const HYPERLIQUID_INFO_URL = "https://api.hyperliquid.xyz/info";
const HYPERLIQUID_LEADERBOARD_URL =
  "https://stats-data.hyperliquid.xyz/Mainnet/leaderboard";

export interface HyperliquidPosition {
  coin: string;
  direction: Direction;
  size: number;
  entryPrice: number;
  markPrice: number | null;
  notionalUsd: number;
  unrealizedPnlUsd: number;
  roePercent: number;
  leverage: number | null;
  liquidationPrice: number | null;
}

export interface HyperliquidAccountBook {
  address: string;
  accountValueUsd: number;
  totalNotionalUsd: number;
  totalUnrealizedPnlUsd: number;
  positions: HyperliquidPosition[];
  fetchedAt: string;
}

export interface PresetPortfolio {
  id: string;
  label: string;
  subtitle: string;
  kind: "hyperliquid" | "multi-asset";
  address?: string;
  positions?: Array<{ symbol: string; direction: Direction; weightUsd?: number }>;
}

/**
 * Curated presets including a verified live multi-position Hyperliquid whale
 * plus cross-asset (Crypto + Equities + Commodities) portfolios.
 */
export const DEFAULT_PRESETS: PresetPortfolio[] = [
  {
    id: "hl-whale-39",
    label: "Live Hyperliquid Whale (39 Open Perps)",
    subtitle: "0xf5d8...ad53 · Live on-chain BTC/ETH/SOL/HYPE/TAO/PAXG book",
    kind: "hyperliquid",
    address: "0xf5d81a135f756ca16544e53c20fc20643ec3ad53",
  },
  {
    id: "ai-crypto-macro",
    label: "AI & Crypto Consensus Book",
    subtitle: "Long NVDA, BTC, SOL, ETH, COIN · Classic hidden-correlation stress test",
    kind: "multi-asset",
    positions: [
      { symbol: "NVDA", direction: "long", weightUsd: 35_000 },
      { symbol: "BTC", direction: "long", weightUsd: 30_000 },
      { symbol: "SOL", direction: "long", weightUsd: 20_000 },
      { symbol: "ETH", direction: "long", weightUsd: 15_000 },
      { symbol: "COIN", direction: "long", weightUsd: 15_000 },
    ],
  },
  {
    id: "cross-asset-barbell",
    label: "Cross-Asset Macro Barbell",
    subtitle: "Long GOLD & NVDA, Short TSLA, Long BTC & HYPE",
    kind: "multi-asset",
    positions: [
      { symbol: "GOLD", direction: "long", weightUsd: 25_000 },
      { symbol: "NVDA", direction: "long", weightUsd: 25_000 },
      { symbol: "TSLA", direction: "short", weightUsd: 20_000 },
      { symbol: "BTC", direction: "long", weightUsd: 20_000 },
      { symbol: "HYPE", direction: "long", weightUsd: 10_000 },
    ],
  },
];

export function isValidEthAddress(input: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(input.trim());
}

let midsCache: { map: Record<string, number>; expiresAt: number } | null = null;

async function fetchAllMids(): Promise<Record<string, number>> {
  if (midsCache && Date.now() < midsCache.expiresAt) {
    return midsCache.map;
  }
  try {
    const res = await fetch(HYPERLIQUID_INFO_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "allMids" }),
      cache: "no-store",
    });
    if (!res.ok) return {};
    const raw = (await res.json()) as Record<string, string>;
    const map: Record<string, number> = {};
    for (const [k, v] of Object.entries(raw)) {
      const n = Number(v);
      if (Number.isFinite(n)) map[k.toUpperCase()] = n;
    }
    midsCache = { map, expiresAt: Date.now() + 30_000 };
    return map;
  } catch {
    return {};
  }
}

export async function fetchHyperliquidBook(
  address: string
): Promise<HyperliquidAccountBook> {
  const normalized = address.trim();
  if (!isValidEthAddress(normalized)) {
    throw new Error(
      `Invalid Hyperliquid address "${address}". Expected a 42-character 0x... EVM address.`
    );
  }

  const [stateRes, mids] = await Promise.all([
    fetch(HYPERLIQUID_INFO_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "clearinghouseState", user: normalized }),
      cache: "no-store",
    }),
    fetchAllMids(),
  ]);

  if (!stateRes.ok) {
    throw new Error(`Hyperliquid API returned HTTP ${stateRes.status}`);
  }

  const state = (await stateRes.json()) as {
    marginSummary?: {
      accountValue?: string;
      totalNtlPos?: string;
    };
    assetPositions?: Array<{
      position?: {
        coin?: string;
        szi?: string;
        entryPx?: string;
        positionValue?: string;
        unrealizedPnl?: string;
        returnOnEquity?: string;
        liquidationPx?: string | null;
        leverage?: { value?: number };
      };
    }>;
  };

  const positions: HyperliquidPosition[] = [];
  let totalUnrealizedPnlUsd = 0;

  for (const item of state.assetPositions ?? []) {
    const p = item.position;
    if (!p?.coin) continue;
    const szi = Number(p.szi || 0);
    if (!Number.isFinite(szi) || szi === 0) continue;

    const coin = p.coin.toUpperCase();
    const entryPrice = Number(p.entryPx || 0);
    const markPrice = mids[coin] ?? null;
    const notionalUsd = Math.abs(
      Number(p.positionValue || 0) || Math.abs(szi) * (markPrice ?? entryPrice)
    );
    const unrealizedPnlUsd = Number(p.unrealizedPnl || 0);
    const roePercent = Number(p.returnOnEquity || 0) * 100;
    const liq = p.liquidationPx != null ? Number(p.liquidationPx) : null;

    totalUnrealizedPnlUsd += unrealizedPnlUsd;

    positions.push({
      coin,
      direction: szi > 0 ? "long" : "short",
      size: Math.abs(szi),
      entryPrice,
      markPrice,
      notionalUsd,
      unrealizedPnlUsd,
      roePercent,
      leverage: p.leverage?.value ?? null,
      liquidationPrice: liq !== null && Number.isFinite(liq) ? liq : null,
    });
  }

  // Sort largest notional exposure first
  positions.sort((a, b) => b.notionalUsd - a.notionalUsd);

  const accountValueUsd = Number(state.marginSummary?.accountValue || 0);
  const totalNotionalUsd =
    Number(state.marginSummary?.totalNtlPos || 0) ||
    positions.reduce((sum, p) => sum + p.notionalUsd, 0);

  return {
    address: normalized,
    accountValueUsd,
    totalNotionalUsd,
    totalUnrealizedPnlUsd,
    positions,
    fetchedAt: new Date().toISOString(),
  };
}

let discoveredWhaleCache: { presets: PresetPortfolio[]; expiresAt: number } | null =
  null;

/**
 * Returns live discovered Hyperliquid whales + default cross-asset presets.
 * Never throws: gracefully falls back to DEFAULT_PRESETS if leaderboard is slow.
 */
export async function getPortfolioPresets(): Promise<PresetPortfolio[]> {
  if (discoveredWhaleCache && Date.now() < discoveredWhaleCache.expiresAt) {
    return discoveredWhaleCache.presets;
  }

  const extras: PresetPortfolio[] = [];
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(HYPERLIQUID_LEADERBOARD_URL, {
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timer);

    if (res.ok) {
      const body = (await res.json()) as {
        leaderboardRows?: Array<{
          ethAddress?: string;
          accountValue?: string;
          displayName?: string | null;
        }>;
      };
      const top = [...(body.leaderboardRows ?? [])]
        .filter((r) => r.ethAddress && Number(r.accountValue || 0) >= 1_000_000)
        .sort((a, b) => Number(b.accountValue || 0) - Number(a.accountValue || 0))
        .slice(0, 6);

      const probed = await Promise.allSettled(
        top.map(async (row) => {
          const book = await fetchHyperliquidBook(row.ethAddress!);
          return { row, book };
        })
      );

      for (const item of probed) {
        if (item.status !== "fulfilled") continue;
        const { row, book } = item.value;
        if (book.positions.length < 2) continue;
        if (
          DEFAULT_PRESETS.some(
            (p) => p.address?.toLowerCase() === book.address.toLowerCase()
          )
        ) {
          continue;
        }
        const label = row.displayName
          ? `${row.displayName} (Hyperliquid)`
          : `Live Whale ${book.address.slice(0, 6)}...${book.address.slice(-4)}`;
        extras.push({
          id: `hl-${book.address.slice(2, 10).toLowerCase()}`,
          label,
          subtitle: `$${Math.round(book.accountValueUsd).toLocaleString()} equity · ${book.positions.length} open perps (${book.positions
            .slice(0, 4)
            .map((p) => p.coin)
            .join(", ")})`,
          kind: "hyperliquid",
          address: book.address,
        });
        if (extras.length >= 2) break;
      }
    }
  } catch {
    // Silent fallback to DEFAULT_PRESETS
  }

  const presets = [...extras, ...DEFAULT_PRESETS];
  discoveredWhaleCache = { presets, expiresAt: Date.now() + 15 * 60_000 };
  return presets;
}
