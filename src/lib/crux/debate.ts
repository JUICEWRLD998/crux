import { CentaurClient, getCentaurClient } from "../centaur/client";
import { assetDirectory, type NormalizedAsset } from "../centaur/directory";
import { sanitizeCentaurHtml, toPlainText } from "../centaur/sanitize";
import type {
  CentaurCitation,
  CentaurThesisDetail,
  CentaurThesisSummary,
  TraderPerformanceRow,
} from "../centaur/types";
import {
  findPolymarketMatches,
  type PolymarketMarketMatch,
} from "../external/polymarket";
import {
  scoreThesisEvidence,
  type ScoredThesis,
} from "./conviction";

export interface HydratedSourcePost {
  messageId: string;
  traderId: number;
  traderName: string;
  platform: string;
  handle: string | null;
  profileUrl: string | null;
  postUrl: string | null;
  audienceCount: number | null;
  writtenAt: string | null;
  safeHtml: string;
  plainText: string;
}

export interface ConcreteTripwire {
  kind: "wrong_if_level" | "target_level" | "expiry" | "fundamental";
  label: string;
  traderName?: string;
  level?: number | null;
  closeType?: string | null;
  expiresAt?: string | null;
  text?: string | null;
}

export interface CruxDebatePayload {
  generatedAt: string;
  asset: NormalizedAsset;
  cruxQuestion: string | null;
  primarySide: ScoredThesis;
  counterparts: ScoredThesis[];
  reachVerdict: {
    bullPct: number;
    bearPct: number;
    leader: "bull" | "bear" | "split";
  };
  evidenceVerdict: {
    bullPct: number;
    bearPct: number;
    leader: "bull" | "bear" | "split";
  };
  verdictFlipped: boolean;
  contextNote: {
    text: string;
    checkedAt: string;
    citations: CentaurCitation[];
  } | null;
  tripwires: ConcreteTripwire[];
  sourcePosts: HydratedSourcePost[];
  polymarketMatches: PolymarketMarketMatch[];
}

export interface GraveyardBackerDiscipline {
  traderId: number;
  traderName: string;
  outcome: "cut_before_death" | "held_past_invalidation" | "talk_only";
  lastVoicedAt: string | null;
  holdingReturnPct: number | null;
}

export interface GraveyardThesisItem {
  id: number;
  asset: NormalizedAsset;
  side: "long" | "short" | "both";
  title: string;
  statement: string;
  wrongIf: string | null;
  status: string;
  endedAt: string | null;
  endReason: string | null;
  citations: CentaurCitation[];
  backerCount: number;
  cutBeforeDeathCount: number;
  heldPastInvalidationCount: number;
  talkOnlyCount: number;
  disciplineScorePct: number | null;
  backers: GraveyardBackerDiscipline[];
}

export function computeDebateBalance(
  bullWeight: number,
  bearWeight: number
): { bullPct: number; bearPct: number; leader: "bull" | "bear" | "split" } {
  const total = bullWeight + bearWeight;
  if (total <= 0) {
    return { bullPct: 50, bearPct: 50, leader: "split" };
  }
  const bullPct = Math.round((bullWeight / total) * 1000) / 10;
  const bearPct = Math.round((100 - bullPct) * 10) / 10;
  const leader =
    Math.abs(bullPct - bearPct) < 5
      ? "split"
      : bullPct > bearPct
        ? "bull"
        : "bear";
  return { bullPct, bearPct, leader };
}

/**
 * Pure Exit Discipline classifier for ended theses in the Thesis Graveyard.
 */
export function evaluateGraveyardDiscipline(
  detail: CentaurThesisDetail,
  endReason: string | null
): {
  cutBeforeDeathCount: number;
  heldPastInvalidationCount: number;
  talkOnlyCount: number;
  disciplineScorePct: number | null;
  backers: GraveyardBackerDiscipline[];
} {
  const items = detail.backers?.items ?? [];
  const thesisSide = detail.thesis?.side ?? "both";
  const backers: GraveyardBackerDiscipline[] = [];

  let cutBeforeDeathCount = 0;
  let heldPastInvalidationCount = 0;
  let talkOnlyCount = 0;

  const tradeEventTraderIds = new Set(
    (detail.links?.items ?? [])
      .filter((l) => l.kind === "trade_event")
      .map((l) => l.traderId)
  );

  for (const b of items) {
    const stillHoldingSameSide =
      b.holding !== null &&
      (thesisSide === "both" ||
        !b.holding.direction ||
        b.holding.direction === thesisSide);

    const hadPosition = stillHoldingSameSide || tradeEventTraderIds.has(b.traderId);
    const holdingReturnPct =
      b.holding?.openReturnPercent ?? b.holding?.currentReturnPercentage ?? null;

    let outcome: GraveyardBackerDiscipline["outcome"];
    if (stillHoldingSameSide) {
      outcome = "held_past_invalidation";
      heldPastInvalidationCount++;
    } else if (hadPosition || b.counts === false) {
      outcome = "cut_before_death";
      cutBeforeDeathCount++;
    } else {
      outcome = "talk_only";
      talkOnlyCount++;
    }

    backers.push({
      traderId: b.traderId,
      traderName: b.traderName,
      outcome,
      lastVoicedAt: b.lastVoicedAt,
      holdingReturnPct,
    });
  }

  const tradedTotal = cutBeforeDeathCount + heldPastInvalidationCount;
  const disciplineScorePct =
    tradedTotal > 0 && endReason !== "target_hit" && endReason !== "played_out"
      ? Math.round((cutBeforeDeathCount / tradedTotal) * 1000) / 10
      : null;

  return {
    cutBeforeDeathCount,
    heldPastInvalidationCount,
    talkOnlyCount,
    disciplineScorePct,
    backers: backers.slice(0, 12),
  };
}

/**
 * Loads a complete Bull vs. Bear Crux Debate with asset-specific backer skill,
 * hydrated sanitized source messages, concrete wrong-if tripwires, and live
 * Polymarket catalyst matches.
 */
export async function buildCruxDebate(
  thesisId: number,
  client: CentaurClient = getCentaurClient()
): Promise<CruxDebatePayload> {
  const primaryDetail = await client.getThesis(thesisId, {
    backerLimit: 35,
    limit: 30,
  });

  if (!primaryDetail.thesis) {
    throw new Error(`Thesis #${thesisId} not found or unavailable.`);
  }

  const primarySummary = primaryDetail.thesis;
  const assetId = primarySummary.assetId ?? 0;
  const counterpartIds = (primarySummary.debate?.counterpartIds ?? []).slice(0, 3);

  const [assetMap, counterpartDetails, smartMoneyRes, crowdFadeRes, specialistRes] =
    await Promise.all([
      assetId > 0 ? assetDirectory.getByIds([assetId], client) : Promise.resolve(new Map()),
      Promise.all(
        counterpartIds.map((cid) =>
          client.getThesis(cid, { backerLimit: 30, limit: 20 }).catch(() => null)
        )
      ),
      client.getSmartMoney(50).catch(() => ({ results: [] })),
      client.getCrowdFade(50).catch(() => ({ results: [] })),
      client.getSpecialistIdeas(50).catch(() => ({ results: [] })),
    ]);

  const asset: NormalizedAsset = assetMap.get(assetId) ?? {
    id: assetId,
    symbol: `#${assetId}`,
    name: `Asset #${assetId}`,
    slug: null,
    assetClass: "other",
    logoUrl: null,
  };

  const validCounterparts = counterpartDetails.filter(
    (d): d is CentaurThesisDetail => Boolean(d && d.thesis)
  );
  const allDetails = [primaryDetail, ...validCounterparts];

  // Collect all unique backers across Bull & Bear sides for dual 12M + asset-specific skill query
  const allTraderIds = Array.from(
    new Set(
      allDetails.flatMap((d) => (d.backers?.items ?? []).map((b) => b.traderId))
    )
  );

  // Collect up to 10 source message IDs for live evidence hydration
  const messageToTrader = new Map<string, { traderId: number; traderName: string }>();
  for (const d of allDetails) {
    for (const b of d.backers?.items ?? []) {
      for (const r of b.reasons ?? []) {
        if (r.source?.messageId && messageToTrader.size < 10) {
          messageToTrader.set(r.source.messageId, {
            traderId: b.traderId,
            traderName: b.traderName,
          });
        }
      }
    }
  }

  const [overallPerfRes, assetPerfRes, hydratedMsgs, polymarketMatches] =
    await Promise.all([
      allTraderIds.length > 0
        ? client
            .queryTraderPerformance({
              traderIds: allTraderIds,
              horizons: ["30D"],
              minimumScoredPositions: 3,
            })
            .catch(() => null)
        : Promise.resolve(null),
      allTraderIds.length > 0 && assetId > 0
        ? client
            .queryTraderPerformance({
              traderIds: allTraderIds,
              assetIds: [assetId],
              horizons: ["30D"],
              minimumScoredPositions: 2,
            })
            .catch(() => null)
        : Promise.resolve(null),
      client.getMessagesByIds(Array.from(messageToTrader.keys())).catch(() => []),
      findPolymarketMatches({
        assetSymbol: asset.symbol,
        assetName: asset.name,
        thesisText: `${primarySummary.title} ${primarySummary.debate?.crux ?? ""} ${primarySummary.wrongIf ?? ""}`,
        limit: 2,
      }),
    ]);

  const overallPerfByTrader = new Map<number, TraderPerformanceRow>();
  for (const row of overallPerfRes?.rows ?? []) {
    if (row.horizon === "30D") overallPerfByTrader.set(row.traderId, row);
  }

  const assetPerfByTrader = new Map<number, TraderPerformanceRow>();
  for (const row of assetPerfRes?.rows ?? []) {
    if (row.horizon === "30D") assetPerfByTrader.set(row.traderId, row);
  }

  const smartMoney = smartMoneyRes.results?.find((r) => r.assetId === assetId);
  const crowdFade = crowdFadeRes.results?.find((r) => r.assetId === assetId);
  const specialistIdea = specialistRes.results?.find((r) => r.assetId === assetId);

  const maxImportanceInCohort = allDetails.reduce(
    (m, d) => Math.max(m, d.thesis?.importance ?? 0),
    20
  );

  const scoredAll = allDetails.map((d) =>
    scoreThesisEvidence({
      thesis: d.thesis!,
      asset,
      detail: d,
      overallPerfByTrader,
      assetPerfByTrader,
      maxImportanceInCohort,
      smartMoney,
      crowdFade,
      specialistIdea,
    })
  );

  const primarySide = scoredAll[0]!;
  const counterparts = scoredAll.slice(1);

  // Aggregate Bull vs Bear reach vs evidence across debate
  let bullReach = 0;
  let bearReach = 0;
  let bullEvidence = 0;
  let bearEvidence = 0;
  for (const s of scoredAll) {
    if (s.side === "long") {
      bullReach += Math.max(s.importance, 1);
      bullEvidence += s.evidenceScore;
    } else if (s.side === "short") {
      bearReach += Math.max(s.importance, 1);
      bearEvidence += s.evidenceScore;
    }
  }

  const reachVerdict = computeDebateBalance(bullReach, bearReach);
  const evidenceVerdict = computeDebateBalance(bullEvidence, bearEvidence);
  const verdictFlipped =
    reachVerdict.leader !== "split" &&
    evidenceVerdict.leader !== "split" &&
    reachVerdict.leader !== evidenceVerdict.leader;

  // Extract concrete tripwires (levels, expiries, fundamental wrong-if)
  const tripwires: ConcreteTripwire[] = [];
  if (primarySummary.wrongIf) {
    tripwires.push({
      kind: "fundamental",
      label: "Primary Thesis Invalidation (Wrong-If)",
      text: primarySummary.wrongIf,
    });
  }
  for (const b of primaryDetail.backers?.items ?? []) {
    for (const r of b.reasons ?? []) {
      if (r.wrongIfLevel != null) {
        tripwires.push({
          kind: "wrong_if_level",
          label: `Price invalidation (${r.wrongIfClose || "close"})`,
          traderName: b.traderName,
          level: r.wrongIfLevel,
          closeType: r.wrongIfClose,
        });
      }
      if (r.targetLevel != null) {
        tripwires.push({
          kind: "target_level",
          label: "Stated target level",
          traderName: b.traderName,
          level: r.targetLevel,
        });
      }
      if (r.expiresAt) {
        tripwires.push({
          kind: "expiry",
          label: "Catalyst expiry deadline",
          traderName: b.traderName,
          expiresAt: r.expiresAt,
        });
      }
    }
  }

  const sourcePosts: HydratedSourcePost[] = hydratedMsgs.map((m) => {
    const meta = messageToTrader.get(m.id);
    return {
      messageId: m.id,
      traderId: m.traderId,
      traderName:
        m.source.identity?.displayName || meta?.traderName || `Trader #${m.traderId}`,
      platform: m.source.platform || "UNKNOWN",
      handle: m.source.identity?.handle ?? null,
      profileUrl: m.source.identity?.profileUrl ?? null,
      postUrl: m.source.preview?.url ?? null,
      audienceCount: m.source.identity?.audienceCount ?? null,
      writtenAt: m.source.preview?.writtenAt ?? null,
      safeHtml: sanitizeCentaurHtml(m.source.preview?.text),
      plainText: toPlainText(m.source.preview?.text),
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    asset,
    cruxQuestion: primarySummary.debate?.crux ?? null,
    primarySide,
    counterparts,
    reachVerdict,
    evidenceVerdict,
    verdictFlipped,
    contextNote: primaryDetail.contextNote ?? null,
    tripwires: tripwires.slice(0, 10),
    sourcePosts,
    polymarketMatches,
  };
}

/**
 * Loads the live Thesis Graveyard (recently invalidated / played_out / expired theses)
 * with Exit Discipline forensics showing who cut before invalidation vs. bagheld.
 */
export async function buildThesisGraveyard(
  limit = 10,
  client: CentaurClient = getCentaurClient()
): Promise<GraveyardThesisItem[]> {
  const endedRes = await client.listTheses({ state: "ended", limit: 25 });
  const raw: CentaurThesisSummary[] = endedRes.theses ?? [];

  // Prioritize invalidated & played_out with citations first, then expired
  const ordered = [...raw]
    .filter((t) => t.assetId != null)
    .sort((a, b) => {
      const rank = (s: string) =>
        s === "invalidated" ? 3 : s === "played_out" || s === "target_hit" ? 2 : 1;
      const rDiff = rank(b.status) - rank(a.status);
      if (rDiff !== 0) return rDiff;
      return (b.end?.check?.citations?.length ?? 0) - (a.end?.check?.citations?.length ?? 0);
    })
    .slice(0, limit);

  const assetIds = ordered
    .map((t) => t.assetId)
    .filter((id): id is number => typeof id === "number");

  const [assetMap, details] = await Promise.all([
    assetDirectory.getByIds(assetIds, client),
    Promise.all(
      ordered.map((t) =>
        client.getThesis(t.id, { backerLimit: 20, limit: 30 }).catch(() => null)
      )
    ),
  ]);

  return ordered.map((t, idx) => {
    const detail = details[idx];
    const asset: NormalizedAsset = assetMap.get(t.assetId!) ?? {
      id: t.assetId!,
      symbol: `#${t.assetId}`,
      name: `Asset #${t.assetId}`,
      slug: null,
      assetClass: "other",
      logoUrl: null,
    };
    const discipline = detail
      ? evaluateGraveyardDiscipline(detail, t.end?.reason ?? t.status)
      : {
          cutBeforeDeathCount: 0,
          heldPastInvalidationCount: 0,
          talkOnlyCount: 0,
          disciplineScorePct: null,
          backers: [],
        };

    return {
      id: t.id,
      asset,
      side: t.side === "long" || t.side === "short" ? t.side : "both",
      title: t.title,
      statement: t.statement,
      wrongIf: t.wrongIf,
      status: t.status,
      endedAt: t.end?.at ?? null,
      endReason: t.end?.reason ?? t.status,
      citations: t.end?.check?.citations ?? [],
      backerCount: t.backerCount,
      ...discipline,
    };
  });
}
