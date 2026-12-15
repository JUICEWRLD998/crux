import { describe, expect, it } from "vitest";
import {
  classifyQuadrant,
  computeBackerSkillMultiplier,
  scoreThesisEvidence,
} from "./conviction";
import { computeDebateBalance, evaluateGraveyardDiscipline } from "./debate";
import { computeEffectiveIndependentBets, scoreToGrade } from "./xray";
import { computeGateVerdict } from "./gate";
import type {
  CentaurThesisDetail,
  CentaurThesisSummary,
  TraderPerformanceRow,
} from "../centaur/types";

describe("CRUX Core Quantitative Models", () => {
  describe("Model A — Evidence-Weighted Conviction vs. Reach", () => {
    it("applies Bayesian shrinkage to thin samples while rewarding qualified asset specialists", () => {
      const specialist: TraderPerformanceRow = {
        traderId: 1,
        horizon: "30D",
        sampled: 10,
        scored: 10,
        coverage: 1,
        qualified: true,
        values: {
          win_rate_pct: 80,
          mean_return_pct: 12,
          median_return_pct: 9,
          return_mean_over_sample_sd: 1.5,
        },
      };
      const thinLucky: TraderPerformanceRow = {
        traderId: 2,
        horizon: "30D",
        sampled: 1,
        scored: 1,
        coverage: 1,
        qualified: false,
        values: {
          win_rate_pct: 100,
          mean_return_pct: 25,
          median_return_pct: 25,
          return_mean_over_sample_sd: null,
        },
      };
      const losingTrader: TraderPerformanceRow = {
        traderId: 3,
        horizon: "30D",
        sampled: 12,
        scored: 12,
        coverage: 1,
        qualified: true,
        values: {
          win_rate_pct: 25,
          mean_return_pct: -8,
          median_return_pct: -6,
          return_mean_over_sample_sd: -0.9,
        },
      };

      const specRes = computeBackerSkillMultiplier(specialist, specialist);
      const thinRes = computeBackerSkillMultiplier(thinLucky);
      const loseRes = computeBackerSkillMultiplier(losingTrader);

      expect(specRes.skillMultiplier).toBeGreaterThan(0.95);
      expect(thinRes.skillMultiplier).toBeLessThan(specRes.skillMultiplier);
      expect(thinRes.skillMultiplier).toBeGreaterThan(0.52);
      expect(loseRes.skillMultiplier).toBeLessThan(0.35);
    });

    it("flags high-reach talk-only crowded theses as Hype Traps and skilled quiet theses as Quiet Conviction", () => {
      const asset = {
        id: 822,
        symbol: "NVDA",
        name: "NVIDIA",
        slug: "nvda",
        assetClass: "stocks" as const,
        logoUrl: null,
      };

      const hypeThesis: CentaurThesisSummary = {
        id: 1,
        assetId: 822,
        kind: "standard",
        side: "long",
        title: "Crowded retail hype",
        statement: "Everyone is tweeting long",
        category: "Momentum",
        horizon: "swing",
        mustBeTrue: "Price keeps pumping",
        wrongIf: "Breaks support",
        status: "active",
        importance: 300,
        backerCount: 25,
        firstVoicedAt: "2026-11-01T00:00:00Z",
        lastSupportAt: "2026-12-15T00:00:00Z",
        end: null,
        debate: null,
        supportCounts: { voices: 50, tradeEvents: 2, tradeViews: 98 },
      };

      const hypeDetail: CentaurThesisDetail = {
        requestedId: 1,
        thesisId: 1,
        mergedFromId: null,
        generation: null,
        thesis: hypeThesis,
        backers: {
          total: 2,
          returned: 2,
          items: [
            {
              traderId: 10,
              traderName: "Loud Talker",
              muted: false,
              counts: true,
              reachWeight: 20,
              boost: 1,
              decay: 0.9,
              weight: 18,
              firstVoicedAt: null,
              lastVoicedAt: null,
              lastSupportAt: null,
              holding: null, // talk only!
              reasons: [],
              reasonsTotal: 1,
            },
          ],
        },
        links: { items: [], total: 0, nextCursor: null },
      };

      const perfMap = new Map<number, TraderPerformanceRow>([
        [
          10,
          {
            traderId: 10,
            horizon: "30D",
            sampled: 10,
            scored: 10,
            coverage: 1,
            qualified: true,
            values: { win_rate_pct: 30, return_mean_over_sample_sd: -0.6 },
          },
        ],
      ]);

      const hypeScored = scoreThesisEvidence({
        thesis: hypeThesis,
        asset,
        detail: hypeDetail,
        overallPerfByTrader: perfMap,
        assetPerfByTrader: new Map(),
        maxImportanceInCohort: 320,
        crowdFade: {
          assetId: 822,
          direction: "long",
          traderCount: 14,
          positionCount: 15,
          pricedEntries: 15,
          averageEntry: 140,
          currentPrice: 127,
          currentQuoteAt: null,
          priceStatus: "available",
          openReturnPercent: -9.2,
          net: 11,
          fadeDirection: "short",
        },
      });

      expect(hypeScored.quadrant).toBe("hype_trap");
      expect(hypeScored.reachScore).toBeGreaterThan(85);
      expect(hypeScored.evidenceScore).toBeLessThan(35);
      expect(hypeScored.divergenceDelta).toBeLessThan(-50);
      expect(hypeScored.signalTags).toContain("CROWD_FADE_TRAP");

      expect(
        classifyQuadrant({
          reachScore: 28,
          evidenceScore: 76,
          status: "emerging",
          silentExitRatio: 0,
          crowdFadeAgainst: false,
        })
      ).toBe("quiet_conviction");
    });
  });

  describe("Model B — Effective Independent Bets (Overlap Math)", () => {
    it("penalizes overlapping trader cohorts and rewards orthogonal positions", () => {
      const sharedCohort = new Set([1, 2, 3, 4, 5, 6]);
      const correlated = computeEffectiveIndependentBets([
        {
          symbol: "BTC",
          direction: "long",
          weight: 50,
          assetClass: "crypto",
          alignedTraderIds: sharedCohort,
          thesisCategories: new Set(["Macro"]),
        },
        {
          symbol: "ETH",
          direction: "long",
          weight: 50,
          assetClass: "crypto",
          alignedTraderIds: sharedCohort,
          thesisCategories: new Set(["Macro"]),
        },
        {
          symbol: "SOL",
          direction: "long",
          weight: 50,
          assetClass: "crypto",
          alignedTraderIds: sharedCohort,
          thesisCategories: new Set(["Macro"]),
        },
      ]);

      const orthogonal = computeEffectiveIndependentBets([
        {
          symbol: "BTC",
          direction: "long",
          weight: 50,
          assetClass: "crypto",
          alignedTraderIds: new Set([1, 2, 3]),
          thesisCategories: new Set(["Flow"]),
        },
        {
          symbol: "GOLD",
          direction: "long",
          weight: 50,
          assetClass: "commodities",
          alignedTraderIds: new Set([10, 11, 12]),
          thesisCategories: new Set(["CentralBank"]),
        },
        {
          symbol: "TSLA",
          direction: "short",
          weight: 50,
          assetClass: "stocks",
          alignedTraderIds: new Set([20, 21, 22]),
          thesisCategories: new Set(["Valuation"]),
        },
      ]);

      expect(correlated.effectiveIndependentBets).toBeLessThan(1.2);
      expect(correlated.overlapPairs.length).toBeGreaterThan(0);
      expect(orthogonal.effectiveIndependentBets).toBe(3);
      expect(orthogonal.diversificationRatioPct).toBe(100);
      expect(scoreToGrade(82)).toBe("A");
      expect(scoreToGrade(30)).toBe("F");
    });
  });

  describe("Model C — Debate Balance & Graveyard Exit Discipline", () => {
    it("detects bull/bear balance and separates cut-before-death from bagholders", () => {
      const bal = computeDebateBalance(80, 20);
      expect(bal.leader).toBe("bull");
      expect(bal.bullPct).toBe(80);

      const endedDetail: CentaurThesisDetail = {
        requestedId: 99,
        thesisId: 99,
        mergedFromId: null,
        generation: null,
        thesis: {
          id: 99,
          assetId: 909,
          kind: "standard",
          side: "long",
          title: "Launch executes on time",
          statement: "No delays",
          category: "Fundamental",
          horizon: "swing",
          mustBeTrue: "Launch on schedule",
          wrongIf: "Launch delayed",
          status: "invalidated",
          importance: 0,
          backerCount: 3,
          firstVoicedAt: null,
          lastSupportAt: null,
          end: { at: "2026-12-15T06:00:00Z", reason: "invalidated" },
          debate: null,
          supportCounts: { voices: 3, tradeEvents: 2, tradeViews: 1 },
        },
        backers: {
          total: 3,
          returned: 3,
          items: [
            {
              traderId: 1,
              traderName: "Disciplined Pro",
              muted: false,
              counts: false,
              reachWeight: 5,
              boost: 1,
              decay: 0.5,
              weight: 2.5,
              firstVoicedAt: null,
              lastVoicedAt: null,
              lastSupportAt: null,
              holding: null,
              reasons: [],
              reasonsTotal: 1,
            },
            {
              traderId: 2,
              traderName: "Still Bagholding",
              muted: false,
              counts: true,
              reachWeight: 8,
              boost: 1,
              decay: 0.5,
              weight: 4,
              firstVoicedAt: null,
              lastVoicedAt: null,
              lastSupportAt: null,
              holding: { direction: "long", openReturnPercent: -28 },
              reasons: [],
              reasonsTotal: 1,
            },
            {
              traderId: 3,
              traderName: "Commentator Only",
              muted: false,
              counts: true,
              reachWeight: 4,
              boost: 1,
              decay: 0.5,
              weight: 2,
              firstVoicedAt: null,
              lastVoicedAt: null,
              lastSupportAt: null,
              holding: null,
              reasons: [],
              reasonsTotal: 1,
            },
          ],
        },
        links: {
          total: 1,
          nextCursor: null,
          items: [
            {
              kind: "trade_event",
              id: 1,
              traderId: 1,
              supportAt: "2026-12-01T00:00:00Z",
              direction: "long",
              eventType: "open",
              messageId: null,
            },
          ],
        },
      };

      const disc = evaluateGraveyardDiscipline(endedDetail, "invalidated");
      expect(disc.cutBeforeDeathCount).toBe(1);
      expect(disc.heldPastInvalidationCount).toBe(1);
      expect(disc.talkOnlyCount).toBe(1);
      expect(disc.disciplineScorePct).toBe(50);
    });
  });

  describe("Model D — Deterministic Pre-Trade Execution Gate", () => {
    it("blocks when multiple fail checks trigger and boosts sizing when checks pass", () => {
      const blocked = computeGateVerdict([
        {
          id: "crowd_fade_risk",
          label: "Crowd Fade",
          status: "FAIL",
          summary: "Crowded",
          metricValue: "FAIL",
        },
        {
          id: "invalidation_radar",
          label: "Invalidation",
          status: "FAIL",
          summary: "Invalidated",
          metricValue: "FAIL",
        },
      ]);
      expect(blocked.verdict).toBe("BLOCK");
      expect(blocked.suggestedSizeMultiplier).toBe(0);

      const passed = computeGateVerdict([
        {
          id: "evidence_vs_reach",
          label: "Evidence",
          status: "PASS",
          summary: "Strong",
          metricValue: "78/100",
        },
        {
          id: "smart_money_alignment",
          label: "Smart Money",
          status: "PASS",
          summary: "Aligned",
          metricValue: "Aligned",
        },
        {
          id: "crowd_fade_risk",
          label: "Crowd Fade",
          status: "PASS",
          summary: "Clear",
          metricValue: "Clear",
        },
        {
          id: "invalidation_radar",
          label: "Invalidation",
          status: "PASS",
          summary: "Clean",
          metricValue: "Clean",
        },
      ]);
      expect(passed.verdict).toBe("PASS");
      expect(passed.suggestedSizeMultiplier).toBe(1.25);
    });
  });
});
