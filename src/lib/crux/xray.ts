import { CentaurClient, getCentaurClient } from "../centaur/client";
import { assetDirectory, type NormalizedAsset } from "../centaur/directory";
import type {
  CentaurAssetThesesResponse,
  CentaurOpenPosition,
  CentaurThesisSummary,
  CentaurTradeView,
  CrowdFadeRow,
  Direction,
  EarlyOpportunityRow,
  SmartMoneyRow,
  SpecialistIdeaRow,
} from "../centaur/types";
import { fetchHyperliquidBook } from "../external/hyperliquid";

export type PositionRiskStatus =
  | "aligned_smart_money"
  | "crowd_fade_trap"
  | "thesis_invalidated"
  | "smart_money_opposed"
  | "neutral"
  | "uncovered";

export interface XrayInputPosition {
  symbol: string;
  direction: Direction;
  weightUsd?: number;
  entryPrice?: number | null;
  markPrice?: number | null;
  unrealizedPnlUsd?: number | null;
  roePercent?: number | null;
  leverage?: number | null;
  liquidationPrice?: number | null;
}

export type XrayInput =
  | {
      kind: "hyperliquid";
      address: string;
      maxPositions?: number;
    }
  | {
      kind: "multi-asset";
      label?: string;
      positions: XrayInputPosition[];
    };

export interface XrayPositionReport {
  symbol: string;
  direction: Direction;
  weightUsd: number;
  weightPct: number;
  entryPrice: number | null;
  markPrice: number | null;
  unrealizedPnlUsd: number | null;
  roePercent: number | null;
  leverage: number | null;
  liquidationPrice: number | null;
  centaurAsset: NormalizedAsset | null;
  riskStatus: PositionRiskStatus;
  positionScore: number; // 0-100 (higher = healthier / better supported)
  centaurOpenLongs: number;
  centaurOpenShorts: number;
  talkViewsCount: number;
  smartMoneyDirection: Direction | null;
  smartMoneyGap: number | null;
  crowdFadeAgainst: boolean;
  crowdFadeOpenReturnPct: number | null;
  specialistAligned: boolean;
  specialistWinRateAvgPct: number | null;
  supportingThesis: {
    id: number;
    title: string;
    status: string;
    importance: number;
    backerCount: number;
    wrongIf: string | null;
    mustBeTrue: string | null;
  } | null;
  opposingThesis: {
    id: number;
    title: string;
    crux: string | null;
    importance: number;
    backerCount: number;
  } | null;
  recentInvalidatedThesis: {
    id: number;
    title: string;
    endedAt: string | null;
    reason: string | null;
  } | null;
  flags: string[];
}

export interface OverlapPair {
  symbolA: string;
  directionA: Direction;
  symbolB: string;
  directionB: Direction;
  similarityPct: number; // 0-100
  sharedTradersCount: number;
  sharedReason: string;
}

export interface BookXrayPayload {
  generatedAt: string;
  kind: "hyperliquid" | "multi-asset";
  label: string;
  address: string | null;
  accountValueUsd: number | null;
  totalNotionalUsd: number;
  totalUnrealizedPnlUsd: number | null;
  totalOpenPositions: number;
  analyzedPositionsCount: number;
  coveredPositionsCount: number;
  resilienceScore: number; // 0-100
  resilienceGrade: "A" | "B" | "C" | "D" | "F";
  effectiveIndependentBets: number;
  diversificationRatioPct: number;
  smartMoneyAlignedCount: number;
  crowdFadeTrapCount: number;
  invalidatedThesisCount: number;
  urgentRisks: string[];
  overlapPairs: OverlapPair[];
  positions: XrayPositionReport[];
}

export interface CohortNode {
  symbol: string;
  direction: Direction;
  weight: number;
  assetClass: string;
  alignedTraderIds: Set<number>;
  thesisCategories: Set<string>;
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Computes Effective Independent Bets (Herfindahl / effective-number-of-bets)
 * from pairwise verified Centaur trader-cohort & thesis overlap across positions.
 * Strictly bounded within [1, N] for N >= 1.
 */
export function computeEffectiveIndependentBets(nodes: CohortNode[]): {
  effectiveIndependentBets: number;
  diversificationRatioPct: number;
  overlapPairs: OverlapPair[];
} {
  const n = nodes.length;
  if (n === 0) {
    return {
      effectiveIndependentBets: 0,
      diversificationRatioPct: 0,
      overlapPairs: [],
    };
  }
  if (n === 1) {
    return {
      effectiveIndependentBets: 1,
      diversificationRatioPct: 100,
      overlapPairs: [],
    };
  }

  const totalWeight = nodes.reduce((s, x) => s + Math.max(x.weight, 1), 0);
  const weights = nodes.map((x) => Math.max(x.weight, 1) / totalWeight);

  const overlapPairs: OverlapPair[] = [];
  let denom = 0;

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      let sim = i === j ? 1 : 0;

      if (i !== j) {
        const a = nodes[i]!;
        const b = nodes[j]!;
        let sharedTraders = 0;
        for (const tid of a.alignedTraderIds) {
          if (b.alignedTraderIds.has(tid)) sharedTraders++;
        }

        const minSize = Math.min(a.alignedTraderIds.size, b.alignedTraderIds.size);
        const unionSize =
          a.alignedTraderIds.size + b.alignedTraderIds.size - sharedTraders;

        // Blend Jaccard & Overlap coefficient for cohort concentration
        const jaccard = unionSize > 0 ? sharedTraders / unionSize : 0;
        const overlapCoeff = minSize > 0 ? sharedTraders / minSize : 0;
        const traderSim = jaccard * 0.55 + overlapCoeff * 0.45;

        // Shared thesis category / same-direction asset-class factor floor
        let sharedCat = 0;
        for (const cat of a.thesisCategories) {
          if (b.thesisCategories.has(cat)) sharedCat++;
        }
        const sameDirSameClass =
          a.direction === b.direction &&
          a.assetClass === b.assetClass &&
          a.assetClass !== "other";

        const macroFactor =
          sameDirSameClass
            ? sharedCat > 0
              ? 0.45
              : 0.3
            : a.direction === b.direction && sharedCat > 0
              ? 0.25
              : 0;

        sim = clamp(Math.max(traderSim, macroFactor), 0, 0.96);

        if (i < j && (sharedTraders >= 2 || sim >= 0.32)) {
          const reason =
            sharedTraders >= 2
              ? `${sharedTraders} overlapping Centaur traders holding same directional beta`
              : sameDirSameClass
                ? `Same-side ${a.assetClass} factor & thesis overlap`
                : `Shared thematic thesis category`;

          overlapPairs.push({
            symbolA: a.symbol,
            directionA: a.direction,
            symbolB: b.symbol,
            directionB: b.direction,
            similarityPct: round1(sim * 100),
            sharedTradersCount: sharedTraders,
            sharedReason: reason,
          });
        }
      }

      denom += weights[i]! * weights[j]! * sim;
    }
  }

  const eff = denom > 0 ? clamp(1 / denom, 1, n) : n;
  overlapPairs.sort(
    (a, b) =>
      b.similarityPct - a.similarityPct ||
      b.sharedTradersCount - a.sharedTradersCount
  );

  return {
    effectiveIndependentBets: round2(eff),
    diversificationRatioPct: round1((eff / n) * 100),
    overlapPairs: overlapPairs.slice(0, 8),
  };
}

export function scoreToGrade(score: number): "A" | "B" | "C" | "D" | "F" {
  if (score >= 80) return "A";
  if (score >= 66) return "B";
  if (score >= 52) return "C";
  if (score >= 38) return "D";
  return "F";
}

/**
 * Runs a live Book X-Ray for either a public Hyperliquid wallet address
 * or a custom multi-asset portfolio against Centaur's Theses, Position Intelligence,
 * Open Books, and Trade Views.
 */
export async function runBookXray(
  input: XrayInput,
  client: CentaurClient = getCentaurClient()
): Promise<BookXrayPayload> {
  let label = "";
  let address: string | null = null;
  let accountValueUsd: number | null = null;
  let totalUnrealizedPnlUsd: number | null = null;
  let totalOpenPositions = 0;
  let rawPositions: XrayInputPosition[] = [];

  if (input.kind === "hyperliquid") {
    const hlBook = await fetchHyperliquidBook(input.address);
    address = hlBook.address;
    label = `Hyperliquid ${hlBook.address.slice(0, 6)}...${hlBook.address.slice(-4)}`;
    accountValueUsd = Math.round(hlBook.accountValueUsd);
    totalUnrealizedPnlUsd = Math.round(hlBook.totalUnrealizedPnlUsd);
    totalOpenPositions = hlBook.positions.length;

    const maxPos = Math.min(input.maxPositions ?? 14, 20);
    rawPositions = hlBook.positions.slice(0, maxPos).map((p) => ({
      symbol: p.coin,
      direction: p.direction,
      weightUsd: Math.max(p.notionalUsd, 1),
      entryPrice: p.entryPrice,
      markPrice: p.markPrice,
      unrealizedPnlUsd: p.unrealizedPnlUsd,
      roePercent: round2(p.roePercent),
      leverage: p.leverage,
      liquidationPrice: p.liquidationPrice,
    }));
  } else {
    label = input.label?.trim() || "Multi-Asset Book";
    totalOpenPositions = input.positions.length;
    rawPositions = input.positions.slice(0, 20).map((p) => ({
      ...p,
      symbol: p.symbol.trim().toUpperCase(),
      weightUsd: Math.max(p.weightUsd ?? 10_000, 1),
    }));
  }

  const totalNotionalUsd = rawPositions.reduce(
    (s, p) => s + (p.weightUsd ?? 10_000),
    0
  );

  // Resolve all position tickers to Centaur assets in parallel
  const preferClass = input.kind === "hyperliquid" ? "crypto" : undefined;
  const resolvedAssets = await Promise.all(
    rawPositions.map((p) => assetDirectory.resolveSymbol(p.symbol, preferClass, client))
  );

  const matchedAssetIds = Array.from(
    new Set(
      resolvedAssets
        .filter((a): a is NormalizedAsset => a !== null)
        .map((a) => a.id)
    )
  );

  // Fetch all Centaur intelligence layers in parallel
  const [
    smartMoneyRes,
    crowdFadeRes,
    specialistRes,
    earlyRes,
    openPosRes,
    tradeViewsRes,
    liveThesesByAsset,
    endedThesesByAsset,
  ] = await Promise.all([
    client.getSmartMoney(50).catch(() => ({ results: [] as SmartMoneyRow[] })),
    client.getCrowdFade(50).catch(() => ({ results: [] as CrowdFadeRow[] })),
    client.getSpecialistIdeas(50).catch(() => ({ results: [] as SpecialistIdeaRow[] })),
    client.getEarlyOpportunities(50).catch(() => ({ results: [] as EarlyOpportunityRow[] })),
    matchedAssetIds.length > 0
      ? client
          .listOpenPositions({ assetIds: matchedAssetIds, limit: 200 })
          .catch(() => ({ results: [] as CentaurOpenPosition[] }))
      : Promise.resolve({ results: [] as CentaurOpenPosition[] }),
    matchedAssetIds.length > 0
      ? client
          .listTradeViews({ assetIds: matchedAssetIds, limit: 200 })
          .catch(() => ({ results: [] as CentaurTradeView[] }))
      : Promise.resolve({ results: [] as CentaurTradeView[] }),
    Promise.all(
      matchedAssetIds.map(async (aid) => {
        try {
          const res = await client.getAssetTheses(aid, { limit: 10 });
          return [aid, res] as const;
        } catch {
          return [aid, null] as const;
        }
      })
    ),
    Promise.all(
      matchedAssetIds.map(async (aid) => {
        try {
          const res = await client.getAssetTheses(aid, { state: "ended", limit: 6 });
          return [aid, res] as const;
        } catch {
          return [aid, null] as const;
        }
      })
    ),
  ]);

  const smartMoneyMap = new Map<number, SmartMoneyRow>();
  for (const r of smartMoneyRes.results ?? []) smartMoneyMap.set(r.assetId, r);

  const crowdFadeMap = new Map<number, CrowdFadeRow>();
  for (const r of crowdFadeRes.results ?? []) crowdFadeMap.set(r.assetId, r);

  const specialistMap = new Map<number, SpecialistIdeaRow>();
  for (const r of specialistRes.results ?? []) specialistMap.set(r.assetId, r);

  const earlyMap = new Map<number, EarlyOpportunityRow>();
  for (const r of earlyRes.results ?? []) earlyMap.set(r.assetId, r);

  const liveThesesMap = new Map<number, CentaurAssetThesesResponse | null>(
    liveThesesByAsset
  );
  const endedThesesMap = new Map<number, CentaurAssetThesesResponse | null>(
    endedThesesByAsset
  );

  // Index open positions & trade views per asset
  const openPosByAsset = new Map<number, CentaurOpenPosition[]>();
  for (const pos of openPosRes.results ?? []) {
    const arr = openPosByAsset.get(pos.assetId) ?? [];
    arr.push(pos);
    openPosByAsset.set(pos.assetId, arr);
  }

  const viewsByAsset = new Map<number, CentaurTradeView[]>();
  for (const v of tradeViewsRes.results ?? []) {
    const arr = viewsByAsset.get(v.assetId) ?? [];
    arr.push(v);
    viewsByAsset.set(v.assetId, arr);
  }

  const positionReports: XrayPositionReport[] = [];
  const cohortNodes: CohortNode[] = [];
  const urgentRisks: string[] = [];

  let coveredCount = 0;
  let smartMoneyAlignedCount = 0;
  let crowdFadeTrapCount = 0;
  let invalidatedThesisCount = 0;

  for (let i = 0; i < rawPositions.length; i++) {
    const pos = rawPositions[i]!;
    const asset = resolvedAssets[i] ?? null;
    const weightUsd = pos.weightUsd ?? 10_000;
    const weightPct =
      totalNotionalUsd > 0 ? round1((weightUsd / totalNotionalUsd) * 100) : 0;

    if (!asset) {
      positionReports.push({
        symbol: pos.symbol,
        direction: pos.direction,
        weightUsd: Math.round(weightUsd),
        weightPct,
        entryPrice: pos.entryPrice ?? null,
        markPrice: pos.markPrice ?? null,
        unrealizedPnlUsd: pos.unrealizedPnlUsd ?? null,
        roePercent: pos.roePercent ?? null,
        leverage: pos.leverage ?? null,
        liquidationPrice: pos.liquidationPrice ?? null,
        centaurAsset: null,
        riskStatus: "uncovered",
        positionScore: 45,
        centaurOpenLongs: 0,
        centaurOpenShorts: 0,
        talkViewsCount: 0,
        smartMoneyDirection: null,
        smartMoneyGap: null,
        crowdFadeAgainst: false,
        crowdFadeOpenReturnPct: null,
        specialistAligned: false,
        specialistWinRateAvgPct: null,
        supportingThesis: null,
        opposingThesis: null,
        recentInvalidatedThesis: null,
        flags: ["Outside Centaur vetted trader universe — flying without verified signal"],
      });
      continue;
    }

    coveredCount++;
    const openRows = openPosByAsset.get(asset.id) ?? [];
    const viewRows = viewsByAsset.get(asset.id) ?? [];
    const longHolders = new Set(
      openRows.filter((r) => r.direction === "long").map((r) => r.traderId)
    );
    const shortHolders = new Set(
      openRows.filter((r) => r.direction === "short").map((r) => r.traderId)
    );
    const alignedTraders = pos.direction === "long" ? longHolders : shortHolders;

    const smart = smartMoneyMap.get(asset.id);
    const fade = crowdFadeMap.get(asset.id);
    const spec = specialistMap.get(asset.id);
    const early = earlyMap.get(asset.id);

    const liveTheses: CentaurThesisSummary[] = (
      liveThesesMap.get(asset.id)?.theses ?? []
    ).filter((t) => t.kind === "standard");
    const endedTheses: CentaurThesisSummary[] = (
      endedThesesMap.get(asset.id)?.theses ?? []
    ).filter((t) => t.kind === "standard");

    const supporting =
      liveTheses.find((t) => t.side === pos.direction) ?? null;
    const opposingSide: Direction = pos.direction === "long" ? "short" : "long";
    const opposing =
      liveTheses.find((t) => t.side === opposingSide) ?? null;
    const recentInvalidated =
      endedTheses.find(
        (t) =>
          t.side === pos.direction &&
          (t.status === "invalidated" || t.end?.reason === "invalidated")
      ) ?? null;

    let score = 62;
    const flags: string[] = [];
    let riskStatus: PositionRiskStatus = "neutral";

    const crowdFadeAgainst = Boolean(fade && fade.direction === pos.direction);
    const specialistAligned = Boolean(spec && spec.direction === pos.direction);
    const specialistWinRateAvgPct =
      spec && spec.specialists.length > 0
        ? round1(
            spec.specialists.reduce((s, x) => s + x.winRatePercent, 0) /
              spec.specialists.length
          )
        : null;

    if (smart) {
      if (smart.smart.direction === pos.direction) {
        score += 18;
        smartMoneyAlignedCount++;
        riskStatus = "aligned_smart_money";
        flags.push(
          `Smart Money aligned ${pos.direction.toUpperCase()} (${round1(smart.gap)}pt gap vs crowd)`
        );
      } else {
        score -= 22;
        riskStatus = "smart_money_opposed";
        flags.push(
          `Smart Money is ${smart.smart.direction.toUpperCase()} against your ${pos.direction.toUpperCase()} (${round1(smart.gap)}pt divergence)`
        );
        urgentRisks.push(
          `${pos.symbol} ${pos.direction.toUpperCase()}: Verified Smart Money is positioned ${smart.smart.direction.toUpperCase()} (${round1(smart.gap)}pt gap).`
        );
      }
    }

    if (specialistAligned) {
      score += 15;
      if (riskStatus === "neutral") {
        riskStatus = "aligned_smart_money";
        smartMoneyAlignedCount++;
      }
      flags.push(
        `${spec!.traderCount} asset specialists aligned (${specialistWinRateAvgPct}% avg 30D win rate)`
      );
    } else if (spec && spec.direction !== pos.direction) {
      score -= 18;
      flags.push(
        `${spec.traderCount} asset specialists (${specialistWinRateAvgPct}% win rate) are positioned ${spec.direction.toUpperCase()}`
      );
    }

    if (crowdFadeAgainst) {
      score -= 24;
      crowdFadeTrapCount++;
      riskStatus = "crowd_fade_trap";
      const retStr =
        fade?.openReturnPercent != null ? ` (avg crowd open return ${fade.openReturnPercent}%)` : "";
      flags.push(
        `CROWD FADE TRAP: ${fade?.traderCount} traders crowded ${pos.direction.toUpperCase()}${retStr}`
      );
      urgentRisks.push(
        `${pos.symbol} ${pos.direction.toUpperCase()}: Crowded retail side (${fade?.traderCount} traders) — Centaur Crowd Fade signals ${fade?.fadeDirection.toUpperCase()}.`
      );
    }

    if (recentInvalidated) {
      score -= 22;
      invalidatedThesisCount++;
      riskStatus = "thesis_invalidated";
      flags.push(
        `Recently invalidated ${pos.direction} thesis: "${recentInvalidated.title.slice(0, 70)}"`
      );
      urgentRisks.push(
        `${pos.symbol} ${pos.direction.toUpperCase()}: Supporting thesis "${recentInvalidated.title.slice(0, 65)}" was recently INVALIDATED.`
      );
    }

    if (early && early.direction === pos.direction) {
      score += 8;
      flags.push(`Early Opportunity signal (${early.traderCount} early holders)`);
    }

    if (opposing && (!supporting || opposing.importance > supporting.importance * 1.15)) {
      score -= 8;
      flags.push(
        `Stronger opposing ${opposingSide} thesis active (${opposing.backerCount} backers)`
      );
    }

    if (supporting?.status === "stale") {
      score -= 10;
      flags.push(`Supporting thesis has gone STALE (no fresh voices)`);
    }

    const thesisCats = new Set<string>();
    if (supporting?.category) thesisCats.add(supporting.category);

    cohortNodes.push({
      symbol: pos.symbol,
      direction: pos.direction,
      weight: weightUsd,
      assetClass: asset.assetClass,
      alignedTraderIds: alignedTraders,
      thesisCategories: thesisCats,
    });

    positionReports.push({
      symbol: pos.symbol,
      direction: pos.direction,
      weightUsd: Math.round(weightUsd),
      weightPct,
      entryPrice: pos.entryPrice ?? null,
      markPrice: pos.markPrice ?? null,
      unrealizedPnlUsd: pos.unrealizedPnlUsd ?? null,
      roePercent: pos.roePercent ?? null,
      leverage: pos.leverage ?? null,
      liquidationPrice: pos.liquidationPrice ?? null,
      centaurAsset: asset,
      riskStatus,
      positionScore: Math.round(clamp(score, 0, 100)),
      centaurOpenLongs: longHolders.size,
      centaurOpenShorts: shortHolders.size,
      talkViewsCount: viewRows.length,
      smartMoneyDirection: smart?.smart.direction ?? null,
      smartMoneyGap: smart ? round1(smart.gap) : null,
      crowdFadeAgainst,
      crowdFadeOpenReturnPct: fade?.openReturnPercent ?? null,
      specialistAligned,
      specialistWinRateAvgPct,
      supportingThesis: supporting
        ? {
            id: supporting.id,
            title: supporting.title,
            status: supporting.status,
            importance: round1(supporting.importance),
            backerCount: supporting.backerCount,
            wrongIf: supporting.wrongIf,
            mustBeTrue: supporting.mustBeTrue,
          }
        : null,
      opposingThesis: opposing
        ? {
            id: opposing.id,
            title: opposing.title,
            crux: opposing.debate?.crux ?? supporting?.debate?.crux ?? null,
            importance: round1(opposing.importance),
            backerCount: opposing.backerCount,
          }
        : null,
      recentInvalidatedThesis: recentInvalidated
        ? {
            id: recentInvalidated.id,
            title: recentInvalidated.title,
            endedAt: recentInvalidated.end?.at ?? null,
            reason: recentInvalidated.end?.reason ?? recentInvalidated.status,
          }
        : null,
      flags,
    });
  }

  const independence = computeEffectiveIndependentBets(cohortNodes);

  // Weighted average position resilience adjusted for hidden correlation concentration
  const weightedPosScore =
    positionReports.length > 0
      ? positionReports.reduce(
          (sum, p) => sum + p.positionScore * (p.weightPct / 100),
          0
        )
      : 50;

  const concentrationPenalty =
    cohortNodes.length >= 3 && independence.diversificationRatioPct < 55
      ? Math.round((55 - independence.diversificationRatioPct) * 0.35)
      : 0;

  if (cohortNodes.length >= 3 && independence.diversificationRatioPct < 55) {
    urgentRisks.unshift(
      `Hidden Correlation: ${cohortNodes.length} covered positions collapse into just ${independence.effectiveIndependentBets} Effective Independent Bets (${independence.diversificationRatioPct}% independence).`
    );
  }

  const resilienceScore = Math.round(
    clamp(weightedPosScore - concentrationPenalty, 0, 100)
  );

  return {
    generatedAt: new Date().toISOString(),
    kind: input.kind,
    label,
    address,
    accountValueUsd,
    totalNotionalUsd: Math.round(totalNotionalUsd),
    totalUnrealizedPnlUsd,
    totalOpenPositions,
    analyzedPositionsCount: positionReports.length,
    coveredPositionsCount: coveredCount,
    resilienceScore,
    resilienceGrade: scoreToGrade(resilienceScore),
    effectiveIndependentBets: independence.effectiveIndependentBets,
    diversificationRatioPct: independence.diversificationRatioPct,
    smartMoneyAlignedCount,
    crowdFadeTrapCount,
    invalidatedThesisCount,
    urgentRisks: urgentRisks.slice(0, 6),
    overlapPairs: independence.overlapPairs,
    positions: positionReports,
  };
}
