"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Copy, Send, Terminal } from "lucide-react";
import type { TradeGatePayload } from "@/lib/crux/gate";
import { cn } from "@/lib/utils";
import { VerdictChip } from "./ui/badge";
import { buttonVariants } from "./ui/button";
import { PageHeader, Segmented } from "./ui/page";

const TOOLS = [
  {
    name: "evaluate_trade_gate",
    input: "{ asset, direction } | { take }, walletAddress?",
    output: "PASS / CAUTION / BLOCK, size multiplier 0–1.25×, six checks, stops, alternatives",
  },
  {
    name: "xray_hyperliquid_wallet",
    input: "{ address, maxPositions? }",
    output: "Grade A–F, effective independent bets, hidden overlaps, crowd-fade traps",
  },
  {
    name: "get_conviction_radar",
    input: "{ assetClass?, filter?, limit? }",
    output: "Reach vs. verified evidence for live theses: hype traps, quiet conviction",
  },
  {
    name: "get_crux_debate",
    input: "{ thesisId } | { asset }",
    output: "Bull vs. bear by reach and by evidence, wrong-if tripwires, prediction-market odds",
  },
];

const BOT_COMMANDS = [
  ["/radar", "Live hype traps and quiet conviction, with filter buttons"],
  ["/xray 0x…", "Grade any Hyperliquid wallet and get a shareable PNG card"],
  ["/check BTC long", "Run the six-check gate from chat"],
  ["/debate NVDA", "Bull vs. bear scorecard with tripwires"],
  ["/watch 0x… | ASSET", "Alert this chat when a backing thesis breaks"],
  ["/graveyard", "Recently invalidated theses and who cut in time"],
];

type Client = "claude" | "cursor" | "cli";

function configFor(client: Client) {
  if (client === "cli") {
    return ["# Start the stdio server", "npm run mcp", "", "# Live client-to-server check of all 4 tools", "npm run verify:mcp"].join("\n");
  }
  return JSON.stringify(
    {
      mcpServers: {
        crux: {
          command: "npx",
          args: ["tsx", "src/mcp/server.ts"],
          cwd: "/absolute/path/to/crux",
          env: { CENTAUR_API_KEY: "your_centaur_api_key" },
        },
      },
    },
    null,
    2
  );
}

export function AgentsClient({ sampleGate }: { sampleGate: TradeGatePayload | null }) {
  const [client, setClient] = useState<Client>("claude");
  const [copied, setCopied] = useState<string | null>(null);

  const config = configFor(client);
  const sampleJson = useMemo(() => {
    if (!sampleGate) return null;
    return JSON.stringify(
      {
        verdict: sampleGate.verdict,
        allowed: sampleGate.verdict !== "BLOCK",
        gateScore: sampleGate.score,
        suggestedSizeMultiplier: sampleGate.suggestedSizeMultiplier,
        failedChecks: sampleGate.checks.filter((c) => c.status === "FAIL").map((c) => c.id),
        topStop: sampleGate.dynamicThesisStops[0] ?? null,
        alternatives: sampleGate.alternativeExpressions
          .slice(0, 2)
          .map((a) => `${a.symbol} ${a.direction}`),
      },
      null,
      2
    );
  }, [sampleGate]);

  function copy(key: string, text: string) {
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(key);
      setTimeout(() => setCopied((p) => (p === key ? null : p)), 1600);
    });
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Agents & MCP"
        description="One MCP call before every order: verdict and size cap."
        actions={
          <Link href="/gate" className={buttonVariants({ variant: "outline", size: "sm" })}>
            Try the gate by hand
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Setup */}
        <section className="overflow-hidden rounded-[10px] border border-white/[0.07] bg-[#0d1220]">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-3">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-[#7a86a3]" />
              <h2 className="text-[13.5px] font-medium text-[#e6eaf5]">1 · Add crux-mcp to your client</h2>
            </div>
            <Segmented<Client>
              value={client}
              onChange={setClient}
              options={[
                { value: "claude", label: "Claude" },
                { value: "cursor", label: "Cursor" },
                { value: "cli", label: "CLI" },
              ]}
            />
          </header>
          <div className="relative">
            <button
              type="button"
              onClick={() => copy("cfg", config)}
              aria-label="Copy configuration"
              className="absolute top-3 right-3 flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#7a86a3] transition-colors hover:bg-white/[0.06] hover:text-[#e6eaf5]"
            >
              {copied === "cfg" ? <Check className="h-3.5 w-3.5 text-[#34d399]" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
            <pre className="num scroll-quiet overflow-x-auto bg-[#0a0e19] px-4 py-4 text-[12px] leading-relaxed text-[#bcc4d8]">
              {config}
            </pre>
          </div>
          <p className="border-t border-white/[0.06] px-4 py-3 text-[12px] text-[#7a86a3]">
            {client === "cursor"
              ? "Paste into .cursor/mcp.json. "
              : client === "claude"
                ? "Paste into claude_desktop_config.json. "
                : ""}
            Needs a free Centaur API key. Runs over stdio, no hosted service.
          </p>
        </section>

        {/* Live example */}
        <section className="overflow-hidden rounded-[10px] border border-white/[0.07] bg-[#0d1220]">
          <header className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-3">
            <h2 className="text-[13.5px] font-medium text-[#e6eaf5]">2 · Your agent asks before it trades</h2>
            {sampleGate && <VerdictChip verdict={sampleGate.verdict} />}
          </header>
          <div className="space-y-3 px-4 py-4">
            <div className="rounded-[8px] border border-white/[0.06] bg-[#0a0e19] px-3.5 py-3 text-[12.5px] text-[#bcc4d8]">
              <span className="text-[#7a86a3]">Agent → </span>
              <span className="num">evaluate_trade_gate({"{"} asset: &quot;BTC&quot;, direction: &quot;long&quot; {"}"})</span>
            </div>
            {sampleJson ? (
              <pre className="num scroll-quiet max-h-[260px] overflow-auto whitespace-pre-wrap break-words rounded-[8px] border border-white/[0.06] bg-[#0a0e19] px-3.5 py-3 text-[12px] leading-relaxed text-[#bcc4d8]">
                {sampleJson}
              </pre>
            ) : (
              <p className="text-[12.5px] text-[#7a86a3]">Live sample unavailable right now.</p>
            )}
            <p className="text-[12px] text-[#7a86a3]">Live response from the same engine, generated on page load.</p>
          </div>
        </section>
      </div>

      {/* Tools */}
      <section className="overflow-hidden rounded-[10px] border border-white/[0.07] bg-[#0d1220]">
        <header className="border-b border-white/[0.06] px-4 py-3">
          <h2 className="text-[13.5px] font-medium text-[#e6eaf5]">Tools exposed</h2>
        </header>
        <div className="hidden grid-cols-[220px_minmax(0,1fr)_minmax(0,1.2fr)] gap-4 border-b border-white/[0.05] px-4 py-2 text-[11.5px] font-medium text-[#7a86a3] md:grid">
          <span>Tool</span>
          <span>Input</span>
          <span>Returns</span>
        </div>
        <ul className="divide-y divide-white/[0.05]">
          {TOOLS.map((t) => (
            <li key={t.name} className="grid grid-cols-1 gap-1 px-4 py-3 md:grid-cols-[220px_minmax(0,1fr)_minmax(0,1.2fr)] md:gap-4">
              <code className="num text-[12.5px] text-[#e6eaf5]">{t.name}</code>
              <code className="num text-[12px] text-[#97a2bc]">{t.input}</code>
              <span className="text-[12.5px] text-[#97a2bc]">{t.output}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Telegram */}
      <section className="overflow-hidden rounded-[10px] border border-white/[0.07] bg-[#0d1220]">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-3">
          <div>
            <h2 className="text-[13.5px] font-medium text-[#e6eaf5]">Same engine in Telegram</h2>
            <p className="mt-0.5 text-[12px] text-[#7a86a3]">For traders who live in group chats. Paste a bare 0x address in DM to grade it.</p>
          </div>
          <a
            href="https://t.me/cruxii_bot"
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            <Send className="h-3.5 w-3.5" />
            Open @cruxii_bot
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </header>
        <ul className="grid grid-cols-1 divide-y divide-white/[0.05] md:grid-cols-2 md:divide-y-0">
          {BOT_COMMANDS.map(([cmd, desc], i) => (
            <li
              key={cmd}
              className={cn(
                "grid grid-cols-[150px_minmax(0,1fr)] gap-3 px-4 py-3",
                "md:border-b md:border-white/[0.05]",
                i % 2 === 0 && "md:border-r md:border-white/[0.05]"
              )}
            >
              <code className="num text-[12.5px] text-[#e6eaf5]">{cmd}</code>
              <span className="text-[12.5px] text-[#97a2bc]">{desc}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
