"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  CircleDashed,
  Copy,
  Crosshair,
  Loader2,
  ShieldCheck,
  Wallet,
  XCircle,
} from "lucide-react";
import type { ParsedTakeIntent } from "@/lib/crux/ai";
import type {
  GateCheckItem,
  GateVerdict,
  TradeGatePayload,
} from "@/lib/crux/gate";
import type { PresetPortfolio } from "@/lib/external/hyperliquid";
import { cn } from "@/lib/utils";
import { AiAnalystDrawer, type AiBriefContext } from "./AiAnalystDrawer";
import { ScoreGauge } from "./ScoreGauge";
import { SideTag } from "./TerminalPrimitives";
import { Badge, VerdictChip } from "./ui/badge";
import { Button, buttonVariants } from "./ui/button";
import { Input } from "./ui/input";
import { PageHeader, Segmented } from "./ui/page";

interface TradeGateClientProps {
  initialGate: TradeGatePayload | null;
  initialParsedIntent: ParsedTakeIntent | null;
  initialError: string | null;
  initialMode: "ticker" | "take";
  whalePresets: PresetPortfolio[];
}

const QUICK_TRADES: Array<{ asset: string; direction: "long" | "short" }> = [
  { asset: "BTC", direction: "long" },
  { asset: "NVDA", direction: "long" },
  { asset: "ETH", direction: "long" },
  { asset: "SOL", direction: "long" },
  { asset: "SP500", direction: "long" },
  { asset: "NVDA", direction: "short" },
];

const EXAMPLE_TAKES = [
  "Hyperscaler AI capex keeps pushing GPU names higher",
  "Bitcoin leverage washout is finished so BTC rebounds next",
  "Crowd is over-positioned in NVDA and margins compress",
];

const SIZE_STEPS = [0, 0.25, 0.5, 0.75, 1.0, 1.25];
const NOTIONALS = [25_000, 100_000, 250_000];

function verdictTone(verdict: GateVerdict) {
  if (verdict === "BLOCK") {
    return {
      text: "text-[#fb7185]",
      fill: "bg-[#fb7185]",
      rule: "bg-[#fb7185]",
      soft: "bg-[#fb7185]/[0.06]",
      label: "Do not place this trade",
    };
  }
  if (verdict === "CAUTION") {
    return {
      text: "text-[#fbbf24]",
      fill: "bg-[#fbbf24]",
      rule: "bg-[#fbbf24]",
      soft: "bg-[#fbbf24]/[0.05]",
      label: "Cut size and set the stops below",
    };
  }
  return {
    text: "text-[#34d399]",
    fill: "bg-[#34d399]",
    rule: "bg-[#34d399]",
    soft: "bg-[#34d399]/[0.05]",
    label: "Evidence supports this trade",
  };
}

function CheckRow({ item, index }: { item: GateCheckItem; index: number }) {
  const Icon =
    item.status === "PASS" ? CheckCircle2 : item.status === "WARN" ? AlertTriangle : XCircle;
  const iconColor =
    item.status === "PASS"
      ? "text-[#34d399]"
      : item.status === "WARN"
        ? "text-[#fbbf24]"
        : "text-[#fb7185]";

  return (
    <li
      className="crux-rise grid grid-cols-[20px_minmax(0,1fr)_auto] items-start gap-3 px-4 py-3.5"
      style={{ animationDelay: `${Math.min(index, 6) * 45}ms` }}
    >
      <Icon className={cn("mt-0.5 h-4 w-4", iconColor)} />
      <div className="min-w-0">
        <div className="text-[13.5px] font-medium text-[#e6eaf5]">{item.label}</div>
        <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#97a2bc]">{item.summary}</p>
      </div>
      <div className="flex flex-col items-end gap-1.5">
        <VerdictChip verdict={item.status} />
        <span className="num max-w-[160px] truncate text-right text-[11.5px] text-[#7a86a3]">
          {item.metricValue}
        </span>
      </div>
    </li>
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
  const [assetInput, setAssetInput] = useState(initialGate?.input.assetQuery ?? "BTC");
  const [direction, setDirection] = useState<"long" | "short">(
    initialGate?.input.direction ?? "long"
  );
  const [takeInput, setTakeInput] = useState(
    initialGate?.input.thesisTake ?? EXAMPLE_TAKES[0] ?? ""
  );
  const [walletInput, setWalletInput] = useState(initialGate?.input.walletAddress ?? "");
  const [gate, setGate] = useState<TradeGatePayload | null>(initialGate);
  const [parsedIntent, setParsedIntent] = useState<ParsedTakeIntent | null>(
    initialParsedIntent
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [notional, setNotional] = useState<number>(100_000);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [aiContext, setAiContext] = useState<AiBriefContext | null>(null);
  const [runId, setRunId] = useState(0);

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
      setError("Enter a ticker such as BTC, NVDA, SOL or GOLD.");
      return;
    }
    if (activeMode === "take" && nextTake.length < 3) {
      setError("Write the trade idea in a sentence, then run the gate.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const payload: Record<string, unknown> =
        activeMode === "take"
          ? { take: nextTake }
          : { asset: nextAsset, direction: nextDirection };
      if (nextWallet) payload.walletAddress = nextWallet;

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
      if (!res.ok || !json.gate) throw new Error(json.error ?? `HTTP ${res.status}`);

      setGate(json.gate);
      setRunId((n) => n + 1);
      setParsedIntent(json.parsedIntent ?? null);
      if (json.gate.resolvedAsset?.symbol) setAssetInput(json.gate.resolvedAsset.symbol);
      else if (json.gate.input.assetQuery) setAssetInput(json.gate.input.assetQuery.toUpperCase());
      setDirection(json.gate.input.direction);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The gate could not run");
    } finally {
      setLoading(false);
    }
  }

  function copyText(key: string, text: string) {
    void navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    });
  }

  const agentJson = useMemo(() => {
    if (!gate) return "";
    return JSON.stringify(
      {
        tool: "crux-mcp/evaluate_trade_gate",
        timestamp: gate.generatedAt,
        request: {
          asset: gate.resolvedAsset?.symbol ?? gate.input.assetQuery,
          direction: gate.input.direction,
          proposedNotionalUsd: notional,
          walletChecked: Boolean(gate.input.walletAddress),
        },
        decision: {
          verdict: gate.verdict,
          allowed: gate.verdict !== "BLOCK",
          gateScore: gate.score,
          suggestedSizeMultiplier: gate.suggestedSizeMultiplier,
          approvedNotionalUsd: Math.round(notional * gate.suggestedSizeMultiplier),
          headline: gate.headline,
        },
        checks: gate.checks.map((c) => ({ id: c.id, status: c.status, metric: c.metricValue })),
        dynamicThesisStops: gate.dynamicThesisStops,
        uncrowdedAlternatives: gate.alternativeExpressions.slice(0, 3).map((a) => ({
          symbol: a.symbol,
          direction: a.direction,
          source: a.source,
        })),
      },
      null,
      2
    );
  }, [gate, notional]);

  const tone = verdictTone(gate?.verdict ?? "CAUTION");
  const passed = gate ? gate.checks.filter((c) => c.status === "PASS").length : 0;
  const bookChecked = gate?.checks.some((c) => c.id === "book_independence") ?? false;
  const approved = gate ? Math.round(notional * gate.suggestedSizeMultiplier) : 0;
  const symbol = gate ? gate.resolvedAsset?.symbol ?? gate.input.assetQuery.toUpperCase() : "";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pre-Trade Gate"
        description="Six evidence checks before you size a trade."
        actions={
          <>
            <Link href="/agents" className={buttonVariants({ variant: "outline", size: "sm" })}>
              <Bot className="h-3.5 w-3.5" />
              Use from an agent
            </Link>
            {gate && (
              <Button variant="outline" size="sm" onClick={() => copyText("json", agentJson)}>
                {copiedKey === "json" ? (
                  <Check className="h-3.5 w-3.5 text-[#34d399]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedKey === "json" ? "Copied" : "Copy JSON"}
              </Button>
            )}
          </>
        }
      />

      {/* Input */}
      <section className="rounded-[10px] border border-white/[0.07] bg-[#0d1220] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmented<"ticker" | "take">
            value={mode}
            onChange={setMode}
            options={[
              { value: "ticker", label: "Ticker" },
              { value: "take", label: "Plain-English idea" },
            ]}
          />
          {defaultWhaleAddress && (
            <button
              type="button"
              onClick={() => {
                const next = walletInput === defaultWhaleAddress ? "" : defaultWhaleAddress;
                setWalletInput(next);
                void runEvaluation({ walletAddress: next });
              }}
              className={cn(
                "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 text-[12.5px] font-medium transition-colors",
                walletInput === defaultWhaleAddress
                  ? "bg-[#6e8eff]/10 text-[#8fa8ff]"
                  : "text-[#97a2bc] hover:bg-white/[0.04] hover:text-[#e6eaf5]"
              )}
            >
              <Wallet className="h-3.5 w-3.5" />
              {walletInput === defaultWhaleAddress ? "Sample wallet attached" : "Attach a sample wallet"}
            </button>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runEvaluation({ mode });
          }}
          className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
        >
          {mode === "ticker" ? (
            <div className="flex gap-2">
              <Input
                value={assetInput}
                onChange={(e) => setAssetInput(e.target.value)}
                placeholder="BTC, NVDA, SOL…"
                aria-label="Asset ticker"
                className="num h-9 min-w-0 flex-1 uppercase"
              />
              <Segmented<"long" | "short">
                value={direction}
                onChange={setDirection}
                size="md"
                options={[
                  { value: "long", label: "Long" },
                  { value: "short", label: "Short" },
                ]}
              />
            </div>
          ) : (
            <Input
              value={takeInput}
              onChange={(e) => setTakeInput(e.target.value)}
              placeholder="e.g. Hyperscaler AI capex keeps pushing GPU names higher"
              aria-label="Trade idea in plain English"
              className="h-9"
            />
          )}
          <Input
            value={walletInput}
            onChange={(e) => setWalletInput(e.target.value)}
            placeholder="Wallet 0x… (optional, adds check 6)"
            aria-label="Optional Hyperliquid wallet address"
            className="num h-9 text-[12.5px]"
          />
          <Button type="submit" disabled={loading} className="h-9 px-5">
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
            {loading ? "Checking" : "Run gate"}
          </Button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[12px] text-[#7a86a3]">Try</span>
          {mode === "ticker"
            ? QUICK_TRADES.map((qt) => {
                const isActive =
                  gate?.input.assetQuery.toUpperCase() === qt.asset &&
                  gate?.input.direction === qt.direction;
                return (
                  <button
                    key={`${qt.asset}-${qt.direction}`}
                    type="button"
                    onClick={() => {
                      setAssetInput(qt.asset);
                      setDirection(qt.direction);
                      void runEvaluation({ mode: "ticker", asset: qt.asset, direction: qt.direction });
                    }}
                    className={cn(
                      "num h-6 cursor-pointer rounded-md px-2 text-[11.5px] transition-colors",
                      isActive
                        ? "bg-white/[0.08] text-[#e6eaf5]"
                        : "text-[#97a2bc] hover:bg-white/[0.04] hover:text-[#e6eaf5]"
                    )}
                  >
                    {qt.asset} {qt.direction}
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
                  className="h-6 cursor-pointer truncate rounded-md px-2 text-[12px] text-[#97a2bc] transition-colors hover:bg-white/[0.04] hover:text-[#e6eaf5]"
                >
                  “{example}”
                </button>
              ))}
        </div>

        {parsedIntent && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3 text-[12.5px]">
            <Crosshair className="h-3.5 w-3.5 text-[#6e8eff]" />
            <span className="text-[#7a86a3]">Read as</span>
            <span className="num font-medium text-[#e6eaf5]">
              {parsedIntent.asset} {parsedIntent.direction}
            </span>
            <span className="truncate text-[#97a2bc]">— {parsedIntent.coreClaim}</span>
            <span className="ml-auto text-[11.5px] text-[#7a86a3]">
              {parsedIntent.source === "openrouter" ? "AI parser" : "Rule-based parser"}
            </span>
          </div>
        )}

        {error && (
          <div className="mt-3 rounded-md border border-[#fb7185]/25 bg-[#fb7185]/[0.06] px-3 py-2 text-[12.5px] text-[#fda4af]">
            {error}
          </div>
        )}
      </section>

      {!gate && !error && (
        <div className="rounded-[10px] border border-dashed border-white/[0.1] px-5 py-16 text-center text-[13px] text-[#7a86a3]">
          Enter a ticker or a trade idea to see the verdict.
        </div>
      )}

      {gate && (
        <div className={cn("space-y-5 transition-opacity", loading && "opacity-60")}>
          {/* Verdict: the demo moment */}
          <section
            key={runId}
            className="crux-rise relative overflow-hidden rounded-[10px] border border-white/[0.07] bg-[#0d1220]"
          >
            <span className={cn("absolute inset-x-0 top-0 h-[2px]", tone.rule)} />
            <div className="grid grid-cols-1 divide-y divide-white/[0.06] lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] lg:divide-x lg:divide-y-0">
              <div className={cn("p-5", tone.soft)}>
                <div className="flex items-center gap-2 text-[12.5px] text-[#97a2bc]">
                  <span className="num font-medium text-[#e6eaf5]">{symbol}</span>
                  <SideTag side={gate.input.direction} />
                  {gate.resolvedAsset && (
                    <span className="truncate">· {gate.resolvedAsset.name}</span>
                  )}
                </div>
                <div className="mt-3 flex items-end justify-between gap-4">
                  <div>
                    <div className={cn("num text-[44px] font-semibold leading-none tracking-[-0.03em]", tone.text)}>
                      {gate.verdict}
                    </div>
                    <div className="mt-2.5 text-[13.5px] font-medium text-[#e6eaf5]">{tone.label}</div>
                  </div>
                  <ScoreGauge
                    value={gate.score}
                    color={gate.verdict === "PASS" ? "#10b981" : gate.verdict === "CAUTION" ? "#f59e0b" : "#f43f5e"}
                    label="evidence score"
                  />
                </div>
              </div>

              <div className="space-y-4 p-5">
                <div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-[12px] text-[#7a86a3]">Size cap</span>
                    <span className={cn("num text-[15px] font-medium", tone.text)}>
                      {gate.suggestedSizeMultiplier}×
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-6 gap-1">
                    {SIZE_STEPS.map((step) => {
                      const on = step === gate.suggestedSizeMultiplier;
                      return (
                        <div
                          key={step}
                          className={cn(
                            "num rounded-[5px] py-1 text-center text-[10.5px]",
                            on ? cn(tone.fill, "font-semibold text-[#070a12]") : "bg-white/[0.04] text-[#7a86a3]"
                          )}
                        >
                          {step}×
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="flex items-baseline justify-between text-[12px]">
                  <span className="text-[#7a86a3]">Checks passed</span>
                  <span className="num text-[#e6eaf5]">
                    {passed} of {gate.checks.length}
                    {!bookChecked && <span className="text-[#7a86a3]"> · book not checked</span>}
                  </span>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-4 p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] text-[#7a86a3]">If an agent sent this order</span>
                    <Segmented<string>
                      value={String(notional)}
                      onChange={(v) => setNotional(Number(v))}
                      options={NOTIONALS.map((n) => ({ value: String(n), label: `$${n / 1000}k` }))}
                    />
                  </div>
                  <div className="mt-3 space-y-1.5 text-[12.5px]">
                    <div className="flex justify-between">
                      <span className="text-[#97a2bc]">Requested</span>
                      <span className="num text-[#e6eaf5]">${notional.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between border-t border-white/[0.06] pt-1.5">
                      <span className="text-[#97a2bc]">CRUX lets through</span>
                      <span className={cn("num font-medium", tone.text)}>
                        ${approved.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setAiContext({
                      mode: "gate",
                      asset: gate.resolvedAsset?.symbol ?? gate.input.assetQuery,
                      direction: gate.input.direction,
                      walletAddress: gate.input.walletAddress,
                      thesisTake: gate.input.thesisTake,
                      title: `${symbol} ${gate.input.direction.toUpperCase()} (${gate.verdict})`,
                    })
                  }
                >
                  <Crosshair className="h-3.5 w-3.5" />
                  Red-team this verdict with AI
                </Button>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
            {/* Checks */}
            <section className="overflow-hidden rounded-[10px] border border-white/[0.07] bg-[#0d1220]">
              <header className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
                <h2 className="text-[13.5px] font-medium text-[#e6eaf5]">The six checks</h2>
                <span className="num text-[12px] text-[#7a86a3]">
                  {gate.checks.filter((c) => c.status === "FAIL").length} failed ·{" "}
                  {gate.checks.filter((c) => c.status === "WARN").length} warn
                </span>
              </header>
              <ul key={runId} className="divide-y divide-white/[0.05]">
                {gate.checks.map((item, i) => (
                  <CheckRow key={item.id} item={item} index={i} />
                ))}
                {!bookChecked && (
                  <li className="grid grid-cols-[20px_minmax(0,1fr)_auto] items-start gap-3 px-4 py-3.5">
                    <CircleDashed className="mt-0.5 h-4 w-4 text-[#56617c]" />
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-medium text-[#97a2bc]">Book independence</div>
                      <p className="mt-0.5 text-[12.5px] text-[#7a86a3]">
                        Not run. Add a Hyperliquid wallet to test whether this trade stacks on bets you already hold.
                      </p>
                    </div>
                    <Badge variant="outline" dot={false}>Skipped</Badge>
                  </li>
                )}
              </ul>
            </section>

            <div className="space-y-5">
              {/* Stops */}
              <section className="overflow-hidden rounded-[10px] border border-white/[0.07] bg-[#0d1220]">
                <header className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
                  <div>
                    <h2 className="text-[13.5px] font-medium text-[#e6eaf5]">Exit if any of these happen</h2>
                    <p className="mt-0.5 text-[12px] text-[#7a86a3]">Stops taken from the backers’ own wrong-if levels</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        "stops",
                        gate.dynamicThesisStops.map((s, i) => `${i + 1}. ${s}`).join("\n")
                      )
                    }
                    aria-label="Copy stops"
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#7a86a3] transition-colors hover:bg-white/[0.05] hover:text-[#e6eaf5]"
                  >
                    {copiedKey === "stops" ? (
                      <Check className="h-3.5 w-3.5 text-[#34d399]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </header>
                {gate.dynamicThesisStops.length === 0 ? (
                  <p className="px-4 py-5 text-[12.5px] text-[#7a86a3]">
                    No falsifiable stop levels published for this asset yet.
                  </p>
                ) : (
                  <ol className="space-y-2.5 px-4 py-3.5">
                    {gate.dynamicThesisStops.map((stop, idx) => (
                      <li key={idx} className="grid grid-cols-[18px_minmax(0,1fr)] gap-2 text-[12.5px] leading-relaxed text-[#bcc4d8]">
                        <span className="num text-[#7a86a3]">{idx + 1}</span>
                        <span>{stop}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </section>

              {/* Opposing view */}
              {gate.opposingCrux && (
                <section className="rounded-[10px] border border-white/[0.07] bg-[#0d1220] p-4">
                  <div className="text-[12px] text-[#7a86a3]">
                    Strongest opposing thesis · {gate.opposingCrux.backerCount} backers
                  </div>
                  <p className="mt-1 text-[13.5px] font-medium leading-snug text-[#e6eaf5]">
                    {gate.opposingCrux.title}
                  </p>
                  {gate.opposingCrux.crux && (
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#97a2bc]">
                      {gate.opposingCrux.crux}
                    </p>
                  )}
                  <Link
                    href={`/debates/${gate.opposingCrux.thesisId}`}
                    className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-medium text-[#6e8eff] hover:text-[#8fa8ff]"
                  >
                    See both sides
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </section>
              )}
            </div>
          </div>

          {/* Alternatives */}
          {gate.alternativeExpressions.length > 0 && (
            <section className="overflow-hidden rounded-[10px] border border-white/[0.07] bg-[#0d1220]">
              <header className="border-b border-white/[0.06] px-4 py-3">
                <h2 className="text-[13.5px] font-medium text-[#e6eaf5]">Less crowded ideas from verified specialists</h2>
                <p className="mt-0.5 text-[12px] text-[#7a86a3]">
                  From Centaur specialist ideas and early opportunities
                </p>
              </header>
              <ul className="divide-y divide-white/[0.05]">
                {gate.alternativeExpressions.slice(0, 4).map((alt) => (
                  <li
                    key={`${alt.assetId}-${alt.direction}`}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3 md:grid-cols-[140px_minmax(0,1fr)_96px_auto]"
                  >
                    <div className="flex items-center gap-2">
                      <span className="num text-[13px] font-semibold text-[#e6eaf5]">{alt.symbol}</span>
                      <SideTag side={alt.direction} />
                    </div>
                    <p className="order-last col-span-2 text-[12.5px] text-[#97a2bc] md:order-none md:col-span-1">
                      {alt.rationale}
                    </p>
                    <span
                      className={cn(
                        "num hidden text-right text-[12.5px] md:block",
                        alt.openReturnPct == null
                          ? "text-[#7a86a3]"
                          : alt.openReturnPct >= 0
                            ? "text-[#34d399]"
                            : "text-[#fb7185]"
                      )}
                      title="Open return of the backing traders"
                    >
                      {alt.openReturnPct == null
                        ? "—"
                        : `${alt.openReturnPct >= 0 ? "+" : ""}${alt.openReturnPct.toFixed(1)}%`}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setMode("ticker");
                        setAssetInput(alt.symbol);
                        setDirection(alt.direction);
                        void runEvaluation({ mode: "ticker", asset: alt.symbol, direction: alt.direction });
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                    >
                      Gate it
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      <AiAnalystDrawer
        open={Boolean(aiContext)}
        onClose={() => setAiContext(null)}
        context={aiContext}
      />
    </div>
  );
}
