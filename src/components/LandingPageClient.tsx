"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  MessageSquare,
  Search,
  ShieldAlert,
  Terminal,
} from "lucide-react";
import type { ConvictionRadarPayload, ScoredThesis } from "@/lib/crux/conviction";
import type { CruxDebatePayload } from "@/lib/crux/debate";
import type { TradeGatePayload } from "@/lib/crux/gate";
import type { BookXrayPayload } from "@/lib/crux/xray";
import { cn } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { Button, buttonVariants } from "./ui/button";
import { Input } from "./ui/input";

interface LandingPageClientProps {
  radar: ConvictionRadarPayload | null;
  featuredDebate: CruxDebatePayload | null;
  whaleXray: BookXrayPayload | null;
  btcGate: TradeGatePayload | null;
}

function formatSigned(n: number): string {
  return `${n >= 0 ? "+" : "−"}${Math.abs(n).toFixed(1)}`;
}

function formatUsdCompact(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  const abs = Math.abs(value);
  const sign = value < 0 ? "−" : "";
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`;
  return `${sign}$${abs.toFixed(0)}`;
}

export function LandingPageClient({
  radar,
  featuredDebate,
  whaleXray,
  btcGate,
}: LandingPageClientProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  function handleInstantAnalyze(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      router.push("/radar");
      return;
    }
    if (/^0x[a-fA-F0-9]{40}$/.test(trimmed)) {
      router.push(`/xray?address=${encodeURIComponent(trimmed)}`);
      return;
    }
    const tokens = trimmed.split(/\s+/);
    if (tokens.length <= 2 && /^[A-Za-z0-9.-]{1,12}$/.test(tokens[0] ?? "")) {
      const sym = tokens[0]!.toUpperCase();
      const dir =
        tokens[1]?.toLowerCase() === "short" || tokens[1]?.toLowerCase() === "s"
          ? "short"
          : "long";
      router.push(`/gate?asset=${encodeURIComponent(sym)}&direction=${dir}`);
      return;
    }
    router.push(`/gate?take=${encodeURIComponent(trimmed)}`);
  }

  const topDivergences: ScoredThesis[] = radar
    ? [...radar.scoredTheses]
        .sort((a, b) => Math.abs(b.divergenceDelta) - Math.abs(a.divergenceDelta))
        .slice(0, 5)
    : [];

  const gateJsonPreview = btcGate
    ? JSON.stringify(
        {
          tool: "crux-mcp/evaluate_trade_gate",
          asset: btcGate.resolvedAsset?.symbol ?? "BTC",
          direction: btcGate.input.direction,
          verdict: btcGate.verdict,
          allowed: btcGate.verdict !== "BLOCK",
          gateScore: btcGate.score,
          suggestedSizeMultiplier: btcGate.suggestedSizeMultiplier,
          failedChecks: btcGate.checks
            .filter((c) => c.status === "FAIL")
            .map((c) => c.id),
          topStop: btcGate.dynamicThesisStops[0] ?? null,
        },
        null,
        2
      )
    : "";

  return (
    <div className="relative space-y-24 pb-10 pt-2 sm:space-y-28">
      {/* Subtle architectural telemetry field behind hero only */}
      <div
        aria-hidden="true"
        className="hero-dot-field pointer-events-none absolute -top-10 -right-10 -left-10 h-[520px] opacity-60"
      />

      {/* SECTION 1 — HERO: EDITORIAL COMMAND + LIVE DIVERGENCE SHEET */}
      <section className="relative grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-14">
        <div className="space-y-8 pt-2 lg:col-span-6">
          <div className="space-y-5">
            <h1 className="font-display text-[44px] font-semibold leading-[1.01] tracking-[-0.04em] text-[#f4f5f7] sm:text-[62px]">
              Popularity is not conviction.
            </h1>
            <p className="max-w-[48ch] text-[16px] leading-[1.65] text-[#a1a1aa] sm:text-[17.5px]">
              Centaur ranks live market theses by social reach. Crux re-scores
              every narrative by verified 30-day backer skill and active open
              positions — across web, Telegram, and autonomous trading agents.
            </p>
          </div>

          {/* Unified Command Launch Bar */}
          <form
            onSubmit={handleInstantAnalyze}
            className="flex flex-col gap-2.5 sm:flex-row"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#52525b]" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Paste 0x Hyperliquid wallet, ticker, or market take"
                aria-label="Wallet address, ticker, or thesis take"
                className="h-11 bg-[#0c0d11] pl-10 text-[13.5px]"
              />
            </div>
            <Button type="submit" size="lg" className="h-11 shrink-0 px-6">
              <span>Analyze live</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          {/* Quiet secondary actions */}
          <div className="flex flex-wrap items-center gap-5">
            <Link
              href="/radar"
              className={cn(buttonVariants({ variant: "outline", size: "default" }))}
            >
              Open Conviction Radar
            </Link>
            <a
              href="https://t.me/cruxii_bot"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#a1a1aa] transition-colors hover:text-[#f4f5f7]"
            >
              <MessageSquare className="h-4 w-4 text-[#71717a]" />
              <span>Telegram @cruxii_bot</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#71717a]" />
            </a>
          </div>

          {/* Unboxed hairline-divided live telemetry strip */}
          {radar && (
            <div className="grid grid-cols-2 gap-y-5 border-t border-white/[0.08] pt-7 sm:grid-cols-4 sm:gap-y-0 sm:divide-x sm:divide-white/[0.07]">
              <div className="pr-4 sm:pr-5">
                <div className="text-[12px] text-[#71717a]">Hype traps</div>
                <div className="num mt-1 text-[26px] font-medium tracking-[-0.02em] text-[#fb7185]">
                  {radar.hypeTraps.length}
                </div>
              </div>
              <div className="pl-4 sm:px-5">
                <div className="text-[12px] text-[#71717a]">Active debates</div>
                <div className="num mt-1 text-[26px] font-medium tracking-[-0.02em] text-[#f4f5f7]">
                  {radar.activeDebates.length}
                </div>
              </div>
              <div className="pr-4 sm:px-5">
                <div className="text-[12px] text-[#71717a]">Crowd fade</div>
                <div className="num mt-1 text-[26px] font-medium tracking-[-0.02em] text-[#d4d4d8]">
                  {radar.signalHighlights.crowdFadeCount}
                </div>
              </div>
              <div className="pl-4 sm:pl-5">
                <div className="text-[12px] text-[#71717a]">Smart money</div>
                <div className="num mt-1 text-[26px] font-medium tracking-[-0.02em] text-[#34d399]">
                  {radar.signalHighlights.smartMoneyCount}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Clean Ruled Live Divergence Sheet (zero nested boxes) */}
        <div className="obsidian-card overflow-hidden rounded-lg lg:col-span-6">
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-6 py-4">
            <div>
              <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[#f4f5f7]">
                Widest live Reach vs. Evidence gaps
              </h2>
              <p className="mt-0.5 text-[12.5px] text-[#71717a]">
                Real Centaur v2 theses scored right now. Click any row to inspect.
              </p>
            </div>
            <Link
              href="/radar"
              className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-medium text-[#38bdf8] transition-colors hover:text-[#7dd3fc]"
            >
              <span>Full radar</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {topDivergences.map((t) => {
              const reach = Math.max(0, Math.min(100, t.reachScore));
              const ev = Math.max(0, Math.min(100, t.evidenceScore));
              const leftPct = Math.min(reach, ev);
              const widthPct = Math.max(2, Math.abs(reach - ev));
              const isTrap = ev < reach - 8;

              return (
                <Link
                  key={t.id}
                  href={`/debates/${t.id}`}
                  className="grid grid-cols-12 items-center gap-3 px-6 py-3.5 transition-colors hover:bg-white/[0.025]"
                >
                  <div className="col-span-5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="num text-[13.5px] font-semibold text-[#f4f5f7]">
                        {t.asset.symbol}
                      </span>
                      <span
                        className={cn(
                          "text-[11px] font-medium",
                          t.side === "long" ? "text-[#34d399]" : "text-[#fb7185]"
                        )}
                      >
                        {t.side === "long" ? "Long" : "Short"}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[12px] text-[#71717a]">
                      {t.title}
                    </p>
                  </div>

                  <div className="col-span-4">
                    <div className="relative h-5 w-full">
                      <div className="absolute top-1/2 right-0 left-0 h-px -translate-y-1/2 bg-white/[0.1]" />
                      <div
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        className={cn(
                          "absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full",
                          isTrap ? "bg-[#fb7185]" : "bg-[#34d399]"
                        )}
                      />
                      <span
                        style={{ left: `${reach}%` }}
                        className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#d4d4d8] bg-[#0c0d11]"
                      />
                      <span
                        style={{ left: `${ev}%` }}
                        className={cn(
                          "absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full",
                          isTrap ? "bg-[#fb7185]" : "bg-[#34d399]"
                        )}
                      />
                    </div>
                  </div>

                  <div className="col-span-3 text-right">
                    <div
                      className={cn(
                        "num text-[13.5px] font-semibold",
                        isTrap ? "text-[#fb7185]" : "text-[#34d399]"
                      )}
                    >
                      {formatSigned(t.divergenceDelta)}
                    </div>
                    <div className="num text-[11px] text-[#71717a]">
                      {ev.toFixed(0)} vs {reach.toFixed(0)}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] bg-[#090a0e] px-6 py-3 text-[12px] text-[#71717a]">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full border border-[#d4d4d8] bg-[#0c0d11]" />
                Social reach
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#fb7185]" />
                Verified evidence
              </span>
            </div>

            {btcGate && (
              <Link
                href="/gate?asset=BTC&direction=long"
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#fda4af] transition-colors hover:text-white"
              >
                <span>BTC Long Gate:</span>
                <span className="num font-semibold">
                  {btcGate.verdict} ({btcGate.suggestedSizeMultiplier}x)
                </span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 2 — UNIFIED 2-COLUMN LIVE EVIDENCE LEDGER (DEBATE + BOOK X-RAY) */}
      <section className="space-y-8 border-t border-white/[0.08] pt-16">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="space-y-2">
            <h2 className="font-display text-[30px] font-semibold leading-[1.1] tracking-[-0.03em] text-[#f4f5f7] sm:text-[38px]">
              Two blind spots popularity hides
            </h2>
            <p className="max-w-[60ch] text-[15px] leading-[1.6] text-[#a1a1aa]">
              Loud narratives compress once you weight by verified 30-day skill,
              and ten open perp positions often collapse into one crowded trader
              cohort.
            </p>
          </div>
        </div>

        <div className="obsidian-card grid grid-cols-1 divide-y divide-white/[0.08] overflow-hidden rounded-lg lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          {/* Pane A: Live Debate Courtroom */}
          <div className="flex flex-col justify-between p-6 md:p-8">
            {featuredDebate ? (
              <div className="space-y-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="num text-[18px] font-semibold text-[#f4f5f7]">
                        {featuredDebate.asset.symbol}
                      </span>
                      <span className="text-[13.5px] text-[#71717a]">
                        {featuredDebate.asset.name}
                      </span>
                      <Badge variant="cobalt">Debate courtroom</Badge>
                    </div>
                    <p className="mt-2 text-[14px] leading-relaxed text-[#d4d4d8]">
                      {featuredDebate.cruxQuestion ??
                        featuredDebate.primarySide.title}
                    </p>
                  </div>
                </div>

                <div className="space-y-4 border-y border-white/[0.07] py-5">
                  <div>
                    <div className="flex justify-between text-[12.5px]">
                      <span className="text-[#71717a]">
                        Centaur social reach balance
                      </span>
                      <span className="num text-[#d4d4d8]">
                        {featuredDebate.reachVerdict.bullPct}% Bull /{" "}
                        {featuredDebate.reachVerdict.bearPct}% Bear
                      </span>
                    </div>
                    <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="bg-[#34d399]/65"
                        style={{
                          width: `${featuredDebate.reachVerdict.bullPct}%`,
                        }}
                      />
                      <div
                        className="bg-[#fb7185]/65"
                        style={{
                          width: `${featuredDebate.reachVerdict.bearPct}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[12.5px]">
                      <span className="font-medium text-[#f4f5f7]">
                        Crux verified 30D skill balance
                      </span>
                      <span className="num font-semibold text-[#f4f5f7]">
                        {featuredDebate.evidenceVerdict.bullPct}% Bull /{" "}
                        {featuredDebate.evidenceVerdict.bearPct}% Bear
                      </span>
                    </div>
                    <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="bg-[#34d399]"
                        style={{
                          width: `${featuredDebate.evidenceVerdict.bullPct}%`,
                        }}
                      />
                      <div
                        className="bg-[#fb7185]"
                        style={{
                          width: `${featuredDebate.evidenceVerdict.bearPct}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {featuredDebate.primarySide.wrongIf && (
                  <div className="border-l-2 border-[#fbbf24]/70 pl-4 text-[13px] leading-relaxed text-[#d4d4d8]">
                    <span className="font-medium text-[#fcd34d]">
                      Wrong-if tripwire:{" "}
                    </span>
                    {featuredDebate.primarySide.wrongIf}
                  </div>
                )}
              </div>
            ) : (
              <div className="py-10 text-[13.5px] text-[#71717a]">
                Live Centaur debate courtroom available at /radar.
              </div>
            )}

            <div className="mt-8 flex items-center justify-between border-t border-white/[0.07] pt-5">
              <span className="text-[12.5px] text-[#71717a]">
                Bayesian 30D shrinkage · 65% talk discount
              </span>
              <Link
                href={
                  featuredDebate
                    ? `/debates/${featuredDebate.primarySide.id}`
                    : "/radar"
                }
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#f4f5f7] transition-colors hover:text-[#38bdf8]"
              >
                <span>Open courtroom</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Pane B: Live Hyperliquid Whale Book X-Ray */}
          <div className="flex flex-col justify-between p-6 md:p-8">
            {whaleXray ? (
              <div className="space-y-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="num text-[17px] font-semibold text-[#f4f5f7]">
                        {whaleXray.address
                          ? `${whaleXray.address.slice(0, 6)}...${whaleXray.address.slice(-4)}`
                          : whaleXray.label}
                      </span>
                      <Badge variant="secondary">Hyperliquid mainnet</Badge>
                    </div>
                    <p className="mt-1.5 text-[13px] text-[#71717a]">
                      {whaleXray.totalOpenPositions} open perps live on-chain ·
                      top {whaleXray.analyzedPositionsCount} audited against
                      Centaur cohorts
                    </p>
                  </div>
                  <div className="num flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-[#fb7185]/35 bg-[#fb7185]/[0.08] text-[22px] font-semibold text-[#fb7185]">
                    {whaleXray.resilienceGrade}
                  </div>
                </div>

                <div className="grid grid-cols-2 divide-x divide-white/[0.07] border-y border-white/[0.07] py-4 sm:grid-cols-4">
                  <div className="pr-3">
                    <div className="text-[11.5px] text-[#71717a]">
                      Independent
                    </div>
                    <div className="num mt-0.5 text-[20px] font-semibold text-[#fb7185]">
                      {whaleXray.effectiveIndependentBets}
                      <span className="text-[12px] font-normal text-[#71717a]">
                        /{whaleXray.analyzedPositionsCount}
                      </span>
                    </div>
                  </div>
                  <div className="px-3">
                    <div className="text-[11.5px] text-[#71717a]">
                      Crowd traps
                    </div>
                    <div className="num mt-0.5 text-[20px] font-semibold text-[#fb7185]">
                      {whaleXray.crowdFadeTrapCount}
                    </div>
                  </div>
                  <div className="px-3 pt-3 sm:pt-0">
                    <div className="text-[11.5px] text-[#71717a]">Notional</div>
                    <div className="num mt-0.5 text-[20px] font-semibold text-[#f4f5f7]">
                      {formatUsdCompact(whaleXray.totalNotionalUsd)}
                    </div>
                  </div>
                  <div className="pl-3 pt-3 sm:pt-0">
                    <div className="text-[11.5px] text-[#71717a]">Coverage</div>
                    <div className="num mt-0.5 text-[20px] font-semibold text-[#34d399]">
                      {whaleXray.coveredPositionsCount}/
                      {whaleXray.analyzedPositionsCount}
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-white/[0.06]">
                  {whaleXray.overlapPairs.slice(0, 3).map((pair) => (
                    <div
                      key={`${pair.symbolA}-${pair.symbolB}`}
                      className="flex items-center justify-between gap-3 py-2.5 text-[13px]"
                    >
                      <div className="flex items-center gap-2">
                        <span className="num font-medium text-[#f4f5f7]">
                          {pair.symbolA} {pair.directionA.toUpperCase()}
                        </span>
                        <span className="text-[#52525b]">↔</span>
                        <span className="num font-medium text-[#f4f5f7]">
                          {pair.symbolB} {pair.directionB.toUpperCase()}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="num text-[12px] text-[#71717a]">
                          {pair.sharedTradersCount} shared
                        </span>
                        <span className="num font-semibold text-[#38bdf8]">
                          {pair.similarityPct}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-10 text-[13.5px] text-[#71717a]">
                Live Hyperliquid Book X-Ray available at /xray.
              </div>
            )}

            <div className="mt-8 flex items-center justify-between border-t border-white/[0.07] pt-5">
              <span className="text-[12.5px] text-[#71717a]">
                Auto-mints 1200×630 PNG OG share card
              </span>
              <Link
                href="/xray"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#f4f5f7] transition-colors hover:text-[#38bdf8]"
              >
                <span>Run Book X-Ray</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3 — EXECUTION SURFACES: CRUX-MCP FIREWALL + LIVE TELEGRAM DESK */}
      <section className="space-y-8 border-t border-white/[0.08] pt-16">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="space-y-2">
            <h2 className="font-display text-[30px] font-semibold leading-[1.1] tracking-[-0.03em] text-[#f4f5f7] sm:text-[38px]">
              Built where traders and agents execute
            </h2>
            <p className="max-w-[62ch] text-[15px] leading-[1.6] text-[#a1a1aa]">
              One deterministic Centaur engine powering autonomous AI agents over
              stdio MCP and live human alpha desks inside Telegram.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/gate"
              className={cn(buttonVariants({ variant: "default", size: "default" }))}
            >
              Open Pre-Trade Gate
            </Link>
            <a
              href="https://t.me/cruxii_bot"
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ variant: "outline", size: "default" }))}
            >
              <span>Launch @cruxii_bot</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: crux-mcp Firewall Console */}
          <div className="obsidian-card flex flex-col justify-between overflow-hidden rounded-lg lg:col-span-7">
            <div className="flex items-center justify-between border-b border-white/[0.07] px-6 py-4">
              <div className="flex items-center gap-2.5 text-[13.5px] font-medium text-[#f4f5f7]">
                <Terminal className="h-4 w-4 text-[#38bdf8]" />
                <span>crux-mcp · Pre-Trade Agent Firewall</span>
              </div>
              <Badge variant="emerald" className="num">
                4 live stdio tools
              </Badge>
            </div>

            <pre className="num flex-1 overflow-x-auto whitespace-pre-wrap break-words bg-[#08090c] p-6 text-[12.5px] leading-relaxed text-[#d4d4d8]">
              {gateJsonPreview ||
                '{\n  "tool": "crux-mcp/evaluate_trade_gate",\n  "verdict": "BLOCK",\n  "suggestedSizeMultiplier": 0\n}'}
            </pre>

            <div className="grid grid-cols-2 divide-x divide-white/[0.06] border-t border-white/[0.07] bg-[#0c0d11] sm:grid-cols-4">
              {[
                "evaluate_trade_gate",
                "xray_hyperliquid_wallet",
                "get_conviction_radar",
                "get_crux_debate",
              ].map((tool) => (
                <div
                  key={tool}
                  className="num truncate px-4 py-3 text-[11.5px] text-[#a1a1aa]"
                >
                  {tool}
                </div>
              ))}
            </div>
          </div>

          {/* Right: Live Telegram Desk Preview */}
          <div className="obsidian-card flex flex-col justify-between overflow-hidden rounded-lg lg:col-span-5">
            <div className="flex items-center justify-between border-b border-white/[0.07] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <Bot className="h-4 w-4 text-[#38bdf8]" />
                <span className="text-[13.5px] font-medium text-[#f4f5f7]">
                  @cruxii_bot
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-[#34d399]" />
              </div>
              <span className="num text-[11.5px] text-[#71717a]">
                10 live commands
              </span>
            </div>

            <div className="space-y-4 p-6 text-[13px]">
              <div className="ml-auto max-w-[85%] rounded-md border border-white/[0.1] bg-[#13151b] px-3.5 py-2 text-[#f4f5f7]">
                <span className="num text-[12px]">
                  0xf5d81a135f756ca16544e53c20fc20643ec3ad53
                </span>
              </div>

              <div className="space-y-2 border-l-2 border-[#38bdf8]/60 pl-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#f4f5f7]">
                    CRUX Book X-Ray — Grade {whaleXray?.resilienceGrade ?? "F"}
                  </span>
                  <span className="num text-[11.5px] text-[#38bdf8]">
                    1200×630 PNG
                  </span>
                </div>
                <p className="text-[12.5px] leading-relaxed text-[#a1a1aa]">
                  Effective Independent Bets:{" "}
                  <span className="num font-semibold text-[#f4f5f7]">
                    {whaleXray?.effectiveIndependentBets ?? 1.9} /{" "}
                    {whaleXray?.analyzedPositionsCount ?? 10}
                  </span>{" "}
                  with {whaleXray?.crowdFadeTrapCount ?? 4} Crowd Fade traps
                  flagged. Tap Watch to enable automated stop-loss monitoring.
                </p>
              </div>

              <div className="flex items-start gap-2.5 border-l-2 border-[#fb7185]/70 pl-4 text-[12.5px] text-[#a1a1aa]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#fb7185]" />
                <div>
                  <span className="font-medium text-[#fda4af]">
                    Thesis Stop-Loss (/watch):{" "}
                  </span>
                  Alerts your DM or alpha group automatically when a backing
                  thesis invalidates or triggers Crowd Fade.
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.07] bg-[#090a0e] px-6 py-3 text-[12px] text-[#71717a]">
              <span className="num">/radar · /xray · /check · /graveyard</span>
              <a
                href="https://t.me/cruxii_bot"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#f4f5f7] transition-colors hover:text-[#38bdf8]"
              >
                Open bot →
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
