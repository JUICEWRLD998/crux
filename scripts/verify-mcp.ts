import dotenv from "dotenv";
dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ path: ".env", quiet: true });

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

function extractText(result: unknown): string {
  const obj = result as { content?: unknown } | null;
  const content = Array.isArray(obj?.content) ? obj.content : [];
  const first = content[0] as { type?: string; text?: string } | undefined;
  return first?.type === "text" && typeof first.text === "string"
    ? first.text
    : "";
}

async function main() {
  console.log("=== CRUX MCP Server Live Verification ===");

  const isWin = process.platform === "win32";
  const command = isWin ? "cmd.exe" : "npx";
  const args = isWin
    ? ["/c", "npx", "tsx", "src/mcp/server.ts"]
    : ["tsx", "src/mcp/server.ts"];

  const transport = new StdioClientTransport({
    command,
    args,
    cwd: process.cwd(),
    stderr: "pipe",
  });

  const client = new Client({
    name: "crux-mcp-verifier",
    version: "0.1.0",
  });

  await client.connect(transport);
  console.log("1. Connected to crux-mcp over stdio.");

  try {
    const toolsRes = await client.listTools();
    const names = toolsRes.tools.map((t) => t.name);
    console.log(`2. Tools advertised (${names.length}): ${names.join(", ")}`);

    const expected = [
      "evaluate_trade_gate",
      "xray_hyperliquid_wallet",
      "get_conviction_radar",
      "get_crux_debate",
    ];
    for (const name of expected) {
      if (!names.includes(name)) {
        throw new Error(`Missing expected MCP tool: ${name}`);
      }
    }

    // Call 1: evaluate_trade_gate
    const gateRes = await client.callTool({
      name: "evaluate_trade_gate",
      arguments: { asset: "BTC", direction: "long" },
    });
    if (gateRes.isError) {
      throw new Error(`evaluate_trade_gate returned error: ${extractText(gateRes)}`);
    }
    const gateJson = JSON.parse(extractText(gateRes)) as {
      verdict: string;
      gateScore: number;
      suggestedSizeMultiplier: number;
      checks: unknown[];
    };
    console.log(
      `3. evaluate_trade_gate(BTC long) -> ${gateJson.verdict} (score=${gateJson.gateScore}, size=${gateJson.suggestedSizeMultiplier}x, checks=${gateJson.checks.length})`
    );

    // Call 2: get_conviction_radar
    const radarRes = await client.callTool({
      name: "get_conviction_radar",
      arguments: { filter: "hype_traps", limit: 3 },
    });
    if (radarRes.isError) {
      throw new Error(`get_conviction_radar returned error: ${extractText(radarRes)}`);
    }
    const radarJson = JSON.parse(extractText(radarRes)) as {
      theses: Array<{ symbol: string; divergenceDelta: number }>;
    };
    console.log(
      `4. get_conviction_radar(hype_traps) -> ${radarJson.theses.length} traps: ${radarJson.theses
        .map((t) => `${t.symbol}(${t.divergenceDelta})`)
        .join(", ")}`
    );

    // Call 3: get_crux_debate by asset ticker
    const debateRes = await client.callTool({
      name: "get_crux_debate",
      arguments: { asset: "NVDA" },
    });
    if (debateRes.isError) {
      throw new Error(`get_crux_debate returned error: ${extractText(debateRes)}`);
    }
    const debateJson = JSON.parse(extractText(debateRes)) as {
      asset: { symbol: string };
      reachVerdict: { bullPct: number };
      evidenceVerdict: { bullPct: number };
      verdictFlipped: boolean;
    };
    console.log(
      `5. get_crux_debate(NVDA) -> ${debateJson.asset.symbol} Reach Bull=${debateJson.reachVerdict.bullPct}% vs Evidence Bull=${debateJson.evidenceVerdict.bullPct}% (flipped=${debateJson.verdictFlipped})`
    );

    // Call 4: xray_hyperliquid_wallet on live Hyperliquid mainnet wallet
    const xrayRes = await client.callTool({
      name: "xray_hyperliquid_wallet",
      arguments: {
        address: "0xf5d81a135f756ca16544e53c20fc20643ec3ad53",
        maxPositions: 10,
      },
    });
    if (xrayRes.isError) {
      throw new Error(`xray_hyperliquid_wallet returned error: ${extractText(xrayRes)}`);
    }
    const xrayJson = JSON.parse(extractText(xrayRes)) as {
      resilienceGrade: string;
      effectiveIndependentBets: number;
      analyzedPositionsCount: number;
    };
    console.log(
      `6. xray_hyperliquid_wallet(0xf5d8...ad53) -> Grade ${xrayJson.resilienceGrade} (${xrayJson.effectiveIndependentBets}/${xrayJson.analyzedPositionsCount} effective independent bets)`
    );

    console.log("=== ALL 4 MCP TOOLS VERIFIED LIVE ===");
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error("MCP verification failed:", err);
  process.exit(1);
});
