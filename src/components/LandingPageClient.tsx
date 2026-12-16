"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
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
  return `${n >= 0 ? "+" : ""}${n.toFixed(1)}`;
}

function formatUsdCompact(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "Unavailable";
  }
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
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
        .slice(0, 4)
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
    <div className="space-y-20 pb-8 pt-2 sm:space-y-24">
      {/* SECTION 1 — ASYMMETRIC EDITORIAL + LIVE PRODUCT PROOF HERO */}
      <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left: Sharp Editorial Claim + Live Instant-Action Input */}
        <div className="space-y-6 lg:col-span-6">
          <div className="space-y-4">
            <h1 className="text-[40px] font-bold leading-[1.06] tracking-[-0.035em] text-white sm:text-[54px]">
              Popularity is not conviction.
            </h1>
            <p className="max-w-[52ch] text-[16px] leading-[1.6] text-slate-300 sm:text-[17px]">
              Centaur ranks live market theses by social reach. Crux re-scores
              every narrative by verified 30-day backer skill and active open
              positions—across web, Telegram, and autonomous trading agents.
            </p>
          </div>

          {/* Working Instant-Launch Bar */}
          <form
            onSubmit={handleInstantAnalyze}
            className="flex flex-col gap-2.5 sm:flex-row"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Paste 0x Hyperliquid wallet, ticker (BTC, NVDA), or take..."
                aria-label="Wallet address, ticker, or thesis take"
                className="h-11 pl-10 text-[13.5px]"
              />
            </div>
            <Button type="submit" size="lg" className="h-11 px-5 shrink-0">
              Analyze live
            </Button>
          </form>

          {/* Direct Workspace Entry Links */}
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/radar"
              className={cn(buttonVariants({ variant: "outline", size: "default" }))}
            >
              Open Conviction Radar
            </Link>
            <Link
              href="/xray"
              className={cn(buttonVariants({ variant: "outline", size: "default" }))}
            >
              X-Ray Live Whale
            </Link>
            <a
              href="https://t.me/cruxii_bot"
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ variant: "ghost", size: "default" }))}
            >
              <MessageSquare className="h-3.5 w-3.5 text-blue-400" />
              <span>@cruxii_bot</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
            </a>
          </div>

          {/* Live Unboxed Centaur Telemetry */}
          {radar && (
            <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-white/[0.08] pt-6 sm:flex sm:items-center sm:gap-8">
              <div>
                <div className="text-[12.5px] text-slate-400">Hype traps now</div>
                <div className="num mt-0.5 text-[24px] font-semibold text-rose-400">
                  {radar.hypeTraps.length}
                </div>
              </div>
              <div className="hidden h-8 w-px bg-white/[0.08] sm:block" />
              <div>
                <div className="text-[12.5px] text-slate-400">Active debates</div>
                <div className="num mt-0.5 text-[24px] font-semibold text-white">
                  {radar.activeDebates.length}
                </div>
              </div>
              <div className="hidden h-8 w-px bg-white/[0.08] sm:block" />
              <div>
                <div className="text-[12.5px] text-slate-400">Crowd fade</div>
                <div className="num mt-0.5 text-[24px] font-semibold text-slate-200">
                  {radar.signalHighlights.crowdFadeCount}
                </div>
              </div>
              <div className="hidden h-8 w-px bg-white/[0.08] sm:block" />
              <div>
                <div className="text-[12.5px] text-slate-400">Smart money</div>
                <div className="num mt-0.5 text-[24px] font-semibold text-emerald-400">
                  {radar.signalHighlights.smartMoneyCount}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Real Live Product Proof Artifact (NOT a static mockup) */}
        <div className="rounded-xl border border-white/[0.09] bg-[#0d121d] p-5 lg:col-span-6">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/[0.07]">
            <div>
              <h2 className="text-[15.5px] font-semibold text-white">
                Widest live Reach vs. Evidence gaps
              </h2>
              <p className="mt-0.5 text-[12.5px] text-slate-400">
                Real Centaur v2 narratives scored right now. Click any row to
                inspect backers.
              </p>
            </div>
            <Link
              href="/radar"
              className="text-[12.5px] font-medium text-blue-400 hover:text-blue-300 shrink-0"
            >
              Full radar
            </Link>
          </div>

          <div className="mt-4 space-y-2">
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
                  className="grid grid-cols-12 items-center gap-3 rounded-lg border border-white/[0.06] bg-[#090d16] px-3.5 py-2.5 transition-colors hover:border-blue-500/45 hover:bg-white/[0.03]"
                >
                  <div className="col-span-4 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="num text-[13.5px] font-semibold text-white">
                        {t.asset.symbol}
                      </span>
                      <Badge variant={t.side === "long" ? "emerald" : "crimson"}>
                        {t.side === "long" ? "Long" : "Short"}
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-[12px] text-slate-400">
                      {t.title}
                    </p>
                  </div>

                  <div className="col-span-5">
                    <div className="relative h-5 w-full">
                      <div className="absolute top-1/2 right-0 left-0 h-[2px] -translate-y-1/2 rounded-full bg-slate-800" />
                      <div
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        className={cn(
                          "absolute top-1/2 h-[3.5px] -translate-y-1/2 rounded-full",
                          isTrap ? "bg-rose-500" : "bg-emerald-400"
                        )}
                      />
                      <span
                        style={{ left: `${reach}%` }}
                        className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-300 bg-[#0d121d]"
                      />
                      <span
                        style={{ left: `${ev}%` }}
                        className={cn(
                          "absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#0d121d]",
                          isTrap ? "bg-rose-400" : "bg-emerald-400"
                        )}
                      />
                    </div>
                  </div>

                  <div className="col-span-3 text-right">
                    <div
                      className={cn(
                        "num text-[13.5px] font-semibold",
                        isTrap ? "text-rose-400" : "text-emerald-400"
                      )}
                    >
                      {formatSigned(t.divergenceDelta)}
                    </div>
                    <div className="num text-[11.5px] text-slate-400">
                      {ev.toFixed(0)} vs {reach.toFixed(0)}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Legend + Live Gate Strip */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-3.5 text-[12px] text-slate-400">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full border-2 border-slate-300 bg-[#0d121d]" />
                Reach
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                Verified evidence
              </span>
            </div>

            {btcGate && (
              <Link
                href="/gate?asset=BTC&direction=long"
                className="inline-flex items-center gap-2 rounded-md border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[12px] font-medium text-rose-300 hover:bg-rose-500/15"
              >
                <span>BTC Long Gate:</span>
                <span className="num font-bold">
                  {btcGate.verdict} ({btcGate.suggestedSizeMultiplier}x)
                </span>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 2 — CLAIM 1: REACH FLIPS WHEN WEIGHTED BY VERIFIED SKILL */}
      <section className="grid grid-cols-1 items-center gap-10 border-t border-white/[0.07] pt-16 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-4 lg:col-span-5">
          <h2 className="text-[28px] font-bold leading-[1.15] tracking-[-0.025em] text-white sm:text-[34px]">
            Social reach flips when you weight by verified skill.
          </h2>
          <p className="text-[15px] leading-[1.65] text-slate-300">
            Every backer on Centaur carries a real 30-day asset-specific track
            record and live position status. Crux applies Bayesian skill
            shrinkage, discounts talk-only views by 65%, and flags silent exits
            so crowded consensus cannot hide behind loud accounts.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/radar"
              className={cn(buttonVariants({ variant: "default", size: "default" }))}
            >
              Inspect Conviction Radar
            </Link>
            {featuredDebate && (
              <Link
                href={`/debates/${featuredDebate.primarySide.id}`}
                className={cn(
                  buttonVariants({ variant: "outline", size: "default" })
                )}
              >
                Open {featuredDebate.asset.symbol} Courtroom
              </Link>
            )}
          </div>
        </div>

        {/* Live Debate Courtroom Proof Fragment */}
        <div className="rounded-xl border border-white/[0.09] bg-[#0d121d] p-5 lg:col-span-7">
          {featuredDebate ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="num text-[20px] font-bold text-white">
                      {featuredDebate.asset.symbol}
                    </span>
                    <span className="text-[14px] text-slate-400">
                      {featuredDebate.asset.name}
                    </span>
                    <Badge variant="cobalt">Live debate</Badge>
                  </div>
                  <p className="mt-1.5 text-[14px] leading-snug text-slate-200">
                    {featuredDebate.cruxQuestion ??
                      featuredDebate.primarySide.title}
                  </p>
                </div>
                <Link
                  href={`/debates/${featuredDebate.primarySide.id}`}
                  className="inline-flex items-center gap-1 text-[13px] font-medium text-blue-400 hover:text-blue-300 shrink-0"
                >
                  <span>Full courtroom</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {/* Reach vs Evidence Balance Comparison */}
              <div className="space-y-4 rounded-lg border border-white/[0.07] bg-[#090d16] p-4">
                <div>
                  <div className="flex justify-between text-[12.5px]">
                    <span className="text-slate-400">
                      Centaur social reach balance
                    </span>
                    <span className="num font-medium text-slate-200">
                      {featuredDebate.reachVerdict.bullPct}% Bull /{" "}
                      {featuredDebate.reachVerdict.bearPct}% Bear
                    </span>
                  </div>
                  <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="bg-emerald-500/75"
                      style={{
                        width: `${featuredDebate.reachVerdict.bullPct}%`,
                      }}
                    />
                    <div
                      className="bg-rose-500/75"
                      style={{
                        width: `${featuredDebate.reachVerdict.bearPct}%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[12.5px]">
                    <span className="font-medium text-white">
                      Crux verified 30D skill balance
                    </span>
                    <span className="num font-semibold text-white">
                      {featuredDebate.evidenceVerdict.bullPct}% Bull /{" "}
                      {featuredDebate.evidenceVerdict.bearPct}% Bear
                    </span>
                  </div>
                  <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="bg-emerald-400"
                      style={{
                        width: `${featuredDebate.evidenceVerdict.bullPct}%`,
                      }}
                    />
                    <div
                      className="bg-rose-400"
                      style={{
                        width: `${featuredDebate.evidenceVerdict.bearPct}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              {featuredDebate.primarySide.wrongIf && (
                <div className="rounded-lg border border-amber-500/25 bg-amber-500/[0.06] px-4 py-3 text-[13px] text-slate-200">
                  <span className="font-semibold text-amber-300">
                    Falsifiable wrong-if trigger:{" "}
                  </span>
                  {featuredDebate.primarySide.wrongIf}
                </div>
              )}
            </div>
          ) : (
            <div className="py-10 text-center text-[13.5px] text-slate-400">
              Live Centaur debate courtroom available at /radar.
            </div>
          )}
        </div>
      </section>

      {/* SECTION 3 — CLAIM 2: TEN POSITIONS CAN BE ONE CROWDED BET (BOOK X-RAY) */}
      <section className="grid grid-cols-1 items-center gap-10 border-t border-white/[0.07] pt-16 lg:grid-cols-12 lg:gap-12">
        {/* Left: Live Hyperliquid Whale X-Ray Proof Fragment */}
        <div className="order-2 rounded-xl border border-white/[0.09] bg-[#0d121d] p-5 lg:order-1 lg:col-span-7">
          {whaleXray ? (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="num text-[17px] font-bold text-white">
                      {whaleXray.address
                        ? `${whaleXray.address.slice(0, 6)}...${whaleXray.address.slice(-4)}`
                        : whaleXray.label}
                    </span>
                    <Badge variant="cobalt">Live Hyperliquid mainnet</Badge>
                  </div>
                  <p className="mt-1 text-[13px] text-slate-400">
                    {whaleXray.totalOpenPositions} open perps live on-chain,
                    top {whaleXray.analyzedPositionsCount} cross-checked against
                    Centaur Position Intelligence
                  </p>
                </div>

                <div className="num flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-rose-500/40 bg-rose-500/12 text-[24px] font-bold text-rose-400">
                  {whaleXray.resilienceGrade}
                </div>
              </div>

              {/* Effective Independent Bets Callout */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg border border-white/[0.07] bg-[#090d16] p-3">
                  <div className="text-[12px] text-slate-400">
                    Independent bets
                  </div>
                  <div className="num mt-0.5 text-[20px] font-bold text-rose-400">
                    {whaleXray.effectiveIndependentBets}
                    <span className="text-[13px] font-normal text-slate-400">
                      /{whaleXray.analyzedPositionsCount}
                    </span>
                  </div>
                </div>
                <div className="rounded-lg border border-white/[0.07] bg-[#090d16] p-3">
                  <div className="text-[12px] text-slate-400">Crowd traps</div>
                  <div className="num mt-0.5 text-[20px] font-bold text-rose-400">
                    {whaleXray.crowdFadeTrapCount}
                  </div>
                </div>
                <div className="rounded-lg border border-white/[0.07] bg-[#090d16] p-3">
                  <div className="text-[12px] text-slate-400">Notional</div>
                  <div className="num mt-0.5 text-[20px] font-bold text-white">
                    {formatUsdCompact(whaleXray.totalNotionalUsd)}
                  </div>
                </div>
                <div className="rounded-lg border border-white/[0.07] bg-[#090d16] p-3">
                  <div className="text-[12px] text-slate-400">Coverage</div>
                  <div className="num mt-0.5 text-[20px] font-bold text-emerald-400">
                    {whaleXray.coveredPositionsCount}/
                    {whaleXray.analyzedPositionsCount}
                  </div>
                </div>
              </div>

              {/* Top Correlated Pairs */}
              <div className="space-y-2">
                {whaleXray.overlapPairs.slice(0, 3).map((pair) => (
                  <div
                    key={`${pair.symbolA}-${pair.symbolB}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-[#090d16] px-3.5 py-2.5 text-[13px]"
                  >
                    <div className="flex items-center gap-2">
                      <span className="num font-semibold text-white">
                        {pair.symbolA} {pair.directionA.toUpperCase()}
                      </span>
                      <span className="text-slate-400">↔</span>
                      <span className="num font-semibold text-white">
                        {pair.symbolB} {pair.directionB.toUpperCase()}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="num text-[12px] text-slate-400">
                        {pair.sharedTradersCount} shared traders
                      </span>
                      <span className="num font-semibold text-blue-400">
                        {pair.similarityPct}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-10 text-center text-[13.5px] text-slate-400">
              Live Hyperliquid Book X-Ray available at /xray.
            </div>
          )}
        </div>

        {/* Right: Claim Explanation */}
        <div className="order-1 space-y-4 lg:order-2 lg:col-span-5">
          <h2 className="text-[28px] font-bold leading-[1.15] tracking-[-0.025em] text-white sm:text-[34px]">
            Ten open positions can still be one crowded bet.
          </h2>
          <p className="text-[15px] leading-[1.65] text-slate-300">
            Paste any Hyperliquid wallet address or assemble a cross-asset book
            spanning equities, crypto, and commodities. Crux computes Effective
            Independent Bets from shared Centaur trader cohorts, exposes Crowd
            Fade traps, and mints a permanent 1200×630 PNG report card you can
            share on X or Telegram.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/xray"
              className={cn(buttonVariants({ variant: "default", size: "default" }))}
            >
              Run Live Book X-Ray
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 4 — CLAIM 3: AUTONOMOUS AI AGENT PRE-TRADE FIREWALL (MCP) */}
      <section className="grid grid-cols-1 items-center gap-10 border-t border-white/[0.07] pt-16 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-4 lg:col-span-5">
          <h2 className="text-[28px] font-bold leading-[1.15] tracking-[-0.025em] text-white sm:text-[34px]">
            Stop AI agents before they buy retail exit liquidity.
          </h2>
          <p className="text-[15px] leading-[1.65] text-slate-300">
            Plug <code className="num text-blue-300">crux-mcp</code> into Claude
            Desktop, Cursor, or any autonomous execution loop over stdio. Before
            capital moves, Crux runs a deterministic 6-check audit, caps size
            between 0x and 1.25x, attaches falsifiable wrong-if stops, and
            reroutes crowded trades to verified specialist setups.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/gate"
              className={cn(buttonVariants({ variant: "default", size: "default" }))}
            >
              Open Pre-Trade Gate
            </Link>
          </div>
        </div>

        {/* Live MCP JSON Decision Proof */}
        <div className="rounded-xl border border-white/[0.09] bg-[#0d121d] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.07]">
            <div className="flex items-center gap-2 text-[13.5px] font-semibold text-white">
              <Terminal className="h-4 w-4 text-emerald-400" />
              <span>Live crux-mcp firewall response</span>
            </div>
            <Badge variant="emerald" className="num">
              4 MCP tools ready
            </Badge>
          </div>

          <pre className="num mt-3.5 overflow-x-auto whitespace-pre-wrap break-words rounded-lg border border-white/[0.06] bg-[#070a10] p-4 text-[12px] leading-relaxed text-slate-200">
            {gateJsonPreview ||
              '{\n  "tool": "crux-mcp/evaluate_trade_gate",\n  "verdict": "BLOCK",\n  "suggestedSizeMultiplier": 0\n}'}
          </pre>

          <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              "evaluate_trade_gate",
              "xray_hyperliquid_wallet",
              "get_conviction_radar",
              "get_crux_debate",
            ].map((tool) => (
              <div
                key={tool}
                className="num truncate rounded-md border border-white/[0.07] bg-[#090d16] px-2.5 py-1.5 text-[11.5px] text-blue-300"
              >
                {tool}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5 — CLAIM 4: LIVE TELEGRAM DESK (@cruxii_bot) */}
      <section className="grid grid-cols-1 items-center gap-10 border-t border-white/[0.07] pt-16 lg:grid-cols-12 lg:gap-12">
        {/* Left: Realistic Telegram Bot Session */}
        <div className="order-2 rounded-xl border border-white/[0.09] bg-[#0d121d] p-5 lg:order-1 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
            <div className="flex items-center gap-2.5">
              <Bot className="h-4 w-4 text-blue-400" />
              <span className="text-[14px] font-semibold text-white">
                @cruxii_bot
              </span>
              <span className="text-[12.5px] text-emerald-400">Online</span>
            </div>
            <span className="num text-[12px] text-slate-400">
              10 live commands
            </span>
          </div>

          <div className="mt-4 space-y-3 text-[13px]">
            <div className="ml-auto max-w-[82%] rounded-lg border border-blue-500/30 bg-blue-500/12 px-3.5 py-2 text-slate-100">
              <span className="num text-[12.5px]">
                0xf5d81a135f756ca16544e53c20fc20643ec3ad53
              </span>
            </div>

            <div className="max-w-[92%] space-y-2 rounded-lg border border-white/[0.07] bg-[#090d16] px-4 py-3 text-slate-200">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-white">
                  CRUX Book X-Ray — Grade{" "}
                  {whaleXray?.resilienceGrade ?? "F"} (
                  {whaleXray?.resilienceScore ?? 15}/100)
                </span>
                <Badge variant="cobalt" className="num">
                  1200×630 PNG attached
                </Badge>
              </div>
              <p className="text-[12.5px] leading-relaxed text-slate-300">
                Effective Independent Bets:{" "}
                <span className="num font-semibold text-white">
                  {whaleXray?.effectiveIndependentBets ?? 1.9} /{" "}
                  {whaleXray?.analyzedPositionsCount ?? 10}
                </span>{" "}
                with {whaleXray?.crowdFadeTrapCount ?? 4} Crowd Fade traps
                flagged. Tap below to subscribe to Thesis Stop-Loss alerts.
              </p>
            </div>

            <div className="max-w-[92%] flex items-start gap-2.5 rounded-lg border border-rose-500/25 bg-rose-500/[0.06] px-4 py-3 text-[12.5px] text-slate-200">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <div>
                <span className="font-semibold text-rose-300">
                  Thesis Stop-Loss Alert (/watch):{" "}
                </span>
                Notifies your DM or alpha group automatically when a backing
                Centaur thesis flips to invalidated, goes stale, or triggers
                Crowd Fade.
              </div>
            </div>
          </div>
        </div>

        {/* Right: Telegram & Launch CTA */}
        <div className="order-1 space-y-4 lg:order-2 lg:col-span-5">
          <h2 className="text-[28px] font-bold leading-[1.15] tracking-[-0.025em] text-white sm:text-[34px]">
            Your full thesis desk, live inside Telegram.
          </h2>
          <p className="text-[15px] leading-[1.65] text-slate-300">
            Paste any Hyperliquid address in DM for an instant PNG X-Ray Card,
            run <code className="num text-slate-100">/radar</code> or{" "}
            <code className="num text-slate-100">/check</code> inside group
            chats, interrogate the grounded AI analyst with{" "}
            <code className="num text-slate-100">/ask</code>, and watch your
            book with reason-based stop-loss alerts.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a
              href="https://t.me/cruxii_bot"
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ variant: "default", size: "default" }))}
            >
              <span>Launch @cruxii_bot</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
            <Link
              href="/radar"
              className={cn(buttonVariants({ variant: "outline", size: "default" }))}
            >
              Open Web Terminal
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
