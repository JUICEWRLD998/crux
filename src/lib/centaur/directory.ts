import { CentaurClient, chunkArray, getCentaurClient } from "./client";
import type { AssetClass, CentaurAsset } from "./types";

/**
 * Maps Hyperliquid perp symbols (e.g., kPEPE, PAXG, kBONK) and common
 * market aliases to canonical Centaur search symbols.
 */
const SYMBOL_ALIASES: Record<string, string[]> = {
  KPEPE: ["PEPE"],
  "1000PEPE": ["PEPE"],
  KBONK: ["BONK"],
  "1000BONK": ["BONK"],
  KSHIB: ["SHIB"],
  "1000SHIB": ["SHIB"],
  KFLOKI: ["FLOKI"],
  KLUNC: ["LUNC"],
  PAXG: ["PAXG", "GOLD", "XAU"],
  XAU: ["GOLD", "XAU"],
  XAG: ["SILVER", "XAG"],
  GOLD: ["GOLD", "XAU"],
  SILVER: ["SILVER", "XAG"],
  SPX: ["SPX", "SPY", "S&P 500"],
  NDX: ["NDX", "QQQ", "NASDAQ"],
  DXY: ["DXY"],
  WTI: ["CL", "OIL", "WTI"],
  OIL: ["OIL", "CL", "USO"],
};

export interface NormalizedAsset {
  id: number;
  symbol: string;
  name: string;
  slug: string | null;
  assetClass: AssetClass;
  logoUrl: string | null;
}

function normalizeAssetClass(raw: string | null | undefined): AssetClass {
  const val = (raw || "").toLowerCase();
  if (val === "crypto" || val === "cryptocurrency") return "crypto";
  if (val === "stocks" || val === "equities" || val === "equity") return "stocks";
  if (val === "indices" || val === "index") return "indices";
  if (val === "commodities" || val === "commodity") return "commodities";
  if (val === "fx" || val === "forex") return "fx";
  return "other";
}

export function normalizeCentaurAsset(asset: CentaurAsset): NormalizedAsset {
  const mainInstrument = asset.instruments?.find((i) => i.isMain) ?? asset.instruments?.[0];
  return {
    id: asset.id,
    symbol: (mainInstrument?.ticker || asset.symbol || `#${asset.id}`).toUpperCase(),
    name: asset.name || asset.symbol || `Asset #${asset.id}`,
    slug: asset.slug ?? null,
    assetClass: normalizeAssetClass(asset.resolvedAssetClass || asset.assetClass),
    logoUrl: asset.logoUrl ?? null,
  };
}

class AssetDirectory {
  private byId = new Map<number, NormalizedAsset>();
  private byQuery = new Map<string, NormalizedAsset | null>();

  async getByIds(
    ids: number[],
    client: CentaurClient = getCentaurClient()
  ): Promise<Map<number, NormalizedAsset>> {
    const unique = Array.from(new Set(ids.filter((id) => id > 0)));
    const missing = unique.filter((id) => !this.byId.has(id));

    if (missing.length > 0) {
      for (const batch of chunkArray(missing, 100)) {
        const res = await client.listAssets({ assetIds: batch, limit: 200 });
        for (const asset of res.results ?? []) {
          const norm = normalizeCentaurAsset(asset);
          this.byId.set(norm.id, norm);
        }
      }
    }

    const out = new Map<number, NormalizedAsset>();
    for (const id of unique) {
      const found = this.byId.get(id);
      if (found) out.set(id, found);
    }
    return out;
  }

  async resolveSymbol(
    rawInput: string,
    preferClass?: AssetClass,
    client: CentaurClient = getCentaurClient()
  ): Promise<NormalizedAsset | null> {
    const cleaned = rawInput.trim().replace(/^\$/, "").toUpperCase();
    if (!cleaned) return null;

    const cacheKey = `${cleaned}:${preferClass || "any"}`;
    if (this.byQuery.has(cacheKey)) {
      return this.byQuery.get(cacheKey) ?? null;
    }

    const candidatesToTry = SYMBOL_ALIASES[cleaned] ?? [cleaned];

    for (const term of candidatesToTry) {
      try {
        const res = await client.listAssets({
          search: term,
          limit: 25,
        });
        const items = (res.results ?? []).map((a) => ({
          raw: a,
          norm: normalizeCentaurAsset(a),
        }));

        if (items.length === 0) continue;

        // Rank exact ticker/symbol match > slug match > preferred class > first match
        const scored = items
          .map(({ raw, norm }) => {
            let score = 0;
            const sym = (raw.symbol || "").toUpperCase();
            const tickers = (raw.instruments ?? []).map((i) =>
              i.ticker.toUpperCase()
            );
            const slug = (raw.slug || "").toLowerCase();

            if (norm.symbol === term || sym === term) score += 100;
            if (tickers.includes(term)) score += 90;
            if (slug === term.toLowerCase() || slug.endsWith(`-${term.toLowerCase()}`)) {
              score += 50;
            }
            if (preferClass && norm.assetClass === preferClass) score += 25;
            if (norm.name.toUpperCase() === term) score += 40;
            return { norm, score };
          })
          .sort((a, b) => b.score - a.score);

        const best = scored[0];
        if (best && best.score >= 40) {
          this.byId.set(best.norm.id, best.norm);
          this.byQuery.set(cacheKey, best.norm);
          return best.norm;
        }
      } catch {
        // Try next alias term
      }
    }

    this.byQuery.set(cacheKey, null);
    return null;
  }

  clear() {
    this.byId.clear();
    this.byQuery.clear();
  }
}

export const assetDirectory = new AssetDirectory();
