import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

import {
  buildGatePromptAndFallback,
  generateGroundedBrief,
  getAiProviderStatus,
  parsePlainEnglishTake,
} from "../src/lib/crux/ai";
import { evaluateTradeGate } from "../src/lib/crux/gate";

async function main() {
  const status = getAiProviderStatus();
  console.log("=== CRUX Phase 2 AI Verification ===");
  console.log(`Provider : ${status.provider}`);
  console.log(`Model    : ${status.model}\n`);

  const sampleTake = "Hyperscaler AI capex keeps NVDA cheap despite plateau fears";
  const intent = await parsePlainEnglishTake(sampleTake);
  console.log("[1] Parsed Take Intent:", intent);

  const gate = await evaluateTradeGate({
    asset: intent.asset,
    direction: intent.direction,
    thesisTake: intent.coreClaim,
  });
  const { prompt, fallback } = buildGatePromptAndFallback(gate);

  const t0 = Date.now();
  const brief = await generateGroundedBrief({ prompt, fallback });
  console.log(
    `\n[2] Grounded Brief generated in ${Date.now() - t0}ms via ${brief.provider} (${brief.model}):\n`
  );
  console.log(brief.markdown);
}

main().catch((err) => {
  console.error("AI verification failed:", err);
  process.exit(1);
});
