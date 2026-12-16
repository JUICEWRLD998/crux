"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Crosshair,
  ExternalLink,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import type { CruxDebatePayload } from "@/lib/crux/debate";
import type { ScoredThesis } from "@/lib/crux/conviction";
import { AiAnalystDrawer, type AiBriefContext } from "./AiAnalystDrawer";
import {
  QuadrantPill,
  StatusPill,
  formatDateShort,
  formatSigned,
} from "./TerminalPrimitives";
import { Button, buttonVariants } from "./ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";
import { TabsList, TabsTrigger } from "./ui/tabs";
import { cn } from "@/lib/utils";

function ThesisColumnCard({
  thesis,
  roleLabel,
}: {
  thesis: ScoredThesis;
  roleLabel: string;
}) {
  const isBull = thesis.side === "long";
  return (
    <Card
      className={`flex flex-col justify-between border-t-2 ${
        isBull ? "border-t-emerald-500/80" : "border-t-rose-500/80"
      }`}
    >
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <StatusPill tone={isBull ? "positive" : "negative"}>
              {isBull ? "Bull case (Long)" : "Bear case (Short)"}
            </StatusPill>
            <span className="text-[12px] text-[#a1a1aa]">{roleLabel}</span>
          </div>
          <QuadrantPill quadrant={thesis.quadrant} />
        </div>
        <CardTitle className="pt-1.5 text-[17px] leading-snug">
          {thesis.title}
        </CardTitle>
        <CardDescription className="text-[13.5px] leading-relaxed text-[#a1a1aa]">
          {thesis.statement}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-4 divide-x divide-slate-800 rounded-lg border border-white/[0.07] bg-[#090a0e] py-3 text-center">
          <div>
            <div className="text-[11.5px] text-[#a1a1aa]">Reach</div>
            <div className="num mt-0.5 text-[16px] font-semibold text-[#d4d4d8]">
              {thesis.reachScore.toFixed(1)}
            </div>
          </div>
          <div>
            <div className="text-[11.5px] text-[#a1a1aa]">Evidence</div>
            <div className="num mt-0.5 text-[16px] font-semibold text-white">
              {thesis.evidenceScore.toFixed(1)}
            </div>
          </div>
          <div>
            <div className="text-[11.5px] text-[#a1a1aa]">Holders</div>
            <div className="num mt-0.5 text-[16px] font-semibold text-white">
              {thesis.activeHolderCount}/{thesis.analyzedBackers}
            </div>
          </div>
          <div>
            <div className="text-[11.5px] text-[#a1a1aa]">Talk</div>
            <div className="num mt-0.5 text-[16px] font-semibold text-[#a1a1aa]">
              {thesis.talkOnlyRatioPct.toFixed(0)}%
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          {thesis.mustBeTrue && (
            <div className="rounded-md border border-white/[0.07] border-l-2 border-l-[#34d399]/70 bg-[#090a0e] p-3.5">
              <div className="text-[12px] font-medium text-emerald-300">
                Must be true
              </div>
              <p className="mt-1 text-[13px] leading-relaxed text-[#d4d4d8]">
                {thesis.mustBeTrue}
              </p>
            </div>
          )}
          {thesis.wrongIf && (
            <div className="rounded-md border border-white/[0.07] border-l-2 border-l-[#fb7185]/70 bg-[#090a0e] p-3.5">
              <div className="text-[12px] font-medium text-rose-300">
                Wrong if (invalidation)
              </div>
              <p className="mt-1 text-[13px] leading-relaxed text-[#d4d4d8]">
                {thesis.wrongIf}
              </p>
            </div>
          )}
        </div>
      </CardContent>

      <CardFooter className="justify-between bg-[#090a0e] text-[12px] text-[#71717a] num">
        <span>
          {thesis.supportCounts.voices} voices, {thesis.supportCounts.tradeEvents} events,{" "}
          {thesis.supportCounts.tradeViews} views
        </span>
        <span className="capitalize">{thesis.horizon || "swing"}</span>
      </CardFooter>
    </Card>
  );
}

export function DebateCourtroomClient({
  debate,
}: {
  debate: CruxDebatePayload;
}) {
  const [aiContext, setAiContext] = useState<AiBriefContext | null>(null);
  const [feedbackState, setFeedbackState] = useState<
    "idle" | "sending" | "recorded" | "error"
  >("idle");
  const [feedbackCategory, setFeedbackCategory] = useState<string>("stale");
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [activeBackerTab, setActiveBackerTab] = useState<"primary" | "counter">(
    "primary"
  );

  const primary = debate.primarySide;
  const counter = debate.counterparts[0] ?? null;

  const bullShift =
    Math.round(
      (debate.evidenceVerdict.bullPct - debate.reachVerdict.bullPct) * 10
    ) / 10;

  const visibleBackers =
    activeBackerTab === "counter" && counter
      ? counter.topBackers
      : primary.topBackers;

  async function submitFeedback(rating: "up" | "down") {
    setFeedbackState("sending");
    setFeedbackMessage(null);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          thesisId: primary.id,
          rating,
          ...(rating === "down" ? { category: feedbackCategory } : {}),
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `HTTP ${res.status}`);
      }
      setFeedbackState("recorded");
      setFeedbackMessage(
        rating === "up"
          ? "Positive accuracy signal recorded directly to Centaur."
          : `Flag (${feedbackCategory.replace("_", " ")}) recorded directly to Centaur.`
      );
    } catch (err) {
      setFeedbackState("error");
      setFeedbackMessage(
        err instanceof Error ? err.message : "Failed to submit feedback"
      );
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="space-y-4">
        <Link
          href="/radar"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#a1a1aa] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Conviction Radar</span>
        </Link>

        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusPill tone="cobalt">{debate.asset.assetClass}</StatusPill>
              <span className="num text-[12.5px] text-[#a1a1aa]">
                Thesis #{primary.id}
              </span>
            </div>
            <h1 className="font-display text-[32px] font-semibold leading-[1.08] tracking-[-0.035em] text-[#f4f5f7] sm:text-[34px]">
              {debate.asset.symbol} — {debate.asset.name}
            </h1>
            <p className="max-w-3xl text-[15.5px] leading-snug text-[#d4d4d8]">
              {debate.cruxQuestion || primary.title}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <Link
              href={`/gate?asset=${encodeURIComponent(debate.asset.symbol)}&direction=${primary.side === "short" ? "short" : "long"}`}
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>Run Pre-Trade Gate</span>
            </Link>
            <Button
              type="button"
              onClick={() =>
                setAiContext({
                  mode: "debate",
                  thesisId: primary.id,
                  title: `${debate.asset.symbol} — ${debate.cruxQuestion || primary.title}`,
                })
              }
            >
              <Crosshair className="h-4 w-4" />
              <span>IC Red-Team Brief</span>
            </Button>
          </div>
        </div>
      </section>

      {/* Signature Mirrored Reach vs. Evidence Balance Panel */}
      <Card className="p-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-semibold text-white">
              Popularity reach vs. verified evidence balance
            </h2>
            <p className="mt-0.5 text-[13px] text-[#a1a1aa]">
              Replacing Centaur’s follower reach weighting with verified 30D asset skill and active open holdings.
            </p>
          </div>
          <div>
            {debate.verdictFlipped ? (
              <StatusPill tone="negative">
                Verdict flipped against popularity
              </StatusPill>
            ) : Math.abs(bullShift) >= 12 ? (
              <StatusPill tone="warning">
                {formatSigned(bullShift, "pt")} bull compression under verified skill
              </StatusPill>
            ) : (
              <StatusPill tone="neutral">Reach and evidence aligned</StatusPill>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="rounded-lg border border-white/[0.07] bg-[#090a0e] p-4">
            <div className="mb-2.5 flex items-baseline justify-between text-[13px]">
              <span className="font-medium text-[#d4d4d8]">
                Popularity reach weight
              </span>
              <span className="num font-semibold text-[#e4e4e7]">
                Bull {debate.reachVerdict.bullPct}% / Bear{" "}
                {debate.reachVerdict.bearPct}%
              </span>
            </div>
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-white/[0.07]">
              <div
                style={{ width: `${debate.reachVerdict.bullPct}%` }}
                className="bg-slate-400 transition-all duration-300"
              />
              <div
                style={{ width: `${debate.reachVerdict.bearPct}%` }}
                className="bg-white/[0.12] transition-all duration-300"
              />
            </div>
            <div className="mt-2 flex justify-between text-[11.5px] text-[#71717a]">
              <span>Long reach</span>
              <span>Short reach</span>
            </div>
          </div>

          <div className="rounded-lg border border-[#38bdf8]/35 bg-[#090a0e] p-4">
            <div className="mb-2.5 flex items-baseline justify-between text-[13px]">
              <span className="font-medium text-[#7dd3fc]">
                Verified evidence weight (skill × holdings)
              </span>
              <span className="num font-semibold text-white">
                Bull {debate.evidenceVerdict.bullPct}% / Bear{" "}
                {debate.evidenceVerdict.bearPct}%
              </span>
            </div>
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-white/[0.07]">
              <div
                style={{ width: `${debate.evidenceVerdict.bullPct}%` }}
                className="bg-emerald-400 transition-all duration-300"
              />
              <div
                style={{ width: `${debate.evidenceVerdict.bearPct}%` }}
                className="bg-rose-500 transition-all duration-300"
              />
            </div>
            <div className="mt-2 flex justify-between text-[11.5px] text-[#a1a1aa]">
              <span>Verified long conviction</span>
              <span>Verified short conviction</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Bull vs. Bear Side-by-Side Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ThesisColumnCard thesis={primary} roleLabel="Primary thesis" />

        {counter ? (
          <ThesisColumnCard thesis={counter} roleLabel="Counterpart thesis" />
        ) : (
          <Card className="flex flex-col items-center justify-center p-8 text-center">
            <CardTitle>No active counterpart thesis</CardTitle>
            <CardDescription className="mt-2 max-w-sm">
              Centaur currently has no opposing standard thesis linked to this crux. Monitor the primary wrong-if levels and specialist exits directly.
            </CardDescription>
          </Card>
        )}
      </div>

      {/* Backer Evidence Roster */}
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
          <div>
            <h2 className="text-[16px] font-semibold text-white">
              Backer evidence roster
            </h2>
            <p className="mt-0.5 text-[13px] text-[#a1a1aa]">
              Sorted by evidence weight — separating verified asset winners with live holdings from talk-only accounts.
            </p>
          </div>

          {counter && (
            <TabsList>
              <TabsTrigger
                active={activeBackerTab === "primary"}
                onClick={() => setActiveBackerTab("primary")}
              >
                Primary side ({primary.topBackers.length})
              </TabsTrigger>
              <TabsTrigger
                active={activeBackerTab === "counter"}
                onClick={() => setActiveBackerTab("counter")}
              >
                Counter side ({counter.topBackers.length})
              </TabsTrigger>
            </TabsList>
          )}
        </div>

        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Trader</TableHead>
              <TableHead>Skin in the game</TableHead>
              <TableHead className="text-right">Asset 30D WR</TableHead>
              <TableHead className="text-right">12M 30D WR</TableHead>
              <TableHead className="text-right">30D Sharpe</TableHead>
              <TableHead className="text-right">Reach wt</TableHead>
              <TableHead className="text-right">Evidence wt</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleBackers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-[#a1a1aa]">
                  No visible backers on this side.
                </TableCell>
              </TableRow>
            ) : (
              visibleBackers.map((b) => (
                <TableRow key={b.traderId}>
                  <TableCell className="font-semibold text-white">
                    {b.traderName}
                  </TableCell>
                  <TableCell>
                    {b.holdingStatus === "aligned_holding" ? (
                      <StatusPill tone="positive">
                        Active holding
                        {b.holdingReturnPct != null
                          ? ` (${formatSigned(b.holdingReturnPct, "%")})`
                          : ""}
                      </StatusPill>
                    ) : b.holdingStatus === "flipped_side" ? (
                      <StatusPill tone="negative">Flipped side</StatusPill>
                    ) : (
                      <StatusPill tone="neutral">Talk only (no pos)</StatusPill>
                    )}
                  </TableCell>
                  <TableCell className="num text-right font-medium text-white">
                    {b.assetSpecificWinRate30dPct != null
                      ? `${b.assetSpecificWinRate30dPct.toFixed(0)}% (${b.assetSpecificScored30d})`
                      : "—"}
                  </TableCell>
                  <TableCell className="num text-right text-[#d4d4d8]">
                    {b.winRate30dPct != null
                      ? `${b.winRate30dPct.toFixed(0)}% (${b.scoredPositions30d})`
                      : "—"}
                  </TableCell>
                  <TableCell className="num text-right text-[#d4d4d8]">
                    {b.sharpe30d != null ? b.sharpe30d.toFixed(2) : "—"}
                  </TableCell>
                  <TableCell className="num text-right text-[#71717a]">
                    {b.reachWeight.toFixed(2)}
                  </TableCell>
                  <TableCell className="num text-right font-semibold text-[#38bdf8]">
                    {b.evidenceWeight.toFixed(3)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Bottom 2-Col Row: Tripwires + Web Check + Feedback | Original Source Evidence */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="flex flex-col justify-between">
          <div>
            <CardHeader>
              <CardTitle>Falsifiable tripwires and web reality check</CardTitle>
              <CardDescription>
                Extracted stop levels, catalyst expiries, and Centaur’s latest automated web verification.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              {debate.tripwires.length > 0 ? (
                <ul className="space-y-2.5">
                  {debate.tripwires.map((tw, idx) => (
                    <li
                      key={`${tw.kind}-${idx}`}
                      className="flex items-start justify-between gap-3 rounded-lg border border-white/[0.07] bg-[#090a0e] p-3.5 text-[13px]"
                    >
                      <div className="space-y-0.5">
                        <div className="font-semibold text-[#f4f5f7]">
                          {tw.label}
                        </div>
                        {tw.text && (
                          <p className="text-[#a1a1aa]">{tw.text}</p>
                        )}
                        {tw.traderName && (
                          <p className="text-[11.5px] text-[#71717a]">
                            Source: {tw.traderName}
                          </p>
                        )}
                      </div>
                      {tw.level != null && (
                        <span className="num shrink-0 font-semibold text-amber-400">
                          {tw.level}
                        </span>
                      )}
                      {tw.expiresAt && (
                        <span className="num shrink-0 text-[12px] text-[#a1a1aa]">
                          {formatDateShort(tw.expiresAt)}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[13px] text-[#a1a1aa]">
                  No explicit numeric stop or expiry levels extracted yet.
                </p>
              )}

              {debate.contextNote && (
                <div className="space-y-2.5 rounded-lg border border-white/[0.07] bg-[#090a0e] p-4">
                  <div className="flex items-center justify-between text-[12px] text-[#a1a1aa]">
                    <span>Latest Centaur web check (untrusted third-party text)</span>
                    <span className="num text-[#71717a]">
                      {formatDateShort(debate.contextNote.checkedAt)}
                    </span>
                  </div>
                  <p className="text-[13px] leading-relaxed text-[#d4d4d8]">
                    {debate.contextNote.text}
                  </p>
                  {debate.contextNote.citations.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {debate.contextNote.citations.slice(0, 3).map((c) => (
                        <a
                          key={c.url}
                          href={c.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-2 text-[12.5px] font-medium text-[#38bdf8] hover:text-[#7dd3fc] hover:underline"
                        >
                          <span className="truncate">{c.title}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {debate.polymarketMatches.length > 0 && (
                <div className="space-y-2 rounded-lg border border-[#38bdf8]/30 bg-[#38bdf8]/[0.07] p-3.5">
                  <div className="text-[12px] font-medium text-[#7dd3fc]">
                    Live Polymarket catalyst pricing
                  </div>
                  {debate.polymarketMatches.map((pm) => (
                    <a
                      key={pm.eventId}
                      href={pm.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 text-[13px] font-medium text-[#f4f5f7] hover:underline"
                    >
                      <span className="truncate">{pm.marketQuestion}</span>
                      <span className="num shrink-0 font-semibold text-[#7dd3fc]">
                        {pm.yesProbabilityPct != null
                          ? `${pm.yesProbabilityPct}% Yes`
                          : "Live"}
                      </span>
                    </a>
                  ))}
                </div>
              )}
            </CardContent>
          </div>

          <CardFooter className="flex-col items-stretch gap-2.5 bg-[#090a0e]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[13px] font-semibold text-[#f4f5f7]">
                  Rate this thesis on Centaur
                </div>
                <p className="text-[11.5px] text-[#71717a]">
                  Writes directly to Centaur via POST /v2/thesis-feedback.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Issue category for negative feedback"
                  value={feedbackCategory}
                  onChange={(e) => setFeedbackCategory(e.target.value)}
                  className="h-8 rounded-lg border border-white/[0.07] bg-[#090a0e] px-2.5 text-[12px] text-[#d4d4d8]"
                >
                  <option value="stale">Stale</option>
                  <option value="wrong_side">Wrong side</option>
                  <option value="wrong_merge">Wrong merge</option>
                  <option value="off_topic">Off topic</option>
                  <option value="other">Other</option>
                </select>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={feedbackState === "sending"}
                  onClick={() => void submitFeedback("up")}
                  aria-label="Rate thesis accurate"
                >
                  <ThumbsUp className="h-3.5 w-3.5 text-emerald-400" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={feedbackState === "sending"}
                  onClick={() => void submitFeedback("down")}
                  aria-label="Flag thesis issue"
                >
                  <ThumbsDown className="h-3.5 w-3.5 text-rose-400" />
                </Button>
              </div>
            </div>
            {feedbackMessage && (
              <p
                className={`flex items-center gap-1.5 text-[12.5px] font-medium ${
                  feedbackState === "error"
                    ? "text-rose-400"
                    : "text-emerald-400"
                }`}
              >
                {feedbackState === "recorded" && <Check className="h-3.5 w-3.5" />}
                <span>{feedbackMessage}</span>
              </p>
            )}
          </CardFooter>
        </Card>

        {/* Hydrated Sanitized Source Evidence */}
        <Card className="flex flex-col">
          <CardHeader className="flex-row items-baseline justify-between space-y-0">
            <div>
              <CardTitle>Original source evidence</CardTitle>
              <CardDescription>
                Sanitized live X and Telegram posts backing this debate.
              </CardDescription>
            </div>
            <span className="num text-[12px] text-[#71717a]">
              {debate.sourcePosts.length} posts
            </span>
          </CardHeader>

          <CardContent className="flex-1">
            {debate.sourcePosts.length === 0 ? (
              <div className="flex h-48 items-center justify-center text-[13px] text-[#a1a1aa]">
                No public source messages available to display for this debate.
              </div>
            ) : (
              <div
                className="space-y-3 overflow-y-auto pr-1"
                style={{ maxHeight: 560 }}
              >
                {debate.sourcePosts.map((sp) => (
                  <article
                    key={sp.messageId}
                    className="space-y-2 rounded-lg border border-white/[0.07] bg-[#090a0e] p-4"
                  >
                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#f4f5f7]">
                          {sp.traderName}
                        </span>
                        {sp.handle && (
                          <span className="text-[#a1a1aa]">@{sp.handle}</span>
                        )}
                        {sp.audienceCount != null && (
                          <span className="num text-[11.5px] text-[#71717a]">
                            {sp.audienceCount.toLocaleString()} followers
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11.5px] text-[#71717a] num">
                        <span>{formatDateShort(sp.writtenAt)}</span>
                        {sp.postUrl && (
                          <a
                            href={sp.postUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open original post by ${sp.traderName}`}
                            className="text-[#38bdf8] hover:text-[#7dd3fc]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                    <div
                      className="centaur-source-html whitespace-pre-wrap text-[13px] leading-relaxed text-[#d4d4d8]"
                      dangerouslySetInnerHTML={{ __html: sp.safeHtml }}
                    />
                  </article>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <AiAnalystDrawer
        open={aiContext !== null}
        onClose={() => setAiContext(null)}
        context={aiContext}
      />
    </div>
  );
}
