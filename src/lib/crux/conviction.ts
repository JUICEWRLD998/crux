import { CentaurClient, getCentaurClient } from "../centaur/client";
import { assetDirectory, type NormalizedAsset } from "../centaur/directory";
import type {
  AssetClass,
  CentaurThesisBacker,
  CentaurThesisDetail,
  CentaurThesisSummary,
  CrowdFadeRow,
  EarlyOpportunityRow,
  SmartMoneyRow,
  SpecialistIdeaRow,
  TraderPerformanceRow,
  TrendingSignalRow,
} from "../centaur/types";

export type ConvictionQuadrant =
  | "quiet_conviction"
  | "hype_trap"
  | "validated_consensus"
  | "fading_zombie";

export interface BackerEvidenceBreakdown {
  traderId: number;
  traderName: string;
  reachWeight: number;
  decay: number;
  holdingStatus: "aligned_holding" | "talk_only" | "flipped_side";
  holdingReturnPct: number | null;
  winRate30dPct: number | null;
  sharpe30d: number | null;
  scoredPositions30d: number;
  assetSpecificWinRate30dPct: number | null;
  assetSpecificScored30d: number;
  skillMultiplier: number;
  skinMultiplier: number;
  evidenceWeight: number;
}

export interface ScoredThesis {
  id: number;
  assetId: number;
  asset: NormalizedAsset;
  side: "long" | "short" | "both";
  title: string;
  statement: string;
  category: string | null;
  horizon: string | null;
  status: string;
  mustBeTrue: string | null;
  wrongIf: string | null;
  importance: number;
  reachScore: number; // 0-100
  evidenceScore: number; // 0-100
  divergenceDelta: number; // evidenceScore - reachScore
  quadrant: ConvictionQuadrant;
  backerCount: number;
  analyzedBackers: number;
  activeHolderCount: number;
  activeHolderRatioPct: number;
  silentExitOrFlipCount: number;
  talkOnlyRatioPct: number; // tradeViews / (tradeEvents + tradeViews)
  avgBackerWinRate30d: number | null;
  signalTags: string[];
  debate: {
    id: number;
    crux: string;
    counterpartIds: number[];
  } | null;
  hasContextNote: boolean;
  supportCounts: {
    voices: number;
    tradeEvents: number;
    tradeViews: number;
  };
  lastSupportAt: string | null;
  topBackers: BackerEvidenceBreakdown[];
}

export interface ConvictionRadarPayload {
  generatedAt: string;
  totalLiveTheses: number;
  scoredTheses: ScoredThesis[];
  hypeTraps: ScoredThesis[];
  quietConviction: ScoredThesis[];
  activeDebates: ScoredThesis[];
  signalHighlights: {
    smartMoneyCount: number;
    crowdFadeCount: number;
    specialistIdeasCount: number;
    earlyOpportunitiesCount: number;
    trendingCount: number;
  };
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

/**
 * Pure Bayesian-shrunk skill multiplier in [0.15, 1.35].
 * Rewards qualified asset-specific winners; shrinks thin samples (<5 scored)
 * toward neutral (0.55) so small-sample lucky streaks cannot dominate.
 */
export function computeBackerSkillMultiplier(
  overall30d: TraderPerformanceRow | undefined,
  asset30d?: TraderPerformanceRow | undefined
): {
  skillMultiplier: number;
  winRate30dPct: number | null;
  sharpe30d: number | null;
  scored30d: number;
  assetWinRate30dPct: number | null;
  assetScored30d: number;
} {
  const scoreOne = (row: TraderPerformanceRow | undefined): { score: number; weight: number } => {
    if (!row || row.scored <= 0 || row.values.win_rate_pct == null) {
      return { score: 0.52, weight: 0 };
    }
    const winRate = clamp(row.values.win_rate_pct, 0, 100);
    const sharpe = row.values.return_mean_over_sample_sd;
    const medianRet = row.values.median_return_pct;

    // Normalize win rate around 50% baseline -> [0.15, 1.25]
    let raw = 0.55 + ((winRate - 50) / 50) * 0.55;
    if (sharpe != null && Number.isFinite(sharpe)) {
      raw += clamp(sharpe, -1.5, 2.0) * 0.12;
    } else if (medianRet != null && Number.isFinite(medianRet)) {
      raw += clamp(medianRet / 25, -0.2, 0.2);
    }
    raw = clamp(raw, 0.15, 1.35);

    // Bayesian shrinkage: full trust by 8 scored positions
    const reliability = clamp(row.scored / 8, 0.15, 1.0);
    const shrunk = 0.52 * (1 - reliability) + raw * reliability;
    return { score: shrunk, weight: reliability };
  };

  const ov = scoreOne(overall30d);
  const as = scoreOne(asset30d);

  let combined: number;
  if (as.weight > 0 && ov.weight > 0) {
    // Asset-specific skill carries 60% weight when available
    combined = as.score * 0.6 + ov.score * 0.4;
  } else if (as.weight > 0) {
    combined = as.score;
  } else if (ov.weight > 0) {
    combined = ov.score;
  } else {
    combined = 0.5;
  }

  return {
    skillMultiplier: Math.round(clamp(combined, 0.15, 1.35) * 1000) / 1000,
    winRate30dPct: overall30d?.values.win_rate_pct ?? null,
    sharpe30d: overall30d?.values.return_mean_over_sample_sd ?? null,
    scored30d: overall30d?.scored ?? 0,
    assetWinRate30dPct: asset30d?.values.win_rate_pct ?? null,
    assetScored30d: asset30d?.scored ?? 0,
  };
}

/**
 * Separates skin-in-the-game open positions from pure talk (trade_views)
 * and flags backers who flipped direction against the thesis they voiced.
 */
export function evaluateBackerHolding(
  backer: CentaurThesisBacker,
  thesisSide: "long" | "short" | "both"
): {
  status: "aligned_holding" | "talk_only" | "flipped_side";
  skinMultiplier: number;
  holdingReturnPct: number | null;
} {
  if (!backer.holding) {
    return {
      status: "talk_only",
      skinMultiplier: 0.32,
      holdingReturnPct: null,
    };
  }

  const ret =
    backer.holding.openReturnPercent ??
    backer.holding.currentReturnPercentage ??
    null;

  if (
    thesisSide !== "both" &&
    backer.holding.direction &&
    backer.holding.direction !== thesisSide
  ) {
    return {
      status: "flipped_side",
      skinMultiplier: 0.0,
      holdingReturnPct: ret,
    };
  }

  return {
    status: "aligned_holding",
    skinMultiplier: 1.0,
    holdingReturnPct: ret,
  };
}

export function classifyQuadrant(params: {
  reachScore: number;
  evidenceScore: number;
  status: string;
  silentExitRatio: number;
  crowdFadeAgainst: boolean;
}): ConvictionQuadrant {
  if (params.status === "stale" || params.silentExitRatio >= 0.4) {
    return "fading_zombie";
  }
  if (
    (params.reachScore >= 58 && params.evidenceScore <= 46) ||
    (params.crowdFadeAgainst && params.evidenceScore < 55)
  ) {
    return "hype_trap";
  }
  if (params.evidenceScore >= 58 && params.reachScore < 58) {
    return "quiet_conviction";
  }
  if (params.evidenceScore >= 55 && params.reachScore >= 58) {
    return "validated_consensus";
  }
  return params.evidenceScore >= params.reachScore
    ? "quiet_conviction"
    : "hype_trap";
}

export function scoreThesisEvidence(params: {
  thesis: CentaurThesisSummary;
  asset: NormalizedAsset;
  detail: CentaurThesisDetail | null;
  overallPerfByTrader: Map<number, TraderPerformanceRow>;
  assetPerfByTrader: Map<number, TraderPerformanceRow>;
  maxImportanceInCohort: number;
  smartMoney?: SmartMoneyRow;
  crowdFade?: CrowdFadeRow;
  specialistIdea?: SpecialistIdeaRow;
  earlyOpportunity?: EarlyOpportunityRow;
  trending?: TrendingSignalRow;
}): ScoredThesis {
  const { thesis, asset, detail } = params;
  const side: "long" | "short" | "both" =
    thesis.side === "long" || thesis.side === "short" ? thesis.side : "both";

  // Spread Reach Score (0-100) cleanly via sqrt-normalized scale so low-reach
  // emerging theses (importance ~10-30) sit accurately in 15-35 instead of compressing >55
  const maxImp = Math.max(params.maxImportanceInCohort, 20);
  const ratio = clamp(Math.max(thesis.importance, 0) / maxImp, 0, 1);
  const reachScore = round1(clamp(Math.sqrt(ratio) * 100, 0, 100));

  const backers = detail?.backers?.items ?? [];
  const breakdowns: BackerEvidenceBreakdown[] = [];

  let activeHolderCount = 0;
  let silentExitOrFlipCount = 0;
  let totalEvidenceWeight = 0;
  let weightedWinRateSum = 0;
  let weightedWinRateDenom = 0;

  for (const b of backers) {
    const skill = computeBackerSkillMultiplier(
      params.overallPerfByTrader.get(b.traderId),
      params.assetPerfByTrader.get(b.traderId)
    );
    const hold = evaluateBackerHolding(b, side);

    if (hold.status === "aligned_holding") activeHolderCount++;
    if (hold.status === "flipped_side") silentExitOrFlipCount++;

    const decay = clamp(b.decay ?? 0.5, 0.05, 1.0);
    // Evidence weight deliberately ignores reachWeight (popularity) and weights
    // verified skill x real skin-in-the-game x freshness!
    const evidenceWeight =
      Math.round(skill.skillMultiplier * hold.skinMultiplier * decay * 1000) /
      1000;
    totalEvidenceWeight += evidenceWeight;

    const bestWinRate = skill.assetWinRate30dPct ?? skill.winRate30dPct;
    if (bestWinRate !== null) {
      weightedWinRateSum += bestWinRate;
      weightedWinRateDenom += 1;
    }

    breakdowns.push({
      traderId: b.traderId,
      traderName: b.traderName,
      reachWeight: Math.round((b.reachWeight ?? 0) * 100) / 100,
      decay: Math.round(decay * 100) / 100,
      holdingStatus: hold.status,
      holdingReturnPct: hold.holdingReturnPct,
      winRate30dPct: skill.winRate30dPct,
      sharpe30d: skill.sharpe30d,
      scoredPositions30d: skill.scored30d,
      assetSpecificWinRate30dPct: skill.assetWinRate30dPct,
      assetSpecificScored30d: skill.assetScored30d,
      skillMultiplier: skill.skillMultiplier,
      skinMultiplier: hold.skinMultiplier,
      evidenceWeight,
    });
  }

  breakdowns.sort((a, b) => b.evidenceWeight - a.evidenceWeight);

  const analyzed = backers.length;
  const activeHolderRatio = analyzed > 0 ? activeHolderCount / analyzed : 0;
  const silentExitRatio = analyzed > 0 ? silentExitOrFlipCount / analyzed : 0;

  const eventsCount = thesis.supportCounts?.tradeEvents ?? 0;
  const viewsCount = thesis.supportCounts?.tradeViews ?? 0;
  const totalActions = eventsCount + viewsCount;
  const talkOnlyRatio =
    totalActions > 0 ? viewsCount / totalActions : analyzed > 0 ? 1 - activeHolderRatio : 0.5;

  const avgSkill =
    analyzed > 0
      ? breakdowns.reduce((s, b) => s + b.skillMultiplier, 0) / analyzed
      : 0.52;

  // Core Evidence Conviction Score (0-100):
  // 1. Average verified backer skill (0-42 pts, neutral 0.52 -> ~23 pts)
  const skillComponent = clamp(((avgSkill - 0.15) / 0.85) * 42, 0, 42);
  // 2. Real skin-in-the-game holder ratio (0-28 pts)
  const holderComponent = clamp(activeHolderRatio * 28, 0, 28);
  // 3. Real trade events vs pure talk (0-14 pts)
  const tradeActionComponent = clamp((1 - talkOnlyRatio) * 14, 0, 14);
  // 4. Depth of independent evidence weight (0-16 pts, saturating around 5 strong holders)
  const depthComponent = clamp((Math.log1p(totalEvidenceWeight) / Math.log1p(5)) * 16, 0, 16);

  let rawEvidence =
    skillComponent + holderComponent + tradeActionComponent + depthComponent;

  const signalTags: string[] = [];
  let crowdFadeAgainst = false;

  if (side !== "both") {
    if (params.smartMoney) {
      if (params.smartMoney.smart.direction === side) {
        rawEvidence += 12;
        signalTags.push("SMART_MONEY_ALIGNED");
      } else {
        rawEvidence -= 14;
        signalTags.push("SMART_MONEY_OPPOSED");
      }
    }
    if (params.specialistIdea) {
      if (params.specialistIdea.direction === side) {
        rawEvidence += 14;
        signalTags.push("SPECIALIST_CLUSTER");
      } else {
        rawEvidence -= 12;
        signalTags.push("SPECIALISTS_OPPOSED");
      }
    }
    if (params.crowdFade) {
      if (params.crowdFade.direction === side) {
        rawEvidence -= 16;
        crowdFadeAgainst = true;
        signalTags.push("CROWD_FADE_TRAP");
      } else if (params.crowdFade.fadeDirection === side) {
        rawEvidence += 8;
        signalTags.push("CONTRARIAN_FADE");
      }
    }
    if (params.earlyOpportunity && params.earlyOpportunity.direction === side) {
      rawEvidence += 8;
      signalTags.push("EARLY_OPPORTUNITY");
    }
    if (params.trending && params.trending.direction === side && params.trending.delta > 0) {
      signalTags.push("TRENDING_INFLOW");
    }
  }

  if (talkOnlyRatio >= 0.85 && totalActions >= 5) {
    rawEvidence -= 6;
    signalTags.push("HIGH_TALK_LOW_TRADE");
  }
  if (thesis.status === "stale") {
    rawEvidence -= 15;
    signalTags.push("STALE_THESIS");
  }
  if (silentExitOrFlipCount > 0) {
    rawEvidence -= Math.min(12, silentExitOrFlipCount * 4);
    signalTags.push("BACKER_FLIP_DETECTED");
  }

  const evidenceScore = round1(clamp(rawEvidence, 0, 100));
  const divergenceDelta = round1(evidenceScore - reachScore);
  const quadrant = classifyQuadrant({
    reachScore,
    evidenceScore,
    status: thesis.status,
    silentExitRatio,
    crowdFadeAgainst,
  });

  return {
    id: thesis.id,
    assetId: asset.id,
    asset,
    side,
    title: thesis.title,
    statement: thesis.statement,
    category: thesis.category,
    horizon: thesis.horizon,
    status: thesis.status,
    mustBeTrue: thesis.mustBeTrue,
    wrongIf: thesis.wrongIf,
    importance: Math.round(thesis.importance * 100) / 100,
    reachScore,
    evidenceScore,
    divergenceDelta,
    quadrant,
    backerCount: thesis.backerCount,
    analyzedBackers: analyzed,
    activeHolderCount,
    activeHolderRatioPct: round1(activeHolderRatio * 100),
    silentExitOrFlipCount,
    talkOnlyRatioPct: round1(talkOnlyRatio * 100),
    avgBackerWinRate30d:
      weightedWinRateDenom > 0
        ? round1(weightedWinRateSum / weightedWinRateDenom)
        : null,
    signalTags,
    debate: thesis.debate,
    hasContextNote: Boolean(detail?.contextNote?.text),
    supportCounts: thesis.supportCounts,
    lastSupportAt: thesis.lastSupportAt,
    topBackers: breakdowns.slice(0, 8),
  };
}

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIdx = 0;

  async function worker() {
    while (nextIdx < items.length) {
      const idx = nextIdx++;
      results[idx] = await fn(items[idx]!);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () =>
    worker()
  );
  await Promise.all(workers);
  return results;
}

/**
 * Builds the live cross-asset Conviction Radar combining Centaur Theses,
 * Backer Holdings, Asset-Specific & 12M Track Records, and Position Intelligence.
 */
export async function buildConvictionRadar(
  opts?: { assetClass?: AssetClass; limit?: number },
  client: CentaurClient = getCentaurClient()
): Promise<ConvictionRadarPayload> {
  const maxTheses = Math.min(opts?.limit ?? 18, 30);

  const [
    thesesRes,
    emergingRes,
    smartMoneyRes,
    crowdFadeRes,
    specialistRes,
    earlyRes,
    trendingRes,
  ] = await Promise.all([
    client.listTheses({
      assetClass: opts?.assetClass,
      limit: 35,
    }),
    client
      .listTheses({
        assetClass: opts?.assetClass,
        status: "emerging",
        limit: 15,
      })
      .catch(() => ({ theses: [] as CentaurThesisSummary[] })),
    client.getSmartMoney(50).catch(() => ({ results: [] as SmartMoneyRow[] })),
    client.getCrowdFade(50).catch(() => ({ results: [] as CrowdFadeRow[] })),
    client.getSpecialistIdeas(50).catch(() => ({ results: [] as SpecialistIdeaRow[] })),
    client.getEarlyOpportunities(50).catch(() => ({ results: [] as EarlyOpportunityRow[] })),
    client.getTrending(7, 50).catch(() => ({ results: [] as TrendingSignalRow[] })),
  ]);

  const rawTop = (thesesRes.theses ?? []).filter((t) => t.assetId != null);
  const rawEmerging = (emergingRes.theses ?? []).filter((t) => t.assetId != null);

  // Pull theses for Specialist Ideas & Early Opportunities assets so the Radar
  // surfaces genuine high-skill, lower-reach Quiet Conviction setups alongside mega-reach theses
  const specialAssetIds = Array.from(
    new Set([
      ...(specialistRes.results ?? []).slice(0, 3).map((r) => r.assetId),
      ...(earlyRes.results ?? []).slice(0, 4).map((r) => r.assetId),
    ])
  ).slice(0, 5);

  const specialAssetThesesLists = await Promise.all(
    specialAssetIds.map(async (aid) => {
      try {
        const res = await client.getAssetTheses(aid, { limit: 3 });
        return (res.theses ?? [])
          .filter((t) => t.kind === "standard")
          .map((t) => ({ ...t, assetId: aid }));
      } catch {
        return [] as CentaurThesisSummary[];
      }
    })
  );
  const rawSpecial = specialAssetThesesLists.flat();

  // Blend high-reach top theses, specialist/early theses, and emerging theses
  const seenIds = new Set<number>();
  const selected: CentaurThesisSummary[] = [];
  const topQuota = Math.ceil(maxTheses * 0.55);

  for (const t of rawTop) {
    if (selected.length >= topQuota) break;
    if (!seenIds.has(t.id)) {
      seenIds.add(t.id);
      selected.push(t);
    }
  }
  for (const t of [...rawSpecial, ...rawEmerging, ...rawTop.slice(topQuota)]) {
    if (selected.length >= maxTheses) break;
    if (!seenIds.has(t.id)) {
      seenIds.add(t.id);
      selected.push(t);
    }
  }
  const rawTheses = rawTop;

  // Hydrate assets + thesis details in parallel
  const assetIds = selected
    .map((t) => t.assetId)
    .filter((id): id is number => typeof id === "number");

  const [assetMap, details] = await Promise.all([
    assetDirectory.getByIds(assetIds, client),
    mapWithConcurrency(selected, 6, async (t) => {
      try {
        return await client.getThesis(t.id, { backerLimit: 25, limit: 15 });
      } catch {
        return null;
      }
    }),
  ]);

  // Batch-score all unique backers across all selected theses in ONE 12M query
  const allTraderIds = Array.from(
    new Set(
      details.flatMap((d) => (d?.backers?.items ?? []).map((b) => b.traderId))
    )
  );

  const overallPerfRes =
    allTraderIds.length > 0
      ? await client
          .queryTraderPerformance({
            traderIds: allTraderIds,
            horizons: ["30D"],
            minimumScoredPositions: 3,
          })
          .catch(() => null)
      : null;

  const overallPerfByTrader = new Map<number, TraderPerformanceRow>();
  for (const row of overallPerfRes?.rows ?? []) {
    if (row.horizon === "30D") {
      overallPerfByTrader.set(row.traderId, row);
    }
  }

  // Index Position Intelligence by assetId (and direction where appropriate)
  const smartMoneyMap = new Map<number, SmartMoneyRow>();
  for (const row of smartMoneyRes.results ?? []) smartMoneyMap.set(row.assetId, row);

  const crowdFadeMap = new Map<number, CrowdFadeRow>();
  for (const row of crowdFadeRes.results ?? []) crowdFadeMap.set(row.assetId, row);

  const specialistMap = new Map<number, SpecialistIdeaRow>();
  for (const row of specialistRes.results ?? []) specialistMap.set(row.assetId, row);

  const earlyMap = new Map<number, EarlyOpportunityRow>();
  for (const row of earlyRes.results ?? []) earlyMap.set(row.assetId, row);

  const trendingMap = new Map<number, TrendingSignalRow>();
  for (const row of trendingRes.results ?? []) trendingMap.set(row.assetId, row);

  const maxImportanceInCohort = selected.reduce(
    (m, t) => Math.max(m, t.importance ?? 0),
    1
  );

  const scoredTheses: ScoredThesis[] = selected.map((thesis, idx) => {
    const assetId = thesis.assetId!;
    const asset: NormalizedAsset = assetMap.get(assetId) ?? {
      id: assetId,
      symbol: `#${assetId}`,
      name: `Asset #${assetId}`,
      slug: null,
      assetClass: "other",
      logoUrl: null,
    };
    return scoreThesisEvidence({
      thesis,
      asset,
      detail: details[idx] ?? null,
      overallPerfByTrader,
      assetPerfByTrader: new Map(), // Deep per-asset scoring runs on Debate & Gate drill-down
      maxImportanceInCohort,
      smartMoney: smartMoneyMap.get(assetId),
      crowdFade: crowdFadeMap.get(assetId),
      specialistIdea: specialistMap.get(assetId),
      earlyOpportunity: earlyMap.get(assetId),
      trending: trendingMap.get(assetId),
    });
  });

  const hypeTraps = [...scoredTheses]
    .filter((t) => t.quadrant === "hype_trap" || t.divergenceDelta <= -12)
    .sort((a, b) => a.divergenceDelta - b.divergenceDelta)
    .slice(0, 6);

  const quietConviction = [...scoredTheses]
    .filter((t) => t.quadrant === "quiet_conviction" || t.divergenceDelta >= 8)
    .sort((a, b) => b.evidenceScore - a.evidenceScore || b.divergenceDelta - a.divergenceDelta)
    .slice(0, 6);

  const activeDebates = scoredTheses
    .filter((t) => t.debate !== null)
    .sort((a, b) => b.importance - a.importance)
    .slice(0, 8);

  return {
    generatedAt: new Date().toISOString(),
    totalLiveTheses: rawTheses.length,
    scoredTheses,
    hypeTraps,
    quietConviction,
    activeDebates,
    signalHighlights: {
      smartMoneyCount: smartMoneyRes.results?.length ?? 0,
      crowdFadeCount: crowdFadeRes.results?.length ?? 0,
      specialistIdeasCount: specialistRes.results?.length ?? 0,
      earlyOpportunitiesCount: earlyRes.results?.length ?? 0,
      trendingCount: trendingRes.results?.length ?? 0,
    },
  };
}
