import dotenv from "dotenv";
dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ path: ".env", quiet: true });

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { assetDirectory } from "../lib/centaur/directory";
import { getCentaurClient } from "../lib/centaur/client";
import type { AssetClass } from "../lib/centaur/types";
import { parsePlainEnglishTake } from "../lib/crux/ai";
import { buildConvictionRadar } from "../lib/crux/conviction";
import { buildCruxDebate } from "../lib/crux/debate";
import { evaluateTradeGate } from "../lib/crux/gate";
import { runBookXray } from "../lib/crux/xray";
import { isValidEthAddress } from "../lib/external/hyperliquid";

function okJson(data: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(data, null, 2),
      },
    ],
  };
}

function errText(message: string) {
  return {
    isError: true,
    content: [
      {
        type: "text" as const,
        text: JSON.stringify({ error: message }, null, 2),
      },
    ],
  };
}

export function createCruxMcpServer(): McpServer {
  const server = new McpServer({
    name: "crux-mcp",
    version: "0.1.0",
  });

  // 1. Pre-Trade Execution Gate (Human & Autonomous AI Agent Firewall)
  server.registerTool(
    "evaluate_trade_gate",
    {
      title: "Evaluate Pre-Trade Execution Gate",
      description:
        "Deterministic 6-check Centaur evidence firewall for trading agents. Accepts either { asset, direction } or a plain-English { take }, plus optional Hyperliquid walletAddress for portfolio overlap checking. Returns PASS / CAUTION / BLOCK, suggestedSizeMultiplier (0x..1.25x), falsifiable wrong-if stops, opposing crux, and uncrowded specialist alternatives.",
      inputSchema: {
        asset: z
          .string()
          .min(1)
          .max(30)
          .optional()
          .describe("Ticker symbol such as BTC, NVDA, ETH, SOL, SP500, GOLD"),
        direction: z
          .enum(["long", "short"])
          .optional()
          .describe("Proposed trade direction: long or short"),
        take: z
          .string()
          .min(3)
          .max(500)
          .optional()
          .describe(
            "Optional plain-English thesis take (Anti-Supertake mode) if asset/direction are omitted"
          ),
        walletAddress: z
          .string()
          .optional()
          .describe(
            "Optional 0x Hyperliquid wallet address to activate Check #6 (Book Independence overlap check)"
          ),
      },
      annotations: {
        readOnlyHint: true,
        openWorldHint: true,
      },
    },
    async ({ asset, direction, take, walletAddress }) => {
      try {
        if ((!asset || !direction) && !take) {
          return errText(
            "Provide either { asset, direction } or a plain-English { take }."
          );
        }
        if (walletAddress && !isValidEthAddress(walletAddress)) {
          return errText("walletAddress must be a valid 0x Ethereum/Hyperliquid address.");
        }

        let resolvedAsset = asset;
        let resolvedDirection = direction;
        let parsedIntent = null;

        if ((!resolvedAsset || !resolvedDirection) && take) {
          parsedIntent = await parsePlainEnglishTake(take);
          resolvedAsset = parsedIntent.asset;
          resolvedDirection = parsedIntent.direction;
        }

        const gate = await evaluateTradeGate({
          asset: resolvedAsset!,
          direction: resolvedDirection!,
          walletAddress,
          thesisTake: take,
        });

        return okJson({
          allowed: gate.verdict !== "BLOCK",
          verdict: gate.verdict,
          gateScore: gate.score,
          suggestedSizeMultiplier: gate.suggestedSizeMultiplier,
          headline: gate.headline,
          asset: gate.resolvedAsset?.symbol ?? gate.input.assetQuery,
          direction: gate.input.direction,
          parsedIntent,
          checks: gate.checks,
          opposingCrux: gate.opposingCrux,
          dynamicThesisStops: gate.dynamicThesisStops,
          alternativeExpressions: gate.alternativeExpressions.slice(0, 4),
          generatedAt: gate.generatedAt,
        });
      } catch (err) {
        return errText(
          err instanceof Error ? err.message : "Failed to evaluate trade gate"
        );
      }
    }
  );

  // 2. Live Hyperliquid Wallet Book X-Ray
  server.registerTool(
    "xray_hyperliquid_wallet",
    {
      title: "X-Ray Live Hyperliquid Wallet",
      description:
        "Pulls live open perp positions from Hyperliquid for any 0x address and stress-tests the book against Centaur v2 Position Intelligence & Theses. Returns Resilience Grade (A-F), Effective Independent Bets, hidden trader overlaps, crowd fade traps, and active wrong-if tripwires.",
      inputSchema: {
        address: z
          .string()
          .describe("0x Hyperliquid mainnet wallet address (42 chars)"),
        maxPositions: z
          .number()
          .int()
          .min(1)
          .max(20)
          .optional()
          .describe("Maximum largest positions to analyze (default 10, max 20)"),
      },
      annotations: {
        readOnlyHint: true,
        openWorldHint: true,
      },
    },
    async ({ address, maxPositions }) => {
      try {
        if (!isValidEthAddress(address)) {
          return errText("Invalid 0x Hyperliquid wallet address.");
        }
        const xray = await runBookXray({
          kind: "hyperliquid",
          address,
          maxPositions: maxPositions ?? 10,
        });

        return okJson({
          address: xray.address,
          accountValueUsd: xray.accountValueUsd,
          totalNotionalUsd: xray.totalNotionalUsd,
          totalUnrealizedPnlUsd: xray.totalUnrealizedPnlUsd,
          totalOpenPositions: xray.totalOpenPositions,
          analyzedPositionsCount: xray.analyzedPositionsCount,
          coveredPositionsCount: xray.coveredPositionsCount,
          resilienceGrade: xray.resilienceGrade,
          resilienceScore: xray.resilienceScore,
          effectiveIndependentBets: xray.effectiveIndependentBets,
          diversificationRatioPct: xray.diversificationRatioPct,
          smartMoneyAlignedCount: xray.smartMoneyAlignedCount,
          crowdFadeTrapCount: xray.crowdFadeTrapCount,
          invalidatedThesisCount: xray.invalidatedThesisCount,
          urgentRisks: xray.urgentRisks,
          topOverlapPairs: xray.overlapPairs.slice(0, 6),
          positions: xray.positions.map((p) => ({
            symbol: p.symbol,
            direction: p.direction,
            weightPct: p.weightPct,
            unrealizedPnlUsd: p.unrealizedPnlUsd,
            leverage: p.leverage,
            riskStatus: p.riskStatus,
            positionScore: p.positionScore,
            crowdFadeAgainst: p.crowdFadeAgainst,
            smartMoneyDirection: p.smartMoneyDirection,
            wrongIf: p.supportingThesis?.wrongIf ?? null,
            opposingCrux: p.opposingThesis?.crux ?? null,
            flags: p.flags,
          })),
          generatedAt: xray.generatedAt,
        });
      } catch (err) {
        return errText(
          err instanceof Error ? err.message : "Failed to run Hyperliquid X-Ray"
        );
      }
    }
  );

  // 3. Evidence-Weighted Conviction Radar
  server.registerTool(
    "get_conviction_radar",
    {
      title: "Get Evidence-Weighted Conviction Radar",
      description:
        "Re-scores live Centaur v2 theses by verified 30D backer skill and active open holdings instead of social reach. Use filter='hype_traps' to avoid crowded narratives or filter='quiet_conviction' to find high-skill under-hyped setups.",
      inputSchema: {
        assetClass: z
          .enum(["crypto", "stocks", "commodities", "indices", "fx"])
          .optional()
          .describe("Optional asset class filter"),
        filter: z
          .enum(["all", "hype_traps", "quiet_conviction", "active_debates"])
          .optional()
          .describe("Result slice filter (default 'all')"),
        limit: z
          .number()
          .int()
          .min(1)
          .max(25)
          .optional()
          .describe("Max theses to return (default 10)"),
      },
      annotations: {
        readOnlyHint: true,
        openWorldHint: true,
      },
    },
    async ({ assetClass, filter, limit }) => {
      try {
        const radar = await buildConvictionRadar({
          assetClass: assetClass as AssetClass | undefined,
          limit: 18,
        });

        const selected =
          filter === "hype_traps"
            ? radar.hypeTraps
            : filter === "quiet_conviction"
              ? radar.quietConviction
              : filter === "active_debates"
                ? radar.activeDebates
                : radar.scoredTheses;

        const maxRows = limit ?? 10;

        return okJson({
          generatedAt: radar.generatedAt,
          totalLiveTheses: radar.totalLiveTheses,
          signalHighlights: radar.signalHighlights,
          filter: filter ?? "all",
          theses: selected.slice(0, maxRows).map((t) => ({
            thesisId: t.id,
            symbol: t.asset.symbol,
            assetName: t.asset.name,
            assetClass: t.asset.assetClass,
            side: t.side,
            title: t.title,
            quadrant: t.quadrant,
            reachScore: t.reachScore,
            evidenceScore: t.evidenceScore,
            divergenceDelta: t.divergenceDelta,
            activeHolders: `${t.activeHolderCount}/${t.analyzedBackers}`,
            talkOnlyRatioPct: t.talkOnlyRatioPct,
            avgBackerWinRate30d: t.avgBackerWinRate30d,
            wrongIf: t.wrongIf,
            signalTags: t.signalTags,
            hasDebate: Boolean(t.debate && t.debate.counterpartIds.length > 0),
          })),
        });
      } catch (err) {
        return errText(
          err instanceof Error
            ? err.message
            : "Failed to fetch Conviction Radar"
        );
      }
    }
  );

  // 4. Crux Debate Courtroom
  server.registerTool(
    "get_crux_debate",
    {
      title: "Get Bull vs. Bear Crux Debate",
      description:
        "Loads a live Centaur Bull vs. Bear Crux Debate by thesisId or asset ticker (e.g. NVDA, BTC, ETH). Exposes Reach Verdict vs. Evidence Verdict flip, exact crux question, falsifiable wrong-if tripwires, web contextNote, and top verified backers.",
      inputSchema: {
        thesisId: z
          .number()
          .int()
          .positive()
          .optional()
          .describe("Numeric Centaur thesis ID (e.g. 7237)"),
        asset: z
          .string()
          .min(1)
          .max(30)
          .optional()
          .describe(
            "Ticker symbol (e.g. NVDA, BTC) — resolves the highest-importance live thesis for that asset"
          ),
      },
      annotations: {
        readOnlyHint: true,
        openWorldHint: true,
      },
    },
    async ({ thesisId, asset }) => {
      try {
        let resolvedThesisId = thesisId;

        if (!resolvedThesisId) {
          if (!asset) {
            return errText("Provide either { thesisId } or { asset }.");
          }
          const client = getCentaurClient();
          const norm = await assetDirectory.resolveSymbol(
            asset,
            undefined,
            client
          );
          if (!norm) {
            return errText(`Could not resolve Centaur asset for "${asset}".`);
          }
          const assetTheses = await client.getAssetTheses(norm.id);
          const allLive = (assetTheses.theses ?? []).filter(
            (t) => t.status !== "invalidated" && t.status !== "expired"
          );
          allLive.sort((a, b) => (b.importance ?? 0) - (a.importance ?? 0));

          const topDebate =
            allLive.find((t) => Boolean(t.debate && t.debate.counterpartIds.length > 0)) ??
            allLive[0];
          if (!topDebate) {
            return errText(
              `No active Centaur theses found for ${norm.symbol}.`
            );
          }
          resolvedThesisId = topDebate.id;
        }

        const debate = await buildCruxDebate(resolvedThesisId!);

        return okJson({
          generatedAt: debate.generatedAt,
          asset: debate.asset,
          cruxQuestion: debate.cruxQuestion,
          reachVerdict: debate.reachVerdict,
          evidenceVerdict: debate.evidenceVerdict,
          verdictFlipped: debate.verdictFlipped,
          primarySide: {
            thesisId: debate.primarySide.id,
            side: debate.primarySide.side,
            title: debate.primarySide.title,
            statement: debate.primarySide.statement,
            reachScore: debate.primarySide.reachScore,
            evidenceScore: debate.primarySide.evidenceScore,
            divergenceDelta: debate.primarySide.divergenceDelta,
            wrongIf: debate.primarySide.wrongIf,
            activeHolders: `${debate.primarySide.activeHolderCount}/${debate.primarySide.analyzedBackers}`,
            topBackers: debate.primarySide.topBackers.slice(0, 5),
          },
          counterparts: debate.counterparts.map((c) => ({
            thesisId: c.id,
            side: c.side,
            title: c.title,
            reachScore: c.reachScore,
            evidenceScore: c.evidenceScore,
            activeHolders: `${c.activeHolderCount}/${c.analyzedBackers}`,
            wrongIf: c.wrongIf,
          })),
          tripwires: debate.tripwires.slice(0, 8),
          contextNote: debate.contextNote,
          polymarketMatches: debate.polymarketMatches.slice(0, 3),
        });
      } catch (err) {
        return errText(
          err instanceof Error ? err.message : "Failed to load Crux Debate"
        );
      }
    }
  );

  return server;
}

async function main() {
  const server = createCruxMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("[crux-mcp] Connected via stdio (4 Centaur v2 tools ready)");
}

// Only start stdio transport when executed directly as a CLI entrypoint
const isMain =
  typeof process !== "undefined" &&
  process.argv[1] &&
  process.argv[1].replace(/\\/g, "/").endsWith("src/mcp/server.ts");

if (isMain) {
  main().catch((err) => {
    console.error("[crux-mcp] Fatal startup error:", err);
    process.exit(1);
  });
}
