import { AgentsClient } from "@/components/AgentsClient";
import { evaluateTradeGate } from "@/lib/crux/gate";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Agents & MCP — Crux",
  description:
    "Connect Claude, Cursor or any trading agent to the CRUX pre-trade gate over MCP, or use the same engine from Telegram.",
};

export default async function AgentsPage() {
  const sample = await evaluateTradeGate({ asset: "BTC", direction: "long" }).catch(
    () => null
  );
  return <AgentsClient sampleGate={sample} />;
}
