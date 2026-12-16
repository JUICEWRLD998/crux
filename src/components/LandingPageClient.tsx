"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowUpRight, Download, Fingerprint, Search, Send, Terminal } from "lucide-react";
import type { ConvictionRadarPayload } from "@/lib/crux/conviction";
import type { CruxDebatePayload } from "@/lib/crux/debate";
import type { TradeGatePayload } from "@/lib/crux/gate";
import type { CallReceipt } from "@/lib/crux/receipt";
import type { BookXrayPayload } from "@/lib/crux/xray";
import { cn } from "@/lib/utils";
import { PositionProofCard } from "./PositionProofCard";
import { CountUp } from "./CountUp";
import { GapBar, gapTone } from "./GapBar";
import { ReachEvidenceScatter, ScatterLegend } from "./ReachEvidenceScatter";
import { SideTag } from "./TerminalPrimitives";
import { VerdictChip } from "./ui/badge";
import { Button, buttonVariants } from "./ui/button";
import { Input } from "./ui/input";

interface LandingPageClientProps {
  radar: ConvictionRadarPayload | null;
  featuredDebate: CruxDebatePayload | null;
  whaleXray: BookXrayPayload | null;
  btcGate: TradeGatePayload | null;
  receipts: CallReceipt[];
}

function formatSigned(n: number): string {
  return `${n >= 0 ? "+" : "−"}${Math.abs(n).toFixed(1)}`;
}

function shortAddr(a: string | null | undefined) {
  if (!a) return "";
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
}

function SectionTitle({ eyebrow, title, action }: { eyebrow: string; title: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
      <div>
        <div className="num text-[11.5px] tracking-[0.14em] text-[#7a86a3] uppercase">{eyebrow}</div>
        <h2 className="mt-2 text-[30px] font-semibold leading-tight tracking-[-0.025em] text-[#e6eaf5] sm:text-[34px]">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function LandingPageClient({ radar, featuredDebate, whaleXray, btcGate, receipts }: LandingPageClientProps) {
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
    const handleTicker = trimmed.match(/^@([A-Za-z0-9_]{1,15})\s+\$?([A-Za-z0-9.-]{1,12})$/);
    if (handleTicker) {
      router.push(`/proof?handle=${handleTicker[1]}&asset=${handleTicker[2]!.toUpperCase()}`);
      return;
    }
    const tokens = trimmed.split(/\s+/);
    if (tokens.length <= 2 && /^\$?[A-Za-z0-9.-]{1,12}$/.test(tokens[0] ?? "")) {
      const sym = tokens[0]!.replace(/^\$/, "").toUpperCase();
      const dir = tokens[1]?.toLowerCase() === "short" || tokens[1]?.toLowerCase() === "s" ? "short" : "long";
      router.push(`/gate?asset=${encodeURIComponent(sym)}&direction=${dir}`);
      return;
    }
    router.push(`/gate?take=${encodeURIComponent(trimmed)}`);
  }

  const theses = radar?.scoredTheses ?? [];
  const lead = [...theses].sort((a, b) => a.divergenceDelta - b.divergenceDelta)[0] ?? null;
  const holderReceipt = receipts.find((r) => r.caller?.status === "holds");

  const gateJson = btcGate
    ? JSON.stringify(
        {
          verdict: btcGate.verdict,
          allowed: btcGate.verdict !== "BLOCK",
          gateScore: btcGate.score,
          suggestedSizeMultiplier: btcGate.suggestedSizeMultiplier,
          failedChecks: btcGate.checks.filter((c) => c.status === "FAIL").map((c) => c.id),
        },
        null,
        2
      )
    : null;

  return (
    <div className="pb-20">
      {/* HERO */}
      <section className="relative">
        <div className="hero-grid pointer-events-none absolute inset-x-[-40px] top-0 h-[620px]" aria-hidden />
        <div className="relative grid grid-cols-1 items-center gap-12 pt-16 pb-16 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-14 lg:pt-24">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#070a12]/60 px-2.5 py-1 text-[12px] text-[#97a2bc]">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#34d399] opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#34d399]" />
              </span>
              Live on Centaur API v2
            </div>
            <h1 className="mt-6 text-[46px] font-semibold leading-[1.0] tracking-[-0.04em] text-[#e6eaf5] sm:text-[64px]">
              Popularity is
              <br />
              <span className="text-[#7a86a3]">not conviction.</span>
            </h1>
            <p className="mt-6 max-w-[40ch] text-[17px] leading-[1.55] text-[#97a2bc]">
              CRUX checks who actually holds the trade before you, or your agent, copy it.
            </p>

            <form onSubmit={handleInstantAnalyze} className="mt-9 flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7a86a3]" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="BTC long · @handle NVDA · 0x wallet"
                  aria-label="Ticker, handle and ticker, or wallet address"
                  className="h-11 bg-[#0d1220] pl-10 text-[14px]"
                />
              </div>
              <Button type="submit" size="lg" className="h-11 shrink-0 px-5">
                Check it
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-[#7a86a3]">
              <span>Try</span>
              {[
                "BTC long",
                holderReceipt?.handle ? `@${holderReceipt.handle} ${holderReceipt.asset.symbol}` : "NVDA short",
                whaleXray?.address ?? "",
              ]
                .filter(Boolean)
                .map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setQuery(v)}
                    className="num cursor-pointer text-[#97a2bc] underline decoration-white/15 underline-offset-4 transition-colors hover:text-[#e6eaf5]"
                  >
                    {v.startsWith("0x") ? shortAddr(v) : v}
                  </button>
                ))}
            </div>
          </div>

          <div className="overflow-hidden rounded-[14px] border border-white/[0.08] bg-[#0d1220] shadow-[0_40px_80px_-40px_rgb(0_0_0/0.9)]">
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-3.5">
              <div className="text-[13px] font-medium text-[#e6eaf5]">Reach vs. evidence · live</div>
              <ScatterLegend className="hidden sm:flex" />
            </div>
            {theses.length > 0 ? (
              <div className="px-3 pt-3 pb-2">
                <ReachEvidenceScatter
                  theses={theses}
                  height={340}
                  labelTop={4}
                  onSelect={(t) => router.push(`/debates/${t.id}`)}
                />
              </div>
            ) : (
              <div className="px-5 py-24 text-center text-[13px] text-[#7a86a3]">Live data unavailable. Open the radar to retry.</div>
            )}
            <div className="flex items-center justify-between border-t border-white/[0.06] px-5 py-3 text-[12.5px]">
              <span className="num text-[#7a86a3]">{radar ? `${radar.totalLiveTheses} live theses` : "Centaur v2"}</span>
              <Link href="/radar" className="inline-flex items-center gap-1 font-medium text-[#e6eaf5] hover:text-[#8fa8ff]">
                Open radar
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* LIVE NUMBERS */}
      {radar && (
        <section className="grid grid-cols-2 gap-px overflow-hidden rounded-[12px] border border-white/[0.07] bg-white/[0.07] md:grid-cols-4">
          {[
            { k: "Hype traps", v: radar.hypeTraps.length, c: "text-[#fb7185]" },
            { k: "Quiet conviction", v: radar.quietConviction.length, c: "text-[#34d399]" },
            { k: "Live debates", v: radar.activeDebates.length, c: "text-[#e6eaf5]" },
            { k: "Crowd-fade signals", v: radar.signalHighlights.crowdFadeCount, c: "text-[#bcc4d8]" },
          ].map((s) => (
            <div key={s.k} className="bg-[#080c16] px-5 py-5">
              <div className="text-[12.5px] text-[#7a86a3]">{s.k}</div>
              <div className={cn("num mt-2 text-[32px] font-medium leading-none tracking-[-0.02em]", s.c)}>
                <CountUp value={s.v} />
              </div>
            </div>
          ))}
        </section>
      )}

      {/* PROOF OF POSITION */}
      {receipts.length > 0 && (
        <section className="pt-28">
          <SectionTitle
            eyebrow="Proof of position"
            title="Who's actually in the trade?"
            action={
              <div className="flex gap-2">
                <Link href="/proof" className={buttonVariants({ variant: "outline" })}>
                  <Fingerprint className="h-4 w-4" />
                  Check a caller
                </Link>
                <a href="/crux-for-x.zip" download className={buttonVariants({ variant: "default" })}>
                  <Download className="h-4 w-4" />
                  Chrome extension
                </a>
              </div>
            }
          />
          <p className="mt-3 max-w-xl text-[15px] text-[#97a2bc]">
            Same ticker, same thesis. One caller holds the position, one only posted about it.
          </p>
          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
            {receipts.slice(0, 2).map((r, i) => (
              <PositionProofCard key={`${r.handle}-${i}`} proof={r} className={i === 1 ? "[animation-delay:120ms]" : undefined} />
            ))}
          </div>
        </section>
      )}

      {/* HOW IT WORKS */}
      <section className="pt-28">
        <SectionTitle eyebrow="How it works" title="Three checks before money moves." />
        <div className="mt-10 grid grid-cols-1 divide-y divide-white/[0.07] overflow-hidden rounded-[12px] border border-white/[0.07] bg-[#0d1220] lg:grid-cols-3 lg:divide-x lg:divide-y-0">
          <Link href={lead ? `/debates/${lead.id}` : "/radar"} className="flex flex-col p-6 transition-colors hover:bg-white/[0.015]">
            <div className="num text-[11.5px] tracking-[0.14em] text-[#7a86a3] uppercase">01 · Radar</div>
            <h3 className="mt-2 text-[17px] font-medium text-[#e6eaf5]">Skill over reach</h3>
            <p className="mt-1.5 text-[13px] text-[#97a2bc]">Backers count only if they trade well and still hold.</p>
            {lead && (
              <div className="mt-auto pt-6">
                <div className="rounded-[8px] border border-white/[0.06] bg-[#0a0e19] p-3.5">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="flex items-center gap-2">
                      <span className="num font-semibold text-[#e6eaf5]">{lead.asset.symbol}</span>
                      <SideTag side={lead.side} />
                    </span>
                    <span className={cn("num font-medium", gapTone(lead.divergenceDelta))}>{formatSigned(lead.divergenceDelta)}</span>
                  </div>
                  <GapBar reach={lead.reachScore} evidence={lead.evidenceScore} size="md" className="mt-3" />
                  <div className="num mt-2 flex justify-between text-[11.5px] text-[#7a86a3]">
                    <span>evidence {lead.evidenceScore.toFixed(0)}</span>
                    <span>reach {lead.reachScore.toFixed(0)}</span>
                  </div>
                </div>
              </div>
            )}
          </Link>

          <Link href={whaleXray?.address ? `/xray?address=${whaleXray.address}` : "/xray"} className="flex flex-col p-6 transition-colors hover:bg-white/[0.015]">
            <div className="num text-[11.5px] tracking-[0.14em] text-[#7a86a3] uppercase">02 · Book X-Ray</div>
            <h3 className="mt-2 text-[17px] font-medium text-[#e6eaf5]">Your real bet count</h3>
            <p className="mt-1.5 text-[13px] text-[#97a2bc]">Ten positions on one crowd are one bet.</p>
            {whaleXray && (
              <div className="mt-auto pt-6">
                <div className="rounded-[8px] border border-white/[0.06] bg-[#0a0e19] p-3.5">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="num text-[#97a2bc]">{shortAddr(whaleXray.address) || whaleXray.label}</span>
                    <span
                      className={cn(
                        "num font-semibold",
                        whaleXray.resilienceGrade === "A" || whaleXray.resilienceGrade === "B"
                          ? "text-[#34d399]"
                          : whaleXray.resilienceGrade === "C"
                            ? "text-[#fbbf24]"
                            : "text-[#fb7185]"
                      )}
                    >
                      Grade {whaleXray.resilienceGrade}
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="num text-[26px] font-medium text-[#e6eaf5]">
                      <CountUp value={whaleXray.effectiveIndependentBets} decimals={2} />
                    </span>
                    <span className="text-[12.5px] text-[#7a86a3]">real bets in {whaleXray.analyzedPositionsCount} positions</span>
                  </div>
                </div>
              </div>
            )}
          </Link>

          <Link href="/gate?asset=BTC&direction=long" className="flex flex-col p-6 transition-colors hover:bg-white/[0.015]">
            <div className="num text-[11.5px] tracking-[0.14em] text-[#7a86a3] uppercase">03 · Pre-Trade Gate</div>
            <h3 className="mt-2 text-[17px] font-medium text-[#e6eaf5]">Verdict and size cap</h3>
            <p className="mt-1.5 text-[13px] text-[#97a2bc]">Six checks. PASS, CAUTION or BLOCK.</p>
            {btcGate && (
              <div className="mt-auto pt-6">
                <div className="rounded-[8px] border border-white/[0.06] bg-[#0a0e19] p-3.5">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="flex items-center gap-2">
                      <span className="num font-semibold text-[#e6eaf5]">BTC</span>
                      <SideTag side={btcGate.input.direction} />
                    </span>
                    <VerdictChip verdict={btcGate.verdict} />
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="num text-[26px] font-medium text-[#e6eaf5]">{btcGate.suggestedSizeMultiplier}×</span>
                    <span className="text-[12.5px] text-[#7a86a3]">size allowed</span>
                  </div>
                </div>
              </div>
            )}
          </Link>
        </div>
      </section>

      {/* AGENTS + TELEGRAM */}
      <section className="pt-28">
        <SectionTitle
          eyebrow="Agents · Telegram"
          title="Your agent asks first."
          action={
            <Link href="/agents" className={buttonVariants({ variant: "outline" })}>
              Set up an agent
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        />
        <div className="mt-10 grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
          <div className="overflow-hidden rounded-[12px] border border-white/[0.07] bg-[#0d1220]">
            <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3.5">
              <div className="flex items-center gap-2 text-[13.5px] font-medium text-[#e6eaf5]">
                <Terminal className="h-4 w-4 text-[#7a86a3]" />
                crux-mcp
              </div>
              <span className="num text-[12px] text-[#7a86a3]">4 tools · stdio</span>
            </div>
            <div className="border-b border-white/[0.06] px-5 py-3 text-[12.5px]">
              <span className="text-[#7a86a3]">agent → </span>
              <span className="num text-[#bcc4d8]">evaluate_trade_gate(&#123; asset: &quot;BTC&quot;, direction: &quot;long&quot; &#125;)</span>
            </div>
            <pre className="num overflow-x-auto bg-[#0a0e19] px-5 py-4 text-[12.5px] leading-relaxed text-[#bcc4d8]">
              {gateJson ?? "// live sample unavailable"}
            </pre>
          </div>

          <div className="overflow-hidden rounded-[12px] border border-white/[0.07] bg-[#0d1220]">
            <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3.5">
              <div className="flex items-center gap-2 text-[13.5px] font-medium text-[#e6eaf5]">
                <Send className="h-4 w-4 text-[#7a86a3]" />
                @cruxii_bot
              </div>
              <a
                href="https://t.me/cruxii_bot"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#e6eaf5] hover:text-[#8fa8ff]"
              >
                Open
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
            <ul className="divide-y divide-white/[0.05]">
              {[
                ["0x…", "Wallet grade + share card"],
                ["/check BTC long", "Gate verdict and size cap"],
                ["/watch 0x…", "Alert when a thesis breaks"],
                ["/radar traps", "Loudest, weakest theses"],
                ["/graveyard", "Dead theses, who cut in time"],
              ].map(([cmd, desc]) => (
                <li key={cmd} className="grid grid-cols-[140px_minmax(0,1fr)] gap-3 px-5 py-3">
                  <code className="num text-[12.5px] text-[#e6eaf5]">{cmd}</code>
                  <span className="text-[12.5px] text-[#97a2bc]">{desc}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* DEBATE TEASER */}
      {featuredDebate && (
        <section className="pt-28">
          <Link
            href={`/debates/${featuredDebate.primarySide.id}`}
            className="group grid grid-cols-1 gap-8 overflow-hidden rounded-[14px] border border-white/[0.07] bg-[#0d1220] p-6 transition-colors hover:border-white/[0.12] md:grid-cols-2 md:p-8"
          >
            <div>
              <div className="num text-[11.5px] tracking-[0.14em] text-[#7a86a3] uppercase">Live debate · {featuredDebate.asset.symbol}</div>
              <p className="mt-3 text-[20px] font-medium leading-snug tracking-[-0.015em] text-[#e6eaf5]">
                {featuredDebate.cruxQuestion ?? featuredDebate.primarySide.title}
              </p>
              <span className="mt-5 inline-flex items-center gap-1 text-[13px] font-medium text-[#e6eaf5] group-hover:text-[#8fa8ff]">
                See both sides
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="space-y-5 self-center">
              {[
                { k: "By reach", v: featuredDebate.reachVerdict, strong: false },
                { k: "By verified evidence", v: featuredDebate.evidenceVerdict, strong: true },
              ].map(({ k, v, strong }) => (
                <div key={k}>
                  <div className="flex justify-between text-[12.5px]">
                    <span className={strong ? "font-medium text-[#e6eaf5]" : "text-[#7a86a3]"}>{k}</span>
                    <span className="num text-[#bcc4d8]">
                      {v.bullPct}% bull · {v.bearPct}% bear
                    </span>
                  </div>
                  <div className="mt-2 flex h-1.5 gap-[2px] overflow-hidden rounded-full">
                    <div className={cn("rounded-l-full", strong ? "bg-[#10b981]" : "bg-[#10b981]/40")} style={{ width: `${v.bullPct}%` }} />
                    <div className={cn("rounded-r-full", strong ? "bg-[#f43f5e]" : "bg-[#f43f5e]/40")} style={{ width: `${v.bearPct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Link>
        </section>
      )}
    </div>
  );
}
