const POLYMARKET_EVENTS_URL =
  "https://gamma-api.polymarket.com/events?active=true&closed=false&limit=40&order=volume24hr&ascending=false";

export interface PolymarketMarketMatch {
  eventId: string;
  eventTitle: string;
  marketQuestion: string;
  slug: string;
  url: string;
  yesProbabilityPct: number | null;
  volume24hrUsd: number;
  overlapScore: number;
}

interface RawPolymarketEvent {
  id?: string;
  title?: string;
  slug?: string;
  volume24hr?: number;
  markets?: Array<{
    question?: string;
    outcomePrices?: string | string[];
    outcomes?: string | string[];
    volume24hr?: number;
    active?: boolean;
    closed?: boolean;
  }>;
}

let eventsCache: { items: RawPolymarketEvent[]; expiresAt: number } | null = null;

async function fetchActiveEvents(): Promise<RawPolymarketEvent[]> {
  if (eventsCache && Date.now() < eventsCache.expiresAt) {
    return eventsCache.items;
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(POLYMARKET_EVENTS_URL, {
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = (await res.json()) as RawPolymarketEvent[];
    const items = Array.isArray(data) ? data : [];
    eventsCache = { items, expiresAt: Date.now() + 5 * 60_000 };
    return items;
  } catch {
    return [];
  }
}

function parseJsonArray(raw: string | string[] | undefined): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

const STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "will",
  "what",
  "into",
  "over",
  "more",
  "than",
  "have",
  "been",
  "price",
  "market",
  "stock",
  "shares",
  "growth",
  "earnings",
]);

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !STOPWORDS.has(w))
  );
}

const ENTITY_SYNONYMS: Record<string, string[]> = {
  BTC: ["bitcoin", "btc"],
  ETH: ["ethereum", "eth"],
  SOL: ["solana", "sol"],
  NVDA: ["nvidia", "nvda"],
  TSLA: ["tesla", "tsla"],
  GOLD: ["gold", "xau"],
  SPX: ["s&p", "spx", "recession", "fed"],
  DXY: ["dollar", "fed", "rate", "cut"],
};

/**
 * Deterministic high-precision matcher linking a Centaur thesis / asset to
 * live Polymarket events (if a clear catalyst match exists).
 */
export async function findPolymarketMatches(params: {
  assetSymbol: string;
  assetName?: string;
  thesisText: string;
  limit?: number;
}): Promise<PolymarketMarketMatch[]> {
  const events = await fetchActiveEvents();
  if (events.length === 0) return [];

  const symbolUpper = params.assetSymbol.toUpperCase();
  const entityTerms = new Set<string>([
    symbolUpper.toLowerCase(),
    ...(ENTITY_SYNONYMS[symbolUpper] ?? []),
    ...(params.assetName
      ? params.assetName
          .toLowerCase()
          .split(/\s+/)
          .filter((w) => w.length >= 4)
      : []),
  ]);
  const thesisTokens = tokenize(params.thesisText);

  const scored: PolymarketMarketMatch[] = [];

  for (const ev of events) {
    if (!ev.title || !ev.slug) continue;
    const evTokens = tokenize(ev.title);
    const hasEntityHit = Array.from(entityTerms).some(
      (t) => ev.title!.toLowerCase().includes(t)
    );
    let tokenOverlap = 0;
    for (const tok of thesisTokens) {
      if (evTokens.has(tok)) tokenOverlap++;
    }

    if (!hasEntityHit && tokenOverlap < 2) continue;

    const topMarket = (ev.markets ?? [])
      .filter((m) => m.active !== false && m.closed !== true)
      .sort((a, b) => Number(b.volume24hr || 0) - Number(a.volume24hr || 0))[0];

    const outcomes = parseJsonArray(topMarket?.outcomes);
    const prices = parseJsonArray(topMarket?.outcomePrices).map(Number);
    const yesIdx = outcomes.findIndex((o) => o.toLowerCase() === "yes");
    const rawProb =
      yesIdx >= 0 && Number.isFinite(prices[yesIdx])
        ? prices[yesIdx]!
        : Number.isFinite(prices[0])
          ? prices[0]!
          : null;

    scored.push({
      eventId: String(ev.id || ev.slug),
      eventTitle: ev.title,
      marketQuestion: topMarket?.question || ev.title,
      slug: ev.slug,
      url: `https://polymarket.com/event/${ev.slug}`,
      yesProbabilityPct:
        rawProb !== null ? Math.round(rawProb * 1000) / 10 : null,
      volume24hrUsd: Math.round(Number(ev.volume24hr || 0)),
      overlapScore: (hasEntityHit ? 3 : 0) + tokenOverlap,
    });
  }

  return scored
    .sort((a, b) => b.overlapScore - a.overlapScore || b.volume24hrUsd - a.volume24hrUsd)
    .slice(0, params.limit ?? 2);
}
