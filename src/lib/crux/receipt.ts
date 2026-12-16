import { getCentaurClient, type CentaurClient } from "@/lib/centaur/client";
import { assetDirectory } from "@/lib/centaur/directory";
import type { BackerEvidenceBreakdown, ScoredThesis } from "./conviction";
import { buildCruxDebate, type CruxDebatePayload } from "./debate";
import { evaluateTradeGate, type TradeGatePayload } from "./gate";

export type CallerStatus = "holds" | "talk_only" | "flipped" | "posted_only" | "not_found";

export interface CallReceipt {
  generatedAt: string;
  asset: { id: number; symbol: string; name: string; assetClass: string };
  handle: string | null;
  thesis: {
    id: number;
    title: string;
    side: "long" | "short" | "both";
    reach: number;
    evidence: number;
    gap: number;
    quadrant: string;
    holders: number;
    backers: number;
  } | null;
  gate: {
    verdict: TradeGatePayload["verdict"];
    score: number;
    size: number;
    direction: "long" | "short";
    failed: string[];
  } | null;
  caller: {
    status: CallerStatus;
    traderName: string | null;
    winRatePct: number | null;
    scored: number;
    side: "long" | "short" | "both" | null;
    withCrowd: boolean | null;
    postUrl: string | null;
    weight: number | null;
  } | null;
  knownHandles: string[];
}

interface AssetBundle {
  at: number;
  asset: CallReceipt["asset"];
  debate: CruxDebatePayload | null;
  gate: TradeGatePayload | null;
}

const TTL_MS = 3 * 60_000;
const cache = new Map<string, AssetBundle>();

export function normalizeHandle(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const h = raw.trim().replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i, "").replace(/^@/, "").split(/[/?#\s]/)[0];
  return h && /^[A-Za-z0-9_]{1,30}$/.test(h) ? h : null;
}

async function loadAssetBundle(symbol: string, client: CentaurClient): Promise<AssetBundle> {
  const key = symbol.toUpperCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit;

  const resolved = await assetDirectory.resolveSymbol(key, undefined, client);
  if (!resolved) throw new Error(`No Centaur asset found for $${key}`);

  const thesesRes = await client.getAssetTheses(resolved.id, { limit: 20 }).catch(() => null);
  const theses = [...(thesesRes?.theses ?? [])].sort((a, b) => (b.backerCount ?? 0) - (a.backerCount ?? 0));
  const top = theses[0] ?? null;
  const direction: "long" | "short" = top?.side === "short" ? "short" : "long";

  const [debate, gate] = await Promise.all([
    top ? buildCruxDebate(top.id, client).catch(() => null) : Promise.resolve(null),
    evaluateTradeGate({ asset: resolved.symbol, direction }, client).catch(() => null),
  ]);

  const bundle: AssetBundle = {
    at: Date.now(),
    asset: { id: resolved.id, symbol: resolved.symbol, name: resolved.name, assetClass: resolved.assetClass },
    debate,
    gate,
  };
  // Only cache complete bundles: a transient API failure must not stick for the TTL.
  if (debate && gate && debate.sourcePosts.length > 0) cache.set(key, bundle);
  return bundle;
}

function findBacker(theses: ScoredThesis[], traderId: number): { thesis: ScoredThesis; backer: BackerEvidenceBreakdown } | null {
  for (const t of theses) {
    const b = t.topBackers.find((x) => x.traderId === traderId);
    if (b) return { thesis: t, backer: b };
  }
  return null;
}

export async function buildCallReceipt(
  params: { asset: string; handle?: string | null },
  client: CentaurClient = getCentaurClient()
): Promise<CallReceipt> {
  const symbol = params.asset.trim().replace(/^\$/, "").toUpperCase();
  if (!/^[A-Z0-9.-]{1,12}$/.test(symbol)) throw new Error("Invalid ticker");
  const handle = normalizeHandle(params.handle);
  const bundle = await loadAssetBundle(symbol, client);
  const { debate, gate } = bundle;
  const primary = debate?.primarySide ?? null;

  const allTheses: ScoredThesis[] = debate ? [debate.primarySide, ...debate.counterparts] : [];
  const knownHandles = Array.from(
    new Set((debate?.sourcePosts ?? []).map((p) => normalizeHandle(p.handle)).filter((h): h is string => Boolean(h)))
  );

  let caller: CallReceipt["caller"] = null;
  if (handle) {
    const post = (debate?.sourcePosts ?? []).find(
      (p) => normalizeHandle(p.handle)?.toLowerCase() === handle.toLowerCase()
    );
    if (!post) {
      caller = { status: "not_found", traderName: null, winRatePct: null, scored: 0, side: null, withCrowd: null, postUrl: null, weight: null };
    } else {
      const match = findBacker(allTheses, post.traderId);
      if (!match) {
        caller = { status: "posted_only", traderName: post.traderName, winRatePct: null, scored: 0, side: null, withCrowd: null, postUrl: post.postUrl, weight: null };
      } else {
        const b = match.backer;
        caller = {
          status: b.holdingStatus === "aligned_holding" ? "holds" : b.holdingStatus === "talk_only" ? "talk_only" : "flipped",
          traderName: b.traderName || post.traderName,
          winRatePct: b.assetSpecificWinRate30dPct ?? b.winRate30dPct,
          scored: b.assetSpecificWinRate30dPct != null ? b.assetSpecificScored30d : b.scoredPositions30d,
          side: match.thesis.side,
          withCrowd: primary ? match.thesis.id === primary.id : null,
          postUrl: post.postUrl,
          weight: b.evidenceWeight,
        };
      }
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    asset: bundle.asset,
    handle,
    thesis: primary
      ? {
          id: primary.id,
          title: primary.title,
          side: primary.side,
          reach: primary.reachScore,
          evidence: primary.evidenceScore,
          gap: primary.divergenceDelta,
          quadrant: primary.quadrant,
          holders: primary.activeHolderCount,
          backers: primary.analyzedBackers,
        }
      : null,
    gate: gate
      ? {
          verdict: gate.verdict,
          score: gate.score,
          size: gate.suggestedSizeMultiplier,
          direction: gate.input.direction,
          failed: gate.checks.filter((c) => c.status === "FAIL").map((c) => c.label),
        }
      : null,
    caller,
    knownHandles,
  };
}

/** Demo pair for an asset: one caller who holds the trade and one who only posted about it. */
export async function buildReceiptPair(
  asset: string,
  client: CentaurClient = getCentaurClient()
): Promise<CallReceipt[]> {
  const first = await buildCallReceipt({ asset }, client);
  let holder: CallReceipt | null = null;
  let talker: CallReceipt | null = null;
  for (const h of first.knownHandles) {
    if (holder && talker) break;
    const r = await buildCallReceipt({ asset, handle: h }, client);
    if (r.caller?.status === "holds" && !holder) holder = r;
    else if (r.caller && r.caller.status !== "holds" && !talker) talker = r;
  }
  const pair = [holder, talker].filter((r): r is CallReceipt => r !== null);
  return pair.length > 0 ? pair : [first];
}

/** Every known caller on an asset with their position status (sequential: bundle is cached after the first call). */
export async function buildCallerBoard(
  asset: string,
  extraHandle?: string | null,
  client: CentaurClient = getCentaurClient()
): Promise<{ base: CallReceipt; callers: CallReceipt[] }> {
  const base = await buildCallReceipt({ asset }, client);
  const handles = base.knownHandles.slice(0, 6);
  const extra = normalizeHandle(extraHandle);
  if (extra && !handles.some((h) => h.toLowerCase() === extra.toLowerCase())) handles.unshift(extra);
  const callers: CallReceipt[] = [];
  for (const h of handles) callers.push(await buildCallReceipt({ asset, handle: h }, client));
  const rank: Record<string, number> = { holds: 0, flipped: 1, talk_only: 2, posted_only: 3, not_found: 4 };
  callers.sort((a, b) => (rank[a.caller?.status ?? "not_found"] ?? 5) - (rank[b.caller?.status ?? "not_found"] ?? 5));
  return { base, callers };
}
