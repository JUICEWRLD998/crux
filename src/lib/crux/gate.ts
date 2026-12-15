import { CentaurClient, getCentaurClient } from "../centaur/client";
import { assetDirectory, type NormalizedAsset } from "../centaur/directory";
import type {
  CentaurThesisSummary,
  CrowdFadeRow,
  Direction,
  EarlyOpportunityRow,
  SmartMoneyRow,
  SpecialistIdeaRow,
  TraderPerformanceRow,
} from "../centaur/types";
import { scoreThesisEvidence } from "./conviction";
import { runBookXray } from "./xray";

export type GateCheckStatus = "PASS" | "WARN" | "FAIL";
export type GateVerdict = "PASS" | "CAUTION" | "BLOCK";

export interface GateCheckItem {
  id:
    | "evidence_vs_reach"
    | "smart_money_alignment"
    | "crowd_fade_risk"
    | "talk_vs_trade_ratio"
    | "invalidation_radar"
    | "book_independence";
  label: string;
  status: GateCheckStatus;
  summary: string;
  metricValue: string;
}

export interface AlternativeExpression {
  assetId: number;
  symbol: string;
  name: string;
  assetClass: string;
  direction: Direction;
  source: "specialist_ideas" | "early_opportunities";
  rationale: string;
  openReturnPct: number | null;
}

export interface TradeGatePayload {
  generatedAt: string;
  input: {
    assetQuery: string;
    direction: Direction;
    walletAddress?: string;
    thesisTake?: string;
  };
  resolvedAsset: NormalizedAsset | null;
  verdict: GateVerdict;
  score: number; // 0-100
  suggestedSizeMultiplier: number; // 0, 0.25, 0.5, 0.75, 1.0, 1.25
  headline: string;
  checks: GateCheckItem[];
  opposingCrux: {
    thesisId: number;
    title: string;
    crux: string | null;
    backerCount: number;
  } | null;
  dynamicThesisStops: string[];
  alternativeExpressions: AlternativeExpression[];
}

/**
 * Pure verdict combiner from 6 deterministic checks -> PASS / CAUTION / BLOCK + size multiplier.
 */
export function computeGateVerdict(checks: GateCheckItem[]): {
  verdict: GateVerdict;
  score: number;
  suggestedSizeMultiplier: number;
} {
  let score = 68;
  let failCount = 0;
  let warnCount = 0;
  let strongPassCount = 0;

  for (const c of checks) {
    if (c.status === "FAIL") {
      failCount++;
      score -= c.id === "crowd_fade_risk" || c.id === "invalidation_radar" ? 24 : 18;
    } else if (c.status === "WARN") {
      warnCount++;
      score -= 9;
    } else {
      strongPassCount++;
      score += 6;
    }
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  if (failCount >= 2 || score < 38) {
    return { verdict: "BLOCK", score, suggestedSizeMultiplier: 0 };
  }
  if (failCount === 1 || warnCount >= 2 || score < 62) {
    return {
      verdict: "CAUTION",
      score,
      suggestedSizeMultiplier: score < 50 ? 0.25 : 0.5,
    };
  }
  if (score >= 84 && strongPassCount >= 4) {
    return { verdict: "PASS", score, suggestedSizeMultiplier: 1.25 };
  }
  return { verdict: "PASS", score, suggestedSizeMultiplier: 1.0 };
}

/**
 * Deterministic 6-Check Pre-Trade Execution Gate for both human traders
 * and autonomous AI trading agents (MCP / Telegram / Web).
 */
export async function evaluateTradeGate(
  params: {
    asset: string;
    direction: Direction;
    walletAddress?: string;
    existingPositions?: Array<{ symbol: string; direction: Direction }>;
    thesisTake?: string;
  },
  client: CentaurClient = getCentaurClient()
): Promise<TradeGatePayload> {
  const resolvedAsset = await assetDirectory.resolveSymbol(
    params.asset,
    undefined,
    client
  );

  // Pull Position Intelligence views in parallel (also feeds Anti-Supertake alternatives)
  const [smartMoneyRes, crowdFadeRes, specialistRes, earlyRes] =
    await Promise.all([
      client.getSmartMoney(50).catch(() => ({ results: [] as SmartMoneyRow[] })),
      client.getCrowdFade(50).catch(() => ({ results: [] as CrowdFadeRow[] })),
      client.getSpecialistIdeas(50).catch(() => ({ results: [] as SpecialistIdeaRow[] })),
      client.getEarlyOpportunities(50).catch(() => ({ results: [] as EarlyOpportunityRow[] })),
    ]);

  // Build Anti-Supertake uncrowded specialist alternatives
  const altAssetIds = Array.from(
    new Set([
      ...(specialistRes.results ?? []).slice(0, 4).map((r) => r.assetId),
      ...(earlyRes.results ?? []).slice(0, 4).map((r) => r.assetId),
    ])
  );
  const altAssetMap =
    altAssetIds.length > 0
      ? await assetDirectory.getByIds(altAssetIds, client)
      : new Map<number, NormalizedAsset>();

  const alternativeExpressions: AlternativeExpression[] = [];
  for (const s of (specialistRes.results ?? []).slice(0, 3)) {
    if (resolvedAsset && s.assetId === resolvedAsset.id) continue;
    const a = altAssetMap.get(s.assetId);
    if (!a) continue;
    const avgWr =
      s.specialists.length > 0
        ? Math.round(
            (s.specialists.reduce((acc, x) => acc + x.winRatePercent, 0) /
              s.specialists.length) *
              10
          ) / 10
        : null;
    alternativeExpressions.push({
      assetId: a.id,
      symbol: a.symbol,
      name: a.name,
      assetClass: a.assetClass,
      direction: s.direction,
      source: "specialist_ideas",
      rationale: `${s.traderCount} verified ${a.symbol} specialists (${avgWr ?? "60+"}% 30D win rate) aligned ${s.direction.toUpperCase()}`,
      openReturnPct: s.openReturnPercent,
    });
  }
  for (const e of (earlyRes.results ?? []).slice(0, 3)) {
    if (resolvedAsset && e.assetId === resolvedAsset.id) continue;
    if (alternativeExpressions.some((x) => x.assetId === e.assetId)) continue;
    const a = altAssetMap.get(e.assetId);
    if (!a) continue;
    alternativeExpressions.push({
      assetId: a.id,
      symbol: a.symbol,
      name: a.name,
      assetClass: a.assetClass,
      direction: e.direction,
      source: "early_opportunities",
      rationale: `Early lightly-held setup (${e.traderCount} traders, ${e.movementPercent ?? 0}% 7D move) before crowd arrives`,
      openReturnPct: e.openReturnPercent,
    });
  }

  if (!resolvedAsset) {
    return {
      generatedAt: new Date().toISOString(),
      input: {
        assetQuery: params.asset,
        direction: params.direction,
        walletAddress: params.walletAddress,
        thesisTake: params.thesisTake,
      },
      resolvedAsset: null,
      verdict: "CAUTION",
      score: 45,
      suggestedSizeMultiplier: 0.25,
      headline: `Asset "${params.asset}" is outside Centaur's vetted coverage — trade size reduced due to zero verified social positioning.`,
      checks: [
        {
          id: "evidence_vs_reach",
          label: "Evidence vs. Reach Thesis Check",
          status: "WARN",
          summary: `No Centaur asset matched "${params.asset}".`,
          metricValue: "Uncovered",
        },
      ],
      opposingCrux: null,
      dynamicThesisStops: [
        "Set an explicit hard price invalidation before entry (no Centaur thesis stop available).",
      ],
      alternativeExpressions: alternativeExpressions.slice(0, 4),
    };
  }

  const assetId = resolvedAsset.id;
  const opposingSide: Direction = params.direction === "long" ? "short" : "long";

  const [liveThesesRes, endedThesesRes, openPosRes, viewsRes] =
    await Promise.all([
      client.getAssetTheses(assetId, { limit: 15 }).catch(() => null),
      client.getAssetTheses(assetId, { state: "ended", limit: 10 }).catch(() => null),
      client.listOpenPositions({ assetIds: [assetId], limit: 200 }).catch(() => ({ results: [] })),
      client.listTradeViews({ assetIds: [assetId], limit: 100 }).catch(() => ({ results: [] })),
    ]);

  const liveTheses: CentaurThesisSummary[] = (liveThesesRes?.theses ?? []).filter(
    (t) => t.kind === "standard"
  );
  const endedTheses: CentaurThesisSummary[] = (endedThesesRes?.theses ?? []).filter(
    (t) => t.kind === "standard"
  );

  const supporting = liveTheses.find((t) => t.side === params.direction) ?? null;
  const opposing = liveTheses.find((t) => t.side === opposingSide) ?? null;
  const invalidated =
    endedTheses.find(
      (t) =>
        t.side === params.direction &&
        (t.status === "invalidated" || t.end?.reason === "invalidated")
    ) ?? null;

  const smart = smartMoneyRes.results?.find((r) => r.assetId === assetId);
  const fade = crowdFadeRes.results?.find((r) => r.assetId === assetId);
  const spec = specialistRes.results?.find((r) => r.assetId === assetId);
  const early = earlyRes.results?.find((r) => r.assetId === assetId);

  // Hydrate primary supporting thesis & asset-specific backer skill if present
  let scoredSupporting: ReturnType<typeof scoreThesisEvidence> | null = null;
  const dynamicThesisStops: string[] = [];

  if (supporting) {
    const detail = await client
      .getThesis(supporting.id, { backerLimit: 25, limit: 20 })
      .catch(() => null);
    const traderIds = (detail?.backers?.items ?? []).map((b) => b.traderId);
    const [ovPerf, asPerf] = await Promise.all([
      traderIds.length > 0
        ? client
            .queryTraderPerformance({ traderIds, horizons: ["30D"], minimumScoredPositions: 3 })
            .catch(() => null)
        : Promise.resolve(null),
      traderIds.length > 0
        ? client
            .queryTraderPerformance({
              traderIds,
              assetIds: [assetId],
              horizons: ["30D"],
              minimumScoredPositions: 2,
            })
            .catch(() => null)
        : Promise.resolve(null),
    ]);

    const ovMap = new Map<number, TraderPerformanceRow>();
    for (const r of ovPerf?.rows ?? []) if (r.horizon === "30D") ovMap.set(r.traderId, r);
    const asMap = new Map<number, TraderPerformanceRow>();
    for (const r of asPerf?.rows ?? []) if (r.horizon === "30D") asMap.set(r.traderId, r);

    scoredSupporting = scoreThesisEvidence({
      thesis: supporting,
      asset: resolvedAsset,
      detail,
      overallPerfByTrader: ovMap,
      assetPerfByTrader: asMap,
      maxImportanceInCohort: Math.max(supporting.importance, opposing?.importance ?? 1, 50),
      smartMoney: smart,
      crowdFade: fade,
      specialistIdea: spec,
      earlyOpportunity: early,
    });

    if (supporting.wrongIf) {
      dynamicThesisStops.push(`Fundamental Wrong-If: ${supporting.wrongIf}`);
    }
    for (const b of detail?.backers?.items ?? []) {
      for (const r of b.reasons ?? []) {
        if (r.wrongIfLevel != null) {
          dynamicThesisStops.push(
            `Price Invalidation (${r.wrongIfClose || "close"}): ${r.wrongIfLevel} (via ${b.traderName})`
          );
        }
        if (r.expiresAt) {
          dynamicThesisStops.push(
            `Catalyst Expiry: ${r.expiresAt.slice(0, 10)} (via ${b.traderName})`
          );
        }
      }
    }
    const topHolder = scoredSupporting.topBackers.find(
      (b) => b.holdingStatus === "aligned_holding"
    );
    if (topHolder) {
      dynamicThesisStops.push(
        `Specialist Exit Trigger: Watch ${topHolder.traderName} — if their live holding closes, cut exposure.`
      );
    }
  }

  const checks: GateCheckItem[] = [];

  // Check 1: Evidence vs. Reach
  if (scoredSupporting) {
    const status: GateCheckStatus =
      scoredSupporting.quadrant === "hype_trap" ||
      scoredSupporting.quadrant === "fading_zombie"
        ? "FAIL"
        : scoredSupporting.evidenceScore >= 58
          ? "PASS"
          : "WARN";
    checks.push({
      id: "evidence_vs_reach",
      label: "Evidence vs. Reach Conviction",
      status,
      summary:
        status === "FAIL"
          ? `Thesis is classified as ${scoredSupporting.quadrant.replace("_", " ").toUpperCase()} (Reach ${scoredSupporting.reachScore} vs Evidence ${scoredSupporting.evidenceScore}).`
          : `Live ${params.direction} thesis scored ${scoredSupporting.evidenceScore}/100 Evidence vs ${scoredSupporting.reachScore}/100 Reach (${scoredSupporting.activeHolderCount}/${scoredSupporting.analyzedBackers} backers actively holding).`,
      metricValue: `${scoredSupporting.evidenceScore}/100`,
    });
  } else {
    checks.push({
      id: "evidence_vs_reach",
      label: "Evidence vs. Reach Conviction",
      status: opposing ? "WARN" : "WARN",
      summary: opposing
        ? `No active ${params.direction} thesis on ${resolvedAsset.symbol}, while an active ${opposingSide.toUpperCase()} thesis has ${opposing.backerCount} backers.`
        : `No structured live ${params.direction} thesis yet on ${resolvedAsset.symbol}.`,
      metricValue: "No live thesis",
    });
  }

  // Check 2: Smart Money & Specialist Alignment
  if (smart) {
    const aligned = smart.smart.direction === params.direction;
    checks.push({
      id: "smart_money_alignment",
      label: "Smart Money vs. Crowd",
      status: aligned ? "PASS" : "FAIL",
      summary: aligned
        ? `Smart Money is net ${smart.smart.direction.toUpperCase()} (${smart.smart.netPercent}%) vs Crowd ${smart.crowd.direction.toUpperCase()} (${smart.crowd.netPercent}%).`
        : `CONFLICT: Smart Money is positioned ${smart.smart.direction.toUpperCase()} against your ${params.direction.toUpperCase()} (${Math.round(smart.gap)}pt gap).`,
      metricValue: `${aligned ? "Aligned" : "Opposed"} (${Math.round(smart.gap)}pt)`,
    });
  } else if (spec) {
    const aligned = spec.direction === params.direction;
    checks.push({
      id: "smart_money_alignment",
      label: "Asset Specialist Cluster",
      status: aligned ? "PASS" : "FAIL",
      summary: aligned
        ? `${spec.traderCount} verified ${resolvedAsset.symbol} specialists are positioned ${spec.direction.toUpperCase()}.`
        : `${spec.traderCount} verified ${resolvedAsset.symbol} specialists are positioned ${spec.direction.toUpperCase()} against you.`,
      metricValue: aligned ? `${spec.traderCount} Specialists` : "Specialists Opposed",
    });
  } else {
    const openAligned = (openPosRes.results ?? []).filter(
      (p) => p.direction === params.direction
    ).length;
    const openOpp = (openPosRes.results ?? []).filter(
      (p) => p.direction === opposingSide
    ).length;
    checks.push({
      id: "smart_money_alignment",
      label: "Smart Money & Open Skew",
      status: openAligned >= openOpp ? "PASS" : "WARN",
      summary: `Live vetted Centaur open book: ${openAligned} ${params.direction} vs ${openOpp} ${opposingSide} positions.`,
      metricValue: `${openAligned}L / ${openOpp}S`,
    });
  }

  // Check 3: Crowd Fade Risk
  if (fade && fade.direction === params.direction) {
    checks.push({
      id: "crowd_fade_risk",
      label: "Crowd Fade / Exit-Liquidity Trap",
      status: "FAIL",
      summary: `Centaur Crowd Fade flags ${fade.traderCount} crowded ${params.direction.toUpperCase()} traders (avg open return ${fade.openReturnPercent ?? "N/A"}%) — fade direction is ${fade.fadeDirection.toUpperCase()}.`,
      metricValue: `CROWD TRAP (${fade.traderCount})`,
    });
  } else if (fade && fade.fadeDirection === params.direction) {
    checks.push({
      id: "crowd_fade_risk",
      label: "Crowd Fade / Contrarian Tailwind",
      status: "PASS",
      summary: `Your ${params.direction.toUpperCase()} aligns with Centaur's contrarian fade against ${fade.traderCount} crowded ${fade.direction} traders.`,
      metricValue: "Contrarian Tailwind",
    });
  } else {
    checks.push({
      id: "crowd_fade_risk",
      label: "Crowd Fade / Exit-Liquidity Trap",
      status: "PASS",
      summary: `Not currently flagged as an overcrowded retail trap on ${resolvedAsset.symbol}.`,
      metricValue: "Clear",
    });
  }

  // Check 4: Talk vs. Skin-in-the-Game Ratio
  const alignedPositionsCount = (openPosRes.results ?? []).filter(
    (p) => p.direction === params.direction
  ).length;
  const alignedViewsCount = (viewsRes.results ?? []).filter(
    (v) => v.direction === params.direction
  ).length;
  const totalSignalActivity = alignedPositionsCount + alignedViewsCount;
  const talkSharePct =
    totalSignalActivity > 0
      ? Math.round((alignedViewsCount / totalSignalActivity) * 100)
      : 0;

  checks.push({
    id: "talk_vs_trade_ratio",
    label: "Talk vs. Skin-in-the-Game",
    status:
      totalSignalActivity >= 5 && talkSharePct >= 85
        ? "WARN"
        : alignedPositionsCount >= 2
          ? "PASS"
          : "WARN",
    summary: `${alignedPositionsCount} live open ${params.direction} positions vs ${alignedViewsCount} recent talk-only trade views (${talkSharePct}% talk share).`,
    metricValue: `${alignedPositionsCount} pos / ${alignedViewsCount} views`,
  });

  // Check 5: Invalidation & Reality Radar
  if (invalidated) {
    checks.push({
      id: "invalidation_radar",
      label: "Thesis Invalidation Radar",
      status: "FAIL",
      summary: `A ${params.direction} thesis on ${resolvedAsset.symbol} ("${invalidated.title.slice(0, 65)}") was recently INVALIDATED${invalidated.end?.at ? ` on ${invalidated.end.at.slice(0, 10)}` : ""}.`,
      metricValue: "RECENTLY INVALIDATED",
    });
  } else if (supporting?.status === "stale") {
    checks.push({
      id: "invalidation_radar",
      label: "Thesis Invalidation Radar",
      status: "WARN",
      summary: `Primary ${params.direction} thesis is STALE with declining voices.`,
      metricValue: "Stale",
    });
  } else {
    checks.push({
      id: "invalidation_radar",
      label: "Thesis Invalidation Radar",
      status: "PASS",
      summary: `No recently invalidated ${params.direction} thesis detected on ${resolvedAsset.symbol}.`,
      metricValue: "Clean",
    });
  }

  // Check 6: Optional Book Independence Check (if walletAddress or existingPositions supplied)
  if (params.walletAddress || (params.existingPositions && params.existingPositions.length > 0)) {
    try {
      const xray = params.walletAddress
        ? await runBookXray(
            { kind: "hyperliquid", address: params.walletAddress, maxPositions: 10 },
            client
          )
        : await runBookXray(
            {
              kind: "multi-asset",
              positions: [
                ...(params.existingPositions ?? []),
                { symbol: resolvedAsset.symbol, direction: params.direction },
              ],
            },
            client
          );

      const alreadyHolding = xray.positions.some(
        (p) =>
          p.symbol.toUpperCase() === resolvedAsset.symbol.toUpperCase() &&
          p.direction === params.direction
      );
      const lowIndependence = xray.diversificationRatioPct < 55;
      checks.push({
        id: "book_independence",
        label: "Portfolio Independence Impact",
        status: alreadyHolding || lowIndependence ? "WARN" : "PASS",
        summary: alreadyHolding
          ? `Your book already holds ${resolvedAsset.symbol} ${params.direction.toUpperCase()} (${xray.effectiveIndependentBets} effective bets across ${xray.coveredPositionsCount} covered positions).`
          : `Book independence is ${xray.diversificationRatioPct}% (${xray.effectiveIndependentBets} effective independent bets).`,
        metricValue: `${xray.effectiveIndependentBets} eff. bets`,
      });
    } catch {
      // Skip book check cleanly if external wallet lookup fails
    }
  }

  const { verdict, score, suggestedSizeMultiplier } = computeGateVerdict(checks);

  const headline =
    verdict === "BLOCK"
      ? `BLOCK ${params.direction.toUpperCase()} ${resolvedAsset.symbol}: Multiple Centaur risk triggers fired (${checks
          .filter((c) => c.status === "FAIL")
          .map((c) => c.label)
          .join(" + ")}).`
      : verdict === "CAUTION"
        ? `CAUTION on ${params.direction.toUpperCase()} ${resolvedAsset.symbol}: Mixed evidence — size down to ${suggestedSizeMultiplier}x and enforce strict wrong-if stops.`
        : `PASS ${params.direction.toUpperCase()} ${resolvedAsset.symbol}: Evidence, positioning, and invalidation checks are constructive (${suggestedSizeMultiplier}x sizing).`;

  return {
    generatedAt: new Date().toISOString(),
    input: {
      assetQuery: params.asset,
      direction: params.direction,
      walletAddress: params.walletAddress,
      thesisTake: params.thesisTake,
    },
    resolvedAsset,
    verdict,
    score,
    suggestedSizeMultiplier,
    headline,
    checks,
    opposingCrux: opposing
      ? {
          thesisId: opposing.id,
          title: opposing.title,
          crux: opposing.debate?.crux ?? supporting?.debate?.crux ?? null,
          backerCount: opposing.backerCount,
        }
      : null,
    dynamicThesisStops:
      dynamicThesisStops.length > 0
        ? dynamicThesisStops.slice(0, 5)
        : ["No structured thesis wrong-if level yet — define a hard stop before entry."],
    alternativeExpressions: alternativeExpressions.slice(0, 4),
  };
}
