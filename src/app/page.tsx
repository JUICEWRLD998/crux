import { LandingPageClient } from "@/components/LandingPageClient";
import { buildConvictionRadar } from "@/lib/crux/conviction";
import { buildCruxDebate } from "@/lib/crux/debate";
import { evaluateTradeGate } from "@/lib/crux/gate";
import { buildReceiptPair } from "@/lib/crux/receipt";
import { runBookXray } from "@/lib/crux/xray";
import { DEFAULT_PRESETS } from "@/lib/external/hyperliquid";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "CRUX · Popularity is not conviction",
  description:
    "Re-score live market theses by verified 30-day skill and open holdings. Stress-test Hyperliquid wallets, gate autonomous AI agents via MCP, and monitor thesis stop-losses in Telegram.",
};

const DEFAULT_WHALE =
  DEFAULT_PRESETS.find((p) => p.kind === "hyperliquid" && p.address)?.address ??
  "0xf5d81a135f756ca16544e53c20fc20643ec3ad53";

export default async function HomePage() {
  const [radar, whaleXray, btcGate] = await Promise.all([
    buildConvictionRadar({ limit: 14 }).catch(() => null),
    runBookXray({
      kind: "hyperliquid",
      address: DEFAULT_WHALE,
      maxPositions: 10,
    }).catch(() => null),
    evaluateTradeGate({ asset: "BTC", direction: "long" }).catch(() => null),
  ]);

  const featuredDebateId =
    radar?.activeDebates.find((t) => t.asset.symbol === "NVDA")?.id ??
    radar?.activeDebates[0]?.id ??
    7237;

  const [featuredDebate, receipts] = await Promise.all([
    buildCruxDebate(featuredDebateId).catch(() => null),
    buildReceiptPair("NVDA").catch(() => []),
  ]);

  return (
    <LandingPageClient
      radar={radar}
      featuredDebate={featuredDebate}
      whaleXray={whaleXray}
      btcGate={btcGate}
      receipts={receipts}
    />
  );
}
