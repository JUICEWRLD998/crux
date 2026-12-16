import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

import { buildCallReceipt } from "../src/lib/crux/receipt";

// Live check of the Proof of Position engine behind /proof, /api/proof and the CRUX for X extension.
async function main() {
  const first = await buildCallReceipt({ asset: process.argv[2] ?? "NVDA" });
  console.log(`$${first.asset.symbol}: thesis #${first.thesis?.id} gap ${first.thesis?.gap} gate ${first.gate?.verdict} ${first.gate?.size}x`);
  console.log(`known caller handles: ${first.knownHandles.join(", ") || "(none)"}`);

  for (const h of [...first.knownHandles.slice(0, 4), "definitely_not_a_centaur_trader"]) {
    const r = await buildCallReceipt({ asset: first.asset.symbol, handle: h });
    const c = r.caller;
    console.log(`@${h}: ${c?.status} ${c?.traderName ?? ""} win ${c?.winRatePct ?? "-"}% (${c?.scored ?? 0}) side ${c?.side ?? "-"} withCrowd ${c?.withCrowd}`);
  }
}

main().catch((err) => {
  console.error("verify-proof failed:", err);
  process.exit(1);
});
