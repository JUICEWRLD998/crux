import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

import { buildConvictionRadar } from "../src/lib/crux/conviction";
import { buildCruxDebate, buildThesisGraveyard } from "../src/lib/crux/debate";
import { runBookXray } from "../src/lib/crux/xray";
import { evaluateTradeGate } from "../src/lib/crux/gate";
import { DEFAULT_PRESETS } from "../src/lib/external/hyperliquid";

async function main() {
  console.log("=== CRUX Phase 1 Live Engine Verification ===\n");

  // 1. Live Conviction Radar
  const t0 = Date.now();
  const radar = await buildConvictionRadar({ limit: 12 });
  const radarMs = Date.now() - t0;
  console.log(
    `[RADAR] ${radar.scoredTheses.length} theses scored in ${radarMs}ms | Hype Traps: ${radar.hypeTraps.length} | Quiet Conviction: ${radar.quietConviction.length} | Active Debates: ${radar.activeDebates.length}`
  );
  if (radar.hypeTraps[0]) {
    const h = radar.hypeTraps[0];
    console.log(
      `  Top Hype Trap       : ${h.asset.symbol} (${h.side}) Reach=${h.reachScore} vs Evidence=${h.evidenceScore} (delta=${h.divergenceDelta}) — "${h.title.slice(0, 60)}"`
    );
  }
  if (radar.quietConviction[0]) {
    const q = radar.quietConviction[0];
    console.log(
      `  Top Quiet Conviction: ${q.asset.symbol} (${q.side}) Reach=${q.reachScore} vs Evidence=${q.evidenceScore} (delta=+${q.divergenceDelta}) — "${q.title.slice(0, 60)}"`
    );
  }

  // Verify cache hit latency on repeat Radar call
  const tCache = Date.now();
  await buildConvictionRadar({ limit: 12 });
  console.log(`  Cached Radar hit    : ${Date.now() - tCache}ms\n`);

  // 2. Live Crux Debate Courtroom
  const debateTarget = radar.activeDebates[0] ?? radar.scoredTheses[0];
  if (debateTarget) {
    const tDeb = Date.now();
    const debate = await buildCruxDebate(debateTarget.id);
    console.log(
      `[DEBATE #${debateTarget.id} ${debate.asset.symbol}] loaded in ${Date.now() - tDeb}ms`
    );
    console.log(`  Crux            : ${debate.cruxQuestion ?? "(none)"}`);
    console.log(
      `  Reach Verdict   : Bull ${debate.reachVerdict.bullPct}% vs Bear ${debate.reachVerdict.bearPct}% (${debate.reachVerdict.leader})`
    );
    console.log(
      `  Evidence Verdict: Bull ${debate.evidenceVerdict.bullPct}% vs Bear ${debate.evidenceVerdict.bearPct}% (${debate.evidenceVerdict.leader}) | Flipped=${debate.verdictFlipped}`
    );
    console.log(
      `  Sources/Tripwire: ${debate.sourcePosts.length} hydrated posts, ${debate.tripwires.length} tripwires, ${debate.polymarketMatches.length} Polymarket matches\n`
    );
  }

  // 3. Live Thesis Graveyard
  const tGrav = Date.now();
  const graveyard = await buildThesisGraveyard(5);
  console.log(
    `[GRAVEYARD] ${graveyard.length} ended theses analyzed in ${Date.now() - tGrav}ms`
  );
  if (graveyard[0]) {
    const g = graveyard[0];
    console.log(
      `  Latest Ended: ${g.asset.symbol} [${g.status}] cut=${g.cutBeforeDeathCount} bagheld=${g.heldPastInvalidationCount} talk=${g.talkOnlyCount} citations=${g.citations.length} — "${g.title.slice(0, 60)}"\n`
    );
  }

  // 4. Live Hyperliquid Whale X-Ray
  const whalePreset = DEFAULT_PRESETS[0]!;
  const tXray = Date.now();
  const xray = await runBookXray({
    kind: "hyperliquid",
    address: whalePreset.address!,
    maxPositions: 10,
  });
  console.log(
    `[HYPERLIQUID X-RAY] ${xray.label} analyzed in ${Date.now() - tXray}ms`
  );
  console.log(
    `  Grade=${xray.resilienceGrade} (${xray.resilienceScore}/100) | Open=${xray.totalOpenPositions} (analyzed ${xray.analyzedPositionsCount}, Centaur-covered ${xray.coveredPositionsCount})`
  );
  console.log(
    `  Effective Independent Bets: ${xray.effectiveIndependentBets} (${xray.diversificationRatioPct}% independence) | SmartAligned=${xray.smartMoneyAlignedCount} CrowdTraps=${xray.crowdFadeTrapCount} Invalidated=${xray.invalidatedThesisCount}`
  );
  if (xray.overlapPairs[0]) {
    const o = xray.overlapPairs[0];
    console.log(
      `  Top Overlap Pair: ${o.symbolA} ${o.directionA} <-> ${o.symbolB} ${o.directionB} (${o.similarityPct}% sim, ${o.sharedTradersCount} shared traders)`
    );
  }
  if (xray.urgentRisks[0]) {
    console.log(`  Top Urgent Risk : ${xray.urgentRisks[0]}`);
  }
  console.log("");

  // 5. Live Pre-Trade Gate
  const tGate = Date.now();
  const gate = await evaluateTradeGate({
    asset: "NVDA",
    direction: "long",
    walletAddress: whalePreset.address,
  });
  console.log(
    `[PRE-TRADE GATE NVDA LONG] evaluated in ${Date.now() - tGate}ms`
  );
  console.log(
    `  Verdict=${gate.verdict} (${gate.score}/100) | Size=${gate.suggestedSizeMultiplier}x | Checks=${gate.checks.length} | Alt Expressions=${gate.alternativeExpressions.length}`
  );
  console.log(`  Headline: ${gate.headline}`);
}

main().catch((err) => {
  console.error("Engine verification failed:", err);
  process.exit(1);
});
