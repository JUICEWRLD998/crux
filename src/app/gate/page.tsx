import { TradeGateClient } from "@/components/TradeGateClient";
import { parsePlainEnglishTake, type ParsedTakeIntent } from "@/lib/crux/ai";
import { evaluateTradeGate } from "@/lib/crux/gate";
import { DEFAULT_PRESETS } from "@/lib/external/hyperliquid";
import type { Direction } from "@/lib/centaur/types";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Pre-Trade Execution Gate — Crux",
  description:
    "Deterministic 6-check Centaur evidence gate, Anti-Supertake translator, and drop-in MCP firewall for autonomous AI trading agents.",
};

export default async function GatePage({
  searchParams,
}: {
  searchParams: Promise<{
    asset?: string;
    direction?: string;
    take?: string;
    wallet?: string;
  }>;
}) {
  const params = await searchParams;
  const rawTake = params.take?.trim();
  const rawWallet = params.wallet?.trim() || undefined;

  let asset = (params.asset?.trim() || "BTC").toUpperCase();
  let direction: Direction =
    params.direction?.toLowerCase() === "short" ? "short" : "long";
  let parsedIntent: ParsedTakeIntent | null = null;

  if (rawTake && !params.asset) {
    try {
      parsedIntent = await parsePlainEnglishTake(rawTake);
      asset = parsedIntent.asset;
      direction = parsedIntent.direction;
    } catch {
      parsedIntent = null;
    }
  }

  let initialGate = null;
  let initialError: string | null = null;

  try {
    initialGate = await evaluateTradeGate({
      asset,
      direction,
      walletAddress: rawWallet,
      thesisTake: rawTake,
    });
  } catch (err) {
    initialError =
      err instanceof Error ? err.message : "Failed to evaluate pre-trade gate";
  }

  const whalePresets = DEFAULT_PRESETS.filter(
    (p) => p.kind === "hyperliquid" && p.address
  );

  return (
    <TradeGateClient
      initialGate={initialGate}
      initialParsedIntent={parsedIntent}
      initialError={initialError}
      initialMode={rawTake && !params.asset ? "take" : "ticker"}
      whalePresets={whalePresets}
    />
  );
}
