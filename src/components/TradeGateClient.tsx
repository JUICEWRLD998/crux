"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Crosshair,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Terminal,
  Wallet,
} from "lucide-react";
import type { ParsedTakeIntent } from "@/lib/crux/ai";
import type {
  AlternativeExpression,
  GateCheckItem,
  GateVerdict,
  TradeGatePayload,
} from "@/lib/crux/gate";
import type { PresetPortfolio } from "@/lib/external/hyperliquid";
import { cn } from "@/lib/utils";
import { AiAnalystDrawer, type AiBriefContext } from "./AiAnalystDrawer";
import { Badge } from "./ui/badge";
import { Button, buttonVariants } from "./ui/button";
import { Card } from "./ui/card";
import { Input } from "./ui/input";
import { TabsList, TabsTrigger } from "./ui/tabs";

interface TradeGateClientProps {
  initialGate: TradeGatePayload | null;
  initialParsedIntent: ParsedTakeIntent | null;
  initialError: string | null;
  initialMode: "ticker" | "take";
  whalePresets: PresetPortfolio[];
}

const QUICK_TRADES: Array<{
  asset: string;
  direction: "long" | "short";
  label: string;
}> = [
  { asset: "BTC", direction: "long", label: "BTC Long" },
  { asset: "NVDA", direction: "long", label: "NVDA Long" },
  { asset: "ETH", direction: "long", label: "ETH Long" },
  { asset: "SOL", direction: "long", label: "SOL Long" },
  { asset: "SP500", direction: "long", label: "SP500 Long" },
  { asset: "NVDA", direction: "short", label: "NVDA Short" },
];

const EXAMPLE_TAKES = [
  "Hyperscaler AI capex keeps pushing GPU names higher",
  "Bitcoin leverage washout is finished so BTC rebounds next",
  "Crowd is over-positioned in NVDA and margins compress",
];

const SIZE_STEPS = [0, 0.25, 0.5, 0.75, 1.0, 1.25];

const MCP_TOOLS = [
  {
    name: "evaluate_trade_gate",
    params: "asset | take, direction, walletAddress?",
    summary: "Returns deterministic PASS / CAUTION / BLOCK, size multiplier, stops, and specialist alternatives.",
  },
  {
    name: "xray_hyperliquid_wallet",
    params: "address, maxPositions?",
    summary: "Pulls live Hyperliquid open perps and computes Effective Independent Bets & hidden trader overlap.",
  },
  {
    name: "get_conviction_radar",
    params: "assetClass?, filter?, limit?",
    summary: "Streams live Reach vs. Verified Evidence scores to surface Hype Traps and Quiet Conviction.",
  },
  {
    name: "get_crux_debate",
    params: "thesisId | asset",
    summary: "Returns Bull vs. Bear crux question, Reach vs. Evidence flip, wrong-if tripwires, and top backers.",
  },
];

function verdictTone(verdict: GateVerdict) {
  if (verdict === "BLOCK") {
    return {
      text: "text-[#fb7185]",
      border: "border-[#fb7185]/35",
      bg: "bg-[#fb7185]/12",
      wash: "border-t-2 border-t-[#e5484d]/75",
      bar: "bg-[#fb7185]",
      label: "Blocked — Do not chase",
    };
  }
  if (verdict === "CAUTION") {
    return {
      text: "text-amber-300",
      border: "border-amber-500/35",
      bg: "bg-amber-500/12",
      wash: "border-t-2 border-t-amber-400/75",
      bar: "bg-amber-400",
      label: "Caution — Cut size & watch stops",
    };
  }
  return {
    text: "text-[#34d399]",
    border: "border-[#34d399]/35",
    bg: "bg-[#34d399]/12",
    wash: "border-t-2 border-t-[#4cc38a]/75",
    bar: "bg-[#34d399]",
    label: "Cleared — Verified evidence aligned",
  };
}

function CheckRow({ item }: { item: GateCheckItem }) {
  const Icon =
    item.status === "PASS"
      ? CheckCircle2
      : item.status === "WARN"
        ? AlertTriangle
        : ShieldX;

  const badgeVariant =
    item.status === "PASS"
      ? "emerald"
      : item.status === "WARN"
        ? "amber"
        : "crimson";

  const iconColor =
    item.status === "PASS"
      ? "text-emerald-400"
      : item.status === "WARN"
        ? "text-amber-400"
        : "text-rose-400";

  return (
    <div className="flex flex-col justify-between gap-3 rounded-lg border border-white/[0.07] bg-[#090a0e]/80 px-4 py-3.5 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3 min-w-0">
        <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", iconColor)} />
        <div className="min-w-0">
          <div className="text-[13.5px] font-semibold text-white">
            {item.label}
          </div>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#a1a1aa]">
            {item.summary}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
        <span className="num text-[12px] font-medium text-[#d4d4d8]">
          {item.metricValue}
        </span>
        <Badge variant={badgeVariant} className="min-w-[54px] justify-center">
          {item.status}
        </Badge>
      </div>
    </div>
  );
}

export function TradeGateClient({
  initialGate,
  initialParsedIntent,
  initialError,
  initialMode,
  whalePresets,
}: TradeGateClientProps) {
  const [mode, setMode] = useState<"ticker" | "take">(initialMode);
  const [assetInput, setAssetInput] = useState(
    initialGate?.input.assetQuery ?? "BTC"
  );
  const [direction, setDirection] = useState<"long" | "short">(
    initialGate?.input.direction ?? "long"
  );
  const [takeInput, setTakeInput] = useState(
    initialGate?.input.thesisTake ?? EXAMPLE_TAKES[0] ?? ""
  );
  const [walletInput, setWalletInput] = useState(
    initialGate?.input.walletAddress ?? ""
  );

  const [gate, setGate] = useState<TradeGatePayload | null>(initialGate);
  const [parsedIntent, setParsedIntent] = useState<ParsedTakeIntent | null>(
    initialParsedIntent
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  const [simNotional, setSimNotional] = useState<number>(100_000);
  const [mcpTab, setMcpTab] = useState<"claude" | "cursor" | "cli">("claude");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [aiContext, setAiContext] = useState<AiBriefContext | null>(null);

  const defaultWhaleAddress = whalePresets[0]?.address ?? "";

  async function runEvaluation(overrides?: {
    mode?: "ticker" | "take";
    asset?: string;
    direction?: "long" | "short";
    take?: string;
    walletAddress?: string;
  }) {
    const activeMode = overrides?.mode ?? mode;
    const nextAsset = (overrides?.asset ?? assetInput).trim().toUpperCase();
    const nextDirection = overrides?.direction ?? direction;
    const nextTake = (overrides?.take ?? takeInput).trim();
    const nextWallet = (overrides?.walletAddress ?? walletInput).trim();

    if (activeMode === "ticker" && !nextAsset) {
      setError("Enter a ticker symbol such as BTC, NVDA, SOL, or GOLD.");
      return;
    }
    if (activeMode === "take" && nextTake.length < 3) {
      setError("Enter a plain-English thesis take to parse and gate.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const payload: Record<string, unknown> =
        activeMode === "take"
          ? { take: nextTake }
          : { asset: nextAsset, direction: nextDirection };

      if (nextWallet) {
        payload.walletAddress = nextWallet;
      }

      const res = await fetch("/api/gate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        gate?: TradeGatePayload;
        parsedIntent?: ParsedTakeIntent | null;
        error?: string;
      };
      if (!res.ok || !json.gate) {
        throw new Error(json.error ?? `HTTP ${res.status}`);
      }

      setGate(json.gate);
      setParsedIntent(json.parsedIntent ?? null);
      if (json.gate.resolvedAsset?.symbol) {
        setAssetInput(json.gate.resolvedAsset.symbol);
      } else if (json.gate.input.assetQuery) {
        setAssetInput(json.gate.input.assetQuery.toUpperCase());
      }
      setDirection(json.gate.input.direction);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to run Pre-Trade Gate"
      );
    } finally {
      setLoading(false);
    }
  }

  function copyText(key: string, text: string) {
    void navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    });
  }

  const agentFirewallJson = useMemo(() => {
    if (!gate) return "";
    const effectiveNotional = Math.round(
      simNotional * gate.suggestedSizeMultiplier
    );
    return JSON.stringify(
      {
        tool: "crux-mcp/evaluate_trade_gate",
        timestamp: gate.generatedAt,
        request: {
          asset: gate.resolvedAsset?.symbol ?? gate.input.assetQuery,
          direction: gate.input.direction,
          proposedNotionalUsd: simNotional,
          walletChecked: Boolean(gate.input.walletAddress),
        },
        decision: {
          verdict: gate.verdict,
          allowed: gate.verdict !== "BLOCK",
          gateScore: gate.score,
          suggestedSizeMultiplier: gate.suggestedSizeMultiplier,
          approvedNotionalUsd: effectiveNotional,
          headline: gate.headline,
        },
        failedChecks: gate.checks
          .filter((c) => c.status === "FAIL")
          .map((c) => ({ id: c.id, metric: c.metricValue, reason: c.summary })),
        warningChecks: gate.checks
          .filter((c) => c.status === "WARN")
          .map((c) => ({ id: c.id, metric: c.metricValue, reason: c.summary })),
        opposingCrux: gate.opposingCrux,
        dynamicThesisStops: gate.dynamicThesisStops,
        uncrowdedAlternatives: gate.alternativeExpressions.slice(0, 3).map((a) => ({
          symbol: a.symbol,
          direction: a.direction,
          source: a.source,
          rationale: a.rationale,
        })),
      },
      null,
      2
    );
  }, [gate, simNotional]);

  const mcpConfigSnippet = useMemo(() => {
    if (mcpTab === "claude") {
      return JSON.stringify(
        {
          mcpServers: {
            crux: {
              command: "npx",
              args: ["tsx", "src/mcp/server.ts"],
              cwd: "/path/to/crux",
              env: {
                CENTAUR_API_KEY: "your_centaur_api_key",
                OPENROUTER_API_KEY: "optional_openrouter_key",
              },
            },
          },
        },
        null,
        2
      );
    }
    if (mcpTab === "cursor") {
      return JSON.stringify(
        {
          mcpServers: {
            "crux-firewall": {
              command: "npm",
              args: ["run", "mcp"],
              cwd: "/path/to/crux",
              env: {
                CENTAUR_API_KEY: "your_centaur_api_key",
              },
            },
          },
        },
        null,
        2
      );
    }
    return [
      "# Run Crux MCP server locally over stdio",
      "npm run mcp",
      "",
      "# Run live end-to-end MCP client verification against Centaur API v2",
      "npm run verify:mcp",
    ].join("\n");
  }, [mcpTab]);

  const tone = verdictTone(gate?.verdict ?? "CAUTION");
  const failedCount = gate
    ? gate.checks.filter((c) => c.status === "FAIL").length
    : 0;
  const approvedNotional = gate
    ? Math.round(simNotional * gate.suggestedSizeMultiplier)
    : 0;

  return (
    <div className="space-y-8">
      {/* Studio Workspace Header */}
      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-2">
            <h1 className="font-display text-[32px] font-semibold leading-[1.08] tracking-[-0.035em] text-[#f4f5f7] sm:text-[34px]">
              Pre-trade execution gate
            </h1>
            <p className="text-[14.5px] leading-relaxed text-[#a1a1aa]">
              Deterministic 6-point Centaur firewall for human traders and
              autonomous AI agents. Blocks crowded retail traps, caps size, and
              surfaces uncrowded specialist alternatives before capital moves.
            </p>
          </div>

          {/* Inline unboxed KPI strip */}
          {gate && (
            <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-white/[0.07] pt-4 sm:flex sm:flex-wrap sm:items-center sm:gap-7 lg:border-t-0 lg:pt-0">
              <div>
                <div className="text-[12px] text-[#a1a1aa]">Verdict</div>
                <div
                  className={cn(
                    "num mt-0.5 text-[24px] font-semibold tracking-tight",
                    tone.text
                  )}
                >
                  {gate.verdict}
                </div>
              </div>
              <div className="hidden h-8 w-px bg-white/[0.07] sm:block" />
              <div>
                <div className="text-[12px] text-[#a1a1aa]">Gate score</div>
                <div className="num mt-0.5 text-[24px] font-semibold tracking-tight text-white">
                  {gate.score}
                  <span className="text-[14px] font-normal text-[#a1a1aa]">
                    /100
                  </span>
                </div>
              </div>
              <div className="hidden h-8 w-px bg-white/[0.07] sm:block" />
              <div>
                <div className="text-[12px] text-[#a1a1aa]">Size cap</div>
                <div className="num mt-0.5 text-[24px] font-semibold tracking-tight text-[#f4f5f7]">
                  {gate.suggestedSizeMultiplier}x
                </div>
              </div>
              <div className="hidden h-8 w-px bg-white/[0.07] sm:block" />
              <div>
                <div className="text-[12px] text-[#a1a1aa]">Checks failed</div>
                <div
                  className={cn(
                    "num mt-0.5 text-[24px] font-semibold tracking-tight",
                    failedCount > 0 ? "text-rose-400" : "text-emerald-400"
                  )}
                >
                  {failedCount}/{gate.checks.length}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Unified Gate Input Deck */}
        <Card className="p-5">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <TabsList>
                <TabsTrigger
                  active={mode === "ticker"}
                  onClick={() => setMode("ticker")}
                >
                  Ticker &amp; direction
                </TabsTrigger>
                <TabsTrigger
                  active={mode === "take"}
                  onClick={() => setMode("take")}
                >
                  Plain-English take (AI)
                </TabsTrigger>
              </TabsList>

              <div className="flex flex-wrap items-center gap-2">
                {defaultWhaleAddress && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextWallet =
                        walletInput === defaultWhaleAddress
                          ? ""
                          : defaultWhaleAddress;
                      setWalletInput(nextWallet);
                      void runEvaluation({ walletAddress: nextWallet });
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[12px] font-medium transition-colors cursor-pointer",
                      walletInput === defaultWhaleAddress
                        ? "border-[#38bdf8]/40 bg-[#38bdf8]/[0.09] text-[#7dd3fc]"
                        : "border-white/[0.08] bg-white/[0.03] text-[#d4d4d8] hover:bg-white/[0.06] hover:text-white"
                    )}
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    <span>
                      {walletInput === defaultWhaleAddress
                        ? "Live Hyperliquid whale attached"
                        : "Attach live Hyperliquid whale book"}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {mode === "ticker" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runEvaluation({ mode: "ticker" });
                }}
                className="grid grid-cols-1 gap-3 md:grid-cols-12"
              >
                <div className="md:col-span-3">
                  <Input
                    value={assetInput}
                    onChange={(e) => setAssetInput(e.target.value)}
                    placeholder="Ticker (BTC, NVDA, SOL...)"
                    aria-label="Asset ticker"
                    className="num uppercase"
                  />
                </div>
                <div className="flex rounded-lg border border-white/[0.08] bg-[#090a0e] p-1 md:col-span-2">
                  <button
                    type="button"
                    onClick={() => setDirection("long")}
                    className={cn(
                      "flex-1 rounded-md py-1 text-[12.5px] font-semibold transition-colors cursor-pointer",
                      direction === "long"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "text-[#a1a1aa] hover:text-[#e4e4e7]"
                    )}
                  >
                    Long
                  </button>
                  <button
                    type="button"
                    onClick={() => setDirection("short")}
                    className={cn(
                      "flex-1 rounded-md py-1 text-[12.5px] font-semibold transition-colors cursor-pointer",
                      direction === "short"
                        ? "bg-rose-500/20 text-rose-300"
                        : "text-[#a1a1aa] hover:text-[#e4e4e7]"
                    )}
                  >
                    Short
                  </button>
                </div>
                <div className="md:col-span-4">
                  <Input
                    value={walletInput}
                    onChange={(e) => setWalletInput(e.target.value)}
                    placeholder="Optional 0x Hyperliquid wallet (Check #6 overlap)"
                    aria-label="Optional Hyperliquid wallet address"
                    className="num text-[12.5px]"
                  />
                </div>
                <div className="md:col-span-3">
                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Evaluating gate...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-4 w-4" />
                        <span>Run 6-check gate</span>
                      </>
                    )}
                  </Button>
                </div>
              </form>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runEvaluation({ mode: "take" });
                }}
                className="grid grid-cols-1 gap-3 md:grid-cols-12"
              >
                <div className="md:col-span-6">
                  <Input
                    value={takeInput}
                    onChange={(e) => setTakeInput(e.target.value)}
                    placeholder="Paste a market take, e.g. 'Hyperscaler AI capex keeps pushing GPU names higher'"
                    aria-label="Plain-English thesis take"
                  />
                </div>
                <div className="md:col-span-3">
                  <Input
                    value={walletInput}
                    onChange={(e) => setWalletInput(e.target.value)}
                    placeholder="Optional 0x Hyperliquid wallet"
                    aria-label="Optional Hyperliquid wallet address"
                    className="num text-[12.5px]"
                  />
                </div>
                <div className="md:col-span-3">
                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Parsing &amp; gating...</span>
                      </>
                    ) : (
                      <>
                        <Crosshair className="h-4 w-4" />
                        <span>Parse &amp; gate take</span>
                      </>
                    )}
                  </Button>
                </div>
              </form>
            )}

            {/* Quick-test strip */}
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="text-[12px] text-[#a1a1aa]">
                {mode === "ticker" ? "Quick checks:" : "Example takes:"}
              </span>
              {mode === "ticker"
                ? QUICK_TRADES.map((qt) => {
                    const isActive =
                      gate?.input.assetQuery.toUpperCase() === qt.asset &&
                      gate?.input.direction === qt.direction;
                    return (
                      <button
                        key={qt.label}
                        type="button"
                        onClick={() => {
                          setAssetInput(qt.asset);
                          setDirection(qt.direction);
                          void runEvaluation({
                            mode: "ticker",
                            asset: qt.asset,
                            direction: qt.direction,
                          });
                        }}
                        className={cn(
                          "rounded-md border px-2.5 py-1 text-[12px] font-medium transition-colors cursor-pointer",
                          isActive
                            ? "border-[#38bdf8]/40 bg-[#38bdf8]/[0.09] text-[#7dd3fc]"
                            : "border-white/[0.08] bg-white/[0.03] text-[#d4d4d8] hover:bg-white/[0.06] hover:text-white"
                        )}
                      >
                        {qt.label}
                      </button>
                    );
                  })
                : EXAMPLE_TAKES.map((example) => (
                    <button
                      key={example}
                      type="button"
                      onClick={() => {
                        setTakeInput(example);
                        void runEvaluation({ mode: "take", take: example });
                      }}
                      className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[12px] text-[#d4d4d8] transition-colors hover:bg-white/[0.06] hover:text-white cursor-pointer"
                    >
                      &ldquo;{example}&rdquo;
                    </button>
                  ))}
            </div>

            {parsedIntent && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#38bdf8]/25 bg-[#38bdf8]/[0.07] px-3.5 py-2.5 text-[12.5px] text-[#e4e4e7]">
                <div className="flex flex-wrap items-center gap-2">
                  <Crosshair className="h-3.5 w-3.5 text-[#38bdf8]" />
                  <span className="font-medium text-white">
                    Anti-Supertake parser resolved:
                  </span>
                  <Badge variant="cobalt" className="num">
                    {parsedIntent.asset} {parsedIntent.direction.toUpperCase()}
                  </Badge>
                  <span className="text-[#d4d4d8]">
                    {parsedIntent.coreClaim}
                  </span>
                </div>
                <span className="num text-[11.5px] text-[#a1a1aa]">
                  {parsedIntent.source === "openrouter"
                    ? "OpenRouter AI"
                    : "Deterministic parser"}
                </span>
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-[13px] text-rose-300">
                {error}
              </div>
            )}
          </div>
        </Card>
      </section>

      {/* Primary Focal Workspace: 6-Check Scorecard (7 cols) + Ambient Verdict Dossier (5 cols) */}
      {gate && (
        <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          {/* Left: 6-Check Deterministic Audit */}
          <Card className="flex flex-col justify-between p-5 lg:col-span-7">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-white">
                    Six-point execution audit
                  </h2>
                  <p className="mt-0.5 text-[13px] text-[#a1a1aa]">
                    {gate.resolvedAsset
                      ? `${gate.resolvedAsset.symbol} (${gate.resolvedAsset.name}) · ${gate.resolvedAsset.assetClass} · ${gate.input.direction.toUpperCase()}`
                      : `${gate.input.assetQuery} · ${gate.input.direction.toUpperCase()}`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={gate.input.direction === "long" ? "emerald" : "crimson"}
                  >
                    {gate.input.direction === "long" ? "Long" : "Short"}
                  </Badge>
                  {gate.input.walletAddress && (
                    <Badge variant="cobalt" className="num">
                      Book overlap active
                    </Badge>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                {gate.checks.map((item) => (
                  <CheckRow key={item.id} item={item} />
                ))}
              </div>
            </div>

            {/* Opposing Crux Counter-Thesis */}
            {gate.opposingCrux && (
              <div className="mt-5 rounded-lg border border-white/[0.08] bg-[#090a0e] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-[12px] font-medium text-rose-300">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      <span>
                        Opposing crux counter-thesis ({gate.opposingCrux.backerCount}{" "}
                        backers)
                      </span>
                    </div>
                    <p className="text-[14px] font-semibold text-white">
                      {gate.opposingCrux.title}
                    </p>
                    {gate.opposingCrux.crux && (
                      <p className="text-[12.5px] leading-relaxed text-[#a1a1aa]">
                        Crux question: {gate.opposingCrux.crux}
                      </p>
                    )}
                  </div>
                  <Link
                    href={`/debates/${gate.opposingCrux.thesisId}`}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" })
                    )}
                  >
                    <span>Open Debate Courtroom</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </Card>

          {/* Right: Ambient Verdict & Execution Sizing Dossier */}
          <Card
            className={cn(
              "flex flex-col justify-between overflow-hidden p-5 lg:col-span-5",
              tone.wash
            )}
          >
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="num text-[24px] font-bold tracking-tight text-white">
                      {gate.resolvedAsset?.symbol ??
                        gate.input.assetQuery.toUpperCase()}
                    </span>
                    <Badge
                      variant={
                        gate.input.direction === "long" ? "emerald" : "crimson"
                      }
                    >
                      {gate.input.direction === "long" ? "Long" : "Short"}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-[13px] text-[#a1a1aa]">
                    {tone.label}
                  </p>
                </div>

                <div
                  className={cn(
                    "num rounded-lg border px-3 py-1.5 text-[15px] font-bold tracking-wide",
                    tone.border,
                    tone.bg,
                    tone.text
                  )}
                >
                  {gate.verdict}
                </div>
              </div>

              <p className="text-[14px] leading-relaxed text-[#e4e4e7]">
                {gate.headline}
              </p>

              {/* Score bar + Size Multiplier Stepper */}
              <div className="space-y-4 rounded-lg border border-white/[0.08] bg-[#090a0e]/90 p-4">
                <div>
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-[#a1a1aa]">
                      Composite evidence gate score
                    </span>
                    <span className="num font-semibold text-white">
                      {gate.score} / 100
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.07]">
                    <div
                      className={cn("h-full rounded-full transition-[width] duration-300", tone.bar)}
                      style={{ width: `${Math.max(4, gate.score)}%` }}
                    />
                  </div>
                </div>

                <div className="border-t border-white/[0.06] pt-3.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-[#a1a1aa]">
                      Suggested position size multiplier
                    </span>
                    <span className={cn("num text-[14px] font-bold", tone.text)}>
                      {gate.suggestedSizeMultiplier}x
                    </span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-6 gap-1.5">
                    {SIZE_STEPS.map((step) => {
                      const active = step === gate.suggestedSizeMultiplier;
                      return (
                        <div
                          key={step}
                          className={cn(
                            "num rounded-md border py-1.5 text-center text-[11.5px] font-medium",
                            active
                              ? cn(tone.border, tone.bg, tone.text, "font-semibold")
                              : "border-white/[0.07] bg-[#0c0d11] text-[#a1a1aa]"
                          )}
                        >
                          {step}x
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Dynamic Thesis Stop-Loss Playbook */}
              <div className="rounded-md border border-white/[0.07] border-l-2 border-l-[#fbbf24]/70 bg-[#090a0e] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-semibold text-amber-300">
                    Dynamic thesis stop-loss playbook
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        "stops",
                        gate.dynamicThesisStops
                          .map((s, idx) => `${idx + 1}. ${s}`)
                          .join("\n")
                      )
                    }
                    className="inline-flex items-center gap-1 text-[11.5px] text-amber-200/80 hover:text-amber-200 cursor-pointer"
                  >
                    {copiedKey === "stops" ? (
                      <>
                        <Check className="h-3 w-3" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy stops</span>
                      </>
                    )}
                  </button>
                </div>
                <ul className="mt-2.5 space-y-2 text-[12.5px] leading-relaxed text-[#e4e4e7]">
                  {gate.dynamicThesisStops.map((stop, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="num text-amber-400">{idx + 1}.</span>
                      <span>{stop}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Action footer */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-white/[0.07] pt-4">
              <Button
                variant="default"
                className="flex-1"
                onClick={() =>
                  setAiContext({
                    mode: "gate",
                    asset:
                      gate.resolvedAsset?.symbol ?? gate.input.assetQuery,
                    direction: gate.input.direction,
                    walletAddress: gate.input.walletAddress,
                    thesisTake: gate.input.thesisTake,
                    title: `${gate.resolvedAsset?.symbol ?? gate.input.assetQuery} ${gate.input.direction.toUpperCase()} (${gate.verdict})`,
                  })
                }
              >
                <Crosshair className="h-4 w-4" />
                <span>Red-team with AI</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => copyText("gate-json", agentFirewallJson)}
              >
                {copiedKey === "gate-json" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Copied JSON</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy JSON</span>
                  </>
                )}
              </Button>
            </div>
          </Card>
        </section>
      )}

      {/* Anti-Supertake Specialist Alternatives */}
      {gate && gate.alternativeExpressions.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-white">
                Uncrowded specialist alternatives
              </h2>
              <p className="mt-0.5 text-[13.5px] text-[#a1a1aa]">
                Anti-Supertake reroutes pulled live from Centaur Specialist Ideas
                and Early Opportunities when your primary trade is crowded.
              </p>
            </div>
            <Badge variant="cobalt" className="num">
              {gate.alternativeExpressions.length} live specialist setups
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {gate.alternativeExpressions.slice(0, 4).map((alt: AlternativeExpression) => (
              <Card
                key={`${alt.assetId}-${alt.direction}`}
                className="flex flex-col justify-between p-4 transition-colors hover:border-white/[0.11]"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="num text-[16px] font-bold text-white">
                        {alt.symbol}
                      </span>
                      <Badge
                        variant={alt.direction === "long" ? "emerald" : "crimson"}
                      >
                        {alt.direction === "long" ? "Long" : "Short"}
                      </Badge>
                    </div>
                    <Badge
                      variant={
                        alt.source === "specialist_ideas" ? "cobalt" : "secondary"
                      }
                    >
                      {alt.source === "specialist_ideas"
                        ? "Specialist idea"
                        : "Early setup"}
                    </Badge>
                  </div>

                  <p className="text-[12.5px] text-[#a1a1aa]">
                    {alt.name} · {alt.assetClass}
                  </p>
                  <p className="text-[13px] leading-relaxed text-[#e4e4e7]">
                    {alt.rationale}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3">
                  <span className="num text-[12px] text-[#a1a1aa]">
                    Open return:{" "}
                    <span
                      className={cn(
                        "font-semibold",
                        alt.openReturnPct === null
                          ? "text-[#a1a1aa]"
                          : alt.openReturnPct >= 0
                            ? "text-emerald-400"
                            : "text-rose-400"
                      )}
                    >
                      {alt.openReturnPct === null
                        ? "Unavailable"
                        : `${alt.openReturnPct >= 0 ? "+" : ""}${alt.openReturnPct.toFixed(1)}%`}
                    </span>
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      setMode("ticker");
                      setAssetInput(alt.symbol);
                      setDirection(alt.direction);
                      void runEvaluation({
                        mode: "ticker",
                        asset: alt.symbol,
                        direction: alt.direction,
                      });
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#38bdf8] hover:text-[#7dd3fc] cursor-pointer"
                  >
                    <span>Gate this setup</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Autonomous Agent Firewall Simulator + Drop-in MCP Server (crux-mcp) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Live Agent Firewall Simulator */}
        <Card className="flex flex-col justify-between p-5 lg:col-span-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Bot className="h-4 w-4 text-[#38bdf8]" />
                <div>
                  <h2 className="text-[16px] font-semibold text-white">
                    Autonomous agent firewall simulator
                  </h2>
                  <p className="text-[12.5px] text-[#a1a1aa]">
                    Exact JSON contract returned by{" "}
                    <code className="num text-[#d4d4d8]">
                      crux-mcp/evaluate_trade_gate
                    </code>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#090a0e] p-1">
                {[25_000, 100_000, 250_000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setSimNotional(amt)}
                    className={cn(
                      "num rounded px-2 py-1 text-[11.5px] font-medium transition-colors cursor-pointer",
                      simNotional === amt
                        ? "bg-[#38bdf8]/20 text-[#7dd3fc]"
                        : "text-[#a1a1aa] hover:text-[#e4e4e7]"
                    )}
                  >
                    ${amt / 1000}k
                  </button>
                ))}
              </div>
            </div>

            {/* Simulated Execution Trace */}
            {gate && (
              <div className="space-y-2 rounded-lg border border-white/[0.07] bg-[#08090c] p-3.5 num text-[12px]">
                <div className="flex items-center justify-between text-[#a1a1aa]">
                  <span>
                    <span className="text-[#38bdf8]">[AGENT]</span> Proposed order:
                  </span>
                  <span className="text-white">
                    {gate.input.direction.toUpperCase()}{" "}
                    {gate.resolvedAsset?.symbol ?? gate.input.assetQuery} · $
                    {simNotional.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#a1a1aa]">
                  <span>
                    <span className="text-[#38bdf8]">[CRUX-MCP]</span> Firewall
                    decision:
                  </span>
                  <span className={cn("font-semibold", tone.text)}>
                    {gate.verdict} ({gate.suggestedSizeMultiplier}x multiplier)
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-white/[0.06] pt-2 text-[#d4d4d8]">
                  <span>
                    <span className="text-emerald-400">[EXECUTION]</span> Final
                    notional routed:
                  </span>
                  <span className="font-semibold text-white">
                    ${approvedNotional.toLocaleString()}
                    {gate.verdict === "BLOCK"
                      ? " (aborted)"
                      : gate.verdict === "CAUTION"
                        ? " (size capped)"
                        : " (approved)"}
                  </span>
                </div>
              </div>
            )}

            {/* Raw JSON Payload */}
            <div className="relative">
              <button
                type="button"
                onClick={() => copyText("sim-json", agentFirewallJson)}
                className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md border border-white/[0.1] bg-[#0c0d11] px-2.5 py-1 text-[11.5px] text-[#d4d4d8] hover:text-white cursor-pointer"
              >
                {copiedKey === "sim-json" ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
              <pre className="num max-h-[300px] overflow-auto rounded-lg border border-white/[0.07] bg-[#08090c] p-4 text-[11.5px] leading-relaxed text-[#d4d4d8]">
                {agentFirewallJson || "// Run a gate check to inspect live JSON"}
              </pre>
            </div>
          </div>
        </Card>

        {/* Right: Drop-in MCP Server Setup */}
        <Card className="flex flex-col justify-between p-5 lg:col-span-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Terminal className="h-4 w-4 text-emerald-400" />
                <div>
                  <h2 className="text-[16px] font-semibold text-white">
                    Drop-in MCP server (crux-mcp)
                  </h2>
                  <p className="text-[12.5px] text-[#a1a1aa]">
                    Connect Claude Desktop, Cursor, or any autonomous trading
                    agent over stdio.
                  </p>
                </div>
              </div>

              <TabsList>
                <TabsTrigger
                  active={mcpTab === "claude"}
                  onClick={() => setMcpTab("claude")}
                >
                  Claude Desktop
                </TabsTrigger>
                <TabsTrigger
                  active={mcpTab === "cursor"}
                  onClick={() => setMcpTab("cursor")}
                >
                  Cursor
                </TabsTrigger>
                <TabsTrigger
                  active={mcpTab === "cli"}
                  onClick={() => setMcpTab("cli")}
                >
                  CLI
                </TabsTrigger>
              </TabsList>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => copyText("mcp-cfg", mcpConfigSnippet)}
                className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md border border-white/[0.1] bg-[#0c0d11] px-2.5 py-1 text-[11.5px] text-[#d4d4d8] hover:text-white cursor-pointer"
              >
                {copiedKey === "mcp-cfg" ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy config</span>
                  </>
                )}
              </button>
              <pre className="num overflow-x-auto rounded-lg border border-white/[0.07] bg-[#08090c] p-4 text-[11.5px] leading-relaxed text-[#d4d4d8]">
                {mcpConfigSnippet}
              </pre>
            </div>

            {/* 4 Exposed MCP Tools */}
            <div className="space-y-2">
              <div className="text-[12.5px] font-medium text-[#d4d4d8]">
                Exposed MCP tools ({MCP_TOOLS.length})
              </div>
              <div className="space-y-1.5">
                {MCP_TOOLS.map((tool) => (
                  <div
                    key={tool.name}
                    className="rounded-lg border border-white/[0.07] bg-[#090a0e]/80 px-3.5 py-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <code className="num text-[12.5px] font-semibold text-[#7dd3fc]">
                        {tool.name}
                      </code>
                      <span className="num text-[11px] text-[#a1a1aa]">
                        ({tool.params})
                      </span>
                    </div>
                    <p className="mt-0.5 text-[12px] text-[#a1a1aa]">
                      {tool.summary}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </section>

      <AiAnalystDrawer
        open={Boolean(aiContext)}
        onClose={() => setAiContext(null)}
        context={aiContext}
      />
    </div>
  );
}
