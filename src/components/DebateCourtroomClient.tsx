"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ExternalLink,
  ShieldCheck,
  Sparkles,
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

function ThesisColumnCard({
  thesis,
  roleLabel,
}: {
  thesis: ScoredThesis;
  roleLabel: string;
}) {
  return (
    <article className="term-card flex flex-col justify-between p-5">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <StatusPill tone={thesis.side === "long" ? "positive" : "negative"}>
              {thesis.side === "long" ? "Bull case (Long)" : "Bear case (Short)"}
            </StatusPill>
            <span className="text-[12px] text-[var(--muted)]">{roleLabel}</span>
          </div>
          <QuadrantPill quadrant={thesis.quadrant} />
        </div>

        <div>
          <h2 className="text-[16px] font-semibold leading-snug text-white">
            {thesis.title}
          </h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--muted)]">
            {thesis.statement}
          </p>
        </div>

        <div className="grid grid-cols-4 border-y border-[var(--border)] py-3 text-[12px]">
          <div>
            <div className="text-[var(--muted)]">Reach</div>
            <div className="num mt-0.5 text-[16px] font-medium text-white">
              {thesis.reachScore.toFixed(1)}
            </div>
          </div>
          <div className="border-l border-[var(--border)] pl-3">
            <div className="text-[var(--muted)]">Evidence</div>
            <div className="num mt-0.5 text-[16px] font-medium text-white">
              {thesis.evidenceScore.toFixed(1)}
            </div>
          </div>
          <div className="border-l border-[var(--border)] pl-3">
            <div className="text-[var(--muted)]">Holders</div>
            <div className="num mt-0.5 text-[16px] font-medium text-white">
              {thesis.activeHolderCount}/{thesis.analyzedBackers}
            </div>
          </div>
          <div className="border-l border-[var(--border)] pl-3">
            <div className="text-[var(--muted)]">Talk share</div>
            <div className="num mt-0.5 text-[16px] font-medium text-[#cfd1d6]">
              {thesis.talkOnlyRatioPct.toFixed(0)}%
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          {thesis.mustBeTrue && (
            <div className="term-inset p-3">
              <div className="text-[11px] font-medium text-[var(--positive)]">
                Must be true
              </div>
              <p className="mt-1 text-[12px] leading-relaxed text-[#e2e3e7]">
                {thesis.mustBeTrue}
              </p>
            </div>
          )}
          {thesis.wrongIf && (
            <div className="term-inset p-3">
              <div className="text-[11px] font-medium text-[var(--negative)]">
                Wrong if (invalidation)
              </div>
              <p className="mt-1 text-[12px] leading-relaxed text-[#e2e3e7]">
                {thesis.wrongIf}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[var(--rule)] pt-3 text-[12px] text-[var(--muted)] num">
        <span>
          {thesis.supportCounts.voices} voices · {thesis.supportCounts.tradeEvents} events ·{" "}
          {thesis.supportCounts.tradeViews} views
        </span>
        <span>{thesis.horizon || "swing"}</span>
      </div>
    </article>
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
  const [feedbackCategory, setFeedbackCategory] = useState<string>("other");
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [activeBackerTab, setActiveBackerTab] = useState<"primary" | "counter">(
    "primary"
  );

  const primary = debate.primarySide;
  const counter = debate.counterparts[0] ?? null;

  const bullShift =
    Math.round((debate.evidenceVerdict.bullPct - debate.reachVerdict.bullPct) * 10) /
    10;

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
    <div className="space-y-6">
      {/* Breadcrumb + Object Header */}
      <div className="space-y-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[12px] text-[var(--muted)] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to conviction radar</span>
        </Link>

        <div className="term-card flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="num text-[14px] font-semibold text-white">
                {debate.asset.symbol}
              </span>
              <span className="text-[13px] text-[var(--muted)]">
                {debate.asset.name}
              </span>
              <StatusPill tone="neutral">{debate.asset.assetClass}</StatusPill>
              <span className="num text-[12px] text-[var(--muted)]">
                Thesis #{primary.id}
              </span>
            </div>
            <h1 className="text-[22px] font-semibold leading-snug tracking-tight text-white">
              {debate.cruxQuestion || primary.title}
            </h1>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <Link
              href={`/gate?asset=${encodeURIComponent(debate.asset.symbol)}&direction=${primary.side === "short" ? "short" : "long"}`}
              className="term-btn"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--positive)]" />
              <span>Run trade gate</span>
            </Link>
            <button
              type="button"
              onClick={() =>
                setAiContext({
                  mode: "debate",
                  thesisId: primary.id,
                  title: `${debate.asset.symbol} — ${debate.cruxQuestion || primary.title}`,
                })
              }
              className="term-btn-primary"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Red-team brief</span>
            </button>
          </div>
        </div>
      </div>

      {/* Signature Element: Reach vs. Verified Evidence Mirrored Balance Meter */}
      <section className="term-card p-5">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-[16px] font-semibold text-white">
              Popularity reach vs. verified evidence balance
            </h2>
            <p className="text-[12px] text-[var(--muted)]">
              Comparing Centaur’s default reach-weighted balance against backer 30D skill and real open holdings.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {debate.verdictFlipped ? (
              <StatusPill tone="negative">
                Verdict flipped against popularity
              </StatusPill>
            ) : Math.abs(bullShift) >= 12 ? (
              <StatusPill tone="warning">
                {formatSigned(bullShift, "pt")} bull shift under verified skill
              </StatusPill>
            ) : (
              <StatusPill tone="neutral">Reach and evidence aligned</StatusPill>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Bar 1: Reach */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between text-[12px]">
              <span className="font-medium text-[#d5d6db]">
                Popularity reach weight
              </span>
              <span className="num text-[var(--muted)]">
                Bull {debate.reachVerdict.bullPct}% / Bear{" "}
                {debate.reachVerdict.bearPct}%
              </span>
            </div>
            <div className="flex h-3 w-full overflow-hidden rounded-sm bg-[var(--raised)]">
              <div
                style={{ width: `${debate.reachVerdict.bullPct}%` }}
                className="bg-[#4f515a] transition-all duration-300"
              />
              <div
                style={{ width: `${debate.reachVerdict.bearPct}%` }}
                className="bg-[#2c2d33] transition-all duration-300"
              />
            </div>
            <div className="flex justify-between text-[11px] text-[var(--muted)]">
              <span>Long reach</span>
              <span>Short reach</span>
            </div>
          </div>

          {/* Bar 2: Evidence */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between text-[12px]">
              <span className="font-medium text-white">
                Verified evidence weight (skill × holdings)
              </span>
              <span className="num text-white">
                Bull {debate.evidenceVerdict.bullPct}% / Bear{" "}
                {debate.evidenceVerdict.bearPct}%
              </span>
            </div>
            <div className="flex h-3 w-full overflow-hidden rounded-sm bg-[var(--raised)]">
              <div
                style={{ width: `${debate.evidenceVerdict.bullPct}%` }}
                className="bg-[var(--positive)] transition-all duration-300"
              />
              <div
                style={{ width: `${debate.evidenceVerdict.bearPct}%` }}
                className="bg-[var(--negative)] transition-all duration-300"
              />
            </div>
            <div className="flex justify-between text-[11px] text-[var(--muted)]">
              <span>Long verified evidence</span>
              <span>Short verified evidence</span>
            </div>
          </div>
        </div>
      </section>

      {/* Side-by-Side Bull vs Bear Thesis Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ThesisColumnCard thesis={primary} roleLabel="Primary thesis" />

        {counter ? (
          <ThesisColumnCard thesis={counter} roleLabel="Counterpart thesis" />
        ) : (
          <div className="term-card flex flex-col justify-center p-6 text-center">
            <p className="text-[14px] font-medium text-white">
              No active counterpart thesis
            </p>
            <p className="mx-auto mt-1.5 max-w-sm text-[12px] text-[var(--muted)]">
              Centaur currently has no opposing standard thesis linked to this crux. Monitor the primary wrong-if levels and specialist exits directly.
            </p>
          </div>
        )}
      </div>

      {/* Backer Evidence Roster Table */}
      <section className="term-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-3.5">
          <div>
            <h2 className="text-[16px] font-semibold text-white">
              Backer evidence roster
            </h2>
            <p className="text-[12px] text-[var(--muted)]">
              Sorted by CRUX evidence weight — exposing high-reach talkers with no position alongside verified asset winners.
            </p>
          </div>

          {counter && (
            <div className="flex items-center gap-4">
              <button
                type="button"
                data-active={activeBackerTab === "primary" ? "true" : "false"}
                onClick={() => setActiveBackerTab("primary")}
                className="term-tab h-8 text-[12px]"
              >
                Primary side ({primary.topBackers.length})
              </button>
              <button
                type="button"
                data-active={activeBackerTab === "counter" ? "true" : "false"}
                onClick={() => setActiveBackerTab("counter")}
                className="term-tab h-8 text-[12px]"
              >
                Counter side ({counter.topBackers.length})
              </button>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="term-table">
            <thead>
              <tr>
                <th>Trader</th>
                <th>Skin in the game</th>
                <th className="text-right">Asset 30D WR</th>
                <th className="text-right">12M 30D WR</th>
                <th className="text-right">30D Sharpe</th>
                <th className="text-right">Reach wt</th>
                <th className="text-right">Evidence wt</th>
              </tr>
            </thead>
            <tbody>
              {visibleBackers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-[var(--muted)]">
                    No visible backers on this side.
                  </td>
                </tr>
              ) : (
                visibleBackers.map((b) => (
                  <tr key={b.traderId}>
                    <td className="font-medium text-white">{b.traderName}</td>
                    <td>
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
                    </td>
                    <td className="num text-right text-white">
                      {b.assetSpecificWinRate30dPct != null
                        ? `${b.assetSpecificWinRate30dPct.toFixed(0)}% (${b.assetSpecificScored30d})`
                        : "—"}
                    </td>
                    <td className="num text-right text-[#d5d6db]">
                      {b.winRate30dPct != null
                        ? `${b.winRate30dPct.toFixed(0)}% (${b.scoredPositions30d})`
                        : "—"}
                    </td>
                    <td className="num text-right text-[#d5d6db]">
                      {b.sharpe30d != null ? b.sharpe30d.toFixed(2) : "—"}
                    </td>
                    <td className="num text-right text-[var(--muted)]">
                      {b.reachWeight.toFixed(2)}
                    </td>
                    <td className="num text-right font-semibold text-white">
                      {b.evidenceWeight.toFixed(3)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom 2-Column Row: Invalidation + Web Check + Feedback (6) | Sanitized Source Posts (6) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="term-card flex flex-col justify-between gap-5 p-5">
          <div className="space-y-4">
            <h2 className="text-[16px] font-semibold text-white">
              Falsifiable tripwires &amp; web reality check
            </h2>

            {debate.tripwires.length > 0 ? (
              <ul className="space-y-2">
                {debate.tripwires.map((tw, idx) => (
                  <li
                    key={`${tw.kind}-${idx}`}
                    className="term-inset flex items-start justify-between gap-3 p-3 text-[12px]"
                  >
                    <div className="space-y-0.5">
                      <div className="font-medium text-white">{tw.label}</div>
                      {tw.text && (
                        <p className="text-[var(--muted)]">{tw.text}</p>
                      )}
                      {tw.traderName && (
                        <p className="text-[11px] text-[var(--muted)]">
                          Source: {tw.traderName}
                        </p>
                      )}
                    </div>
                    {tw.level != null && (
                      <span className="num shrink-0 font-semibold text-[var(--warning)]">
                        {tw.level}
                      </span>
                    )}
                    {tw.expiresAt && (
                      <span className="num shrink-0 text-[var(--muted)]">
                        {formatDateShort(tw.expiresAt)}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[12px] text-[var(--muted)]">
                No explicit numeric stop or expiry levels extracted on this thesis yet.
              </p>
            )}

            {/* Live Centaur Web ContextNote (explicitly marked untrusted web text per docs) */}
            {debate.contextNote && (
              <div className="term-inset space-y-2 p-3.5">
                <div className="flex items-center justify-between text-[11px] text-[var(--muted)]">
                  <span>Latest Centaur web check (untrusted third-party web text)</span>
                  <span className="num">
                    Checked {formatDateShort(debate.contextNote.checkedAt)}
                  </span>
                </div>
                <p className="text-[12px] leading-relaxed text-[#e2e3e7]">
                  {debate.contextNote.text}
                </p>
                {debate.contextNote.citations.length > 0 && (
                  <div className="space-y-1 pt-1">
                    {debate.contextNote.citations.slice(0, 3).map((c) => (
                      <a
                        key={c.url}
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-2 text-[12px] text-[var(--accent)] hover:underline"
                      >
                        <span className="truncate">{c.title}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Optional Polymarket Live Catalyst Match */}
            {debate.polymarketMatches.length > 0 && (
              <div className="term-inset space-y-2 p-3.5">
                <div className="text-[11px] font-medium text-[var(--accent)]">
                  Live Polymarket catalyst pricing
                </div>
                {debate.polymarketMatches.map((pm) => (
                  <a
                    key={pm.eventId}
                    href={pm.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 text-[12px] hover:underline"
                  >
                    <span className="truncate text-white">{pm.marketQuestion}</span>
                    <span className="num shrink-0 font-semibold text-[var(--accent)]">
                      {pm.yesProbabilityPct != null
                        ? `${pm.yesProbabilityPct}% Yes`
                        : "Live"}
                    </span>
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Native Centaur POST /v2/thesis-feedback Write-Back */}
          <div className="border-t border-[var(--border)] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[12px] font-medium text-white">
                  Rate this thesis on Centaur
                </div>
                <p className="text-[11px] text-[var(--muted)]">
                  Writes directly to Centaur via POST /v2/thesis-feedback.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Issue category for negative feedback"
                  value={feedbackCategory}
                  onChange={(e) => setFeedbackCategory(e.target.value)}
                  className="h-8 rounded border border-[var(--border)] bg-[var(--ground)] px-2 text-[12px] text-[#d5d6db]"
                >
                  <option value="stale">Stale</option>
                  <option value="wrong_side">Wrong side</option>
                  <option value="wrong_merge">Wrong merge</option>
                  <option value="off_topic">Off topic</option>
                  <option value="other">Other</option>
                </select>
                <button
                  type="button"
                  disabled={feedbackState === "sending"}
                  onClick={() => void submitFeedback("up")}
                  aria-label="Rate thesis accurate"
                  className="term-btn h-8 px-2.5"
                >
                  <ThumbsUp className="h-3.5 w-3.5 text-[var(--positive)]" />
                </button>
                <button
                  type="button"
                  disabled={feedbackState === "sending"}
                  onClick={() => void submitFeedback("down")}
                  aria-label="Flag thesis issue"
                  className="term-btn h-8 px-2.5"
                >
                  <ThumbsDown className="h-3.5 w-3.5 text-[var(--negative)]" />
                </button>
              </div>
            </div>
            {feedbackMessage && (
              <p
                className={`mt-2 flex items-center gap-1.5 text-[12px] ${
                  feedbackState === "error"
                    ? "text-[var(--negative)]"
                    : "text-[var(--positive)]"
                }`}
              >
                {feedbackState === "recorded" && <Check className="h-3.5 w-3.5" />}
                <span>{feedbackMessage}</span>
              </p>
            )}
          </div>
        </section>

        {/* Hydrated Sanitized Original Source Evidence */}
        <section className="term-card flex flex-col p-5">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2 className="text-[16px] font-semibold text-white">
              Original source evidence
            </h2>
            <span className="num text-[12px] text-[var(--muted)]">
              {debate.sourcePosts.length} hydrated posts
            </span>
          </div>

          {debate.sourcePosts.length === 0 ? (
            <div className="flex flex-1 items-center justify-center py-8 text-[12px] text-[var(--muted)]">
              No public source messages available to display for this debate.
            </div>
          ) : (
            <div className="space-y-3 overflow-y-auto pr-1" style={{ maxHeight: 540 }}>
              {debate.sourcePosts.map((sp) => (
                <article
                  key={sp.messageId}
                  className="term-inset space-y-2 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-white">
                        {sp.traderName}
                      </span>
                      {sp.handle && (
                        <span className="text-[var(--muted)]">@{sp.handle}</span>
                      )}
                      {sp.audienceCount != null && (
                        <span className="num text-[11px] text-[var(--muted)]">
                          {sp.audienceCount.toLocaleString()} followers
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-[var(--muted)] num">
                      <span>{formatDateShort(sp.writtenAt)}</span>
                      {sp.postUrl && (
                        <a
                          href={sp.postUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open original post by ${sp.traderName}`}
                          className="text-[var(--accent)] hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                  <div
                    className="centaur-source-html whitespace-pre-wrap text-[12px] leading-relaxed text-[#d9dbe0]"
                    dangerouslySetInnerHTML={{ __html: sp.safeHtml }}
                  />
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      <AiAnalystDrawer
        open={aiContext !== null}
        onClose={() => setAiContext(null)}
        context={aiContext}
      />
    </div>
  );
}
