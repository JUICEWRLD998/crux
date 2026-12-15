"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ExternalLink,
  RefreshCw,
  Search,
  Sparkles,
} from "lucide-react";
import type { AssetClass } from "@/lib/centaur/types";
import type {
  ConvictionRadarPayload,
  ScoredThesis,
} from "@/lib/crux/conviction";
import type { GraveyardThesisItem } from "@/lib/crux/debate";
import { AiAnalystDrawer, type AiBriefContext } from "./AiAnalystDrawer";
import { ConvictionQuadrant } from "./ConvictionQuadrant";
import {
  QuadrantPill,
  StatusPill,
  formatDateShort,
  formatSigned,
  humanizeTag,
} from "./TerminalPrimitives";

interface ConvictionRadarClientProps {
  initialRadar: ConvictionRadarPayload;
  initialGraveyard: GraveyardThesisItem[];
}

const CLASS_TABS: Array<{ id: AssetClass | "all"; label: string }> = [
  { id: "all", label: "All assets" },
  { id: "crypto", label: "Crypto" },
  { id: "stocks", label: "Stocks" },
  { id: "commodities", label: "Commodities" },
  { id: "indices", label: "Indices" },
  { id: "fx", label: "FX" },
];

type TableFilter = "all" | "hype_trap" | "debates" | "quiet";

export function ConvictionRadarClient({
  initialRadar,
  initialGraveyard,
}: ConvictionRadarClientProps) {
  const [radar, setRadar] = useState<ConvictionRadarPayload>(initialRadar);
  const [assetClass, setAssetClass] = useState<AssetClass | "all">("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const defaultSelected =
    initialRadar.hypeTraps[0] ?? initialRadar.scoredTheses[0] ?? null;
  const [selectedThesis, setSelectedThesis] = useState<ScoredThesis | null>(
    defaultSelected
  );

  const [tableFilter, setTableFilter] = useState<TableFilter>("all");
  const [search, setSearch] = useState("");
  const [aiContext, setAiContext] = useState<AiBriefContext | null>(null);

  async function loadClass(nextClass: AssetClass | "all") {
    setAssetClass(nextClass);
    setLoading(true);
    setError(null);
    try {
      const qs =
        nextClass === "all"
          ? "?limit=18"
          : `?assetClass=${encodeURIComponent(nextClass)}&limit=18`;
      const res = await fetch(`/api/radar${qs}`);
      if (!res.ok) throw new Error(`Radar returned HTTP ${res.status}`);
      const data = (await res.json()) as ConvictionRadarPayload;
      setRadar(data);
      setSelectedThesis(data.hypeTraps[0] ?? data.scoredTheses[0] ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to refresh radar");
    } finally {
      setLoading(false);
    }
  }

  const widestGap = useMemo(() => {
    if (radar.scoredTheses.length === 0) return null;
    return [...radar.scoredTheses].sort(
      (a, b) => a.divergenceDelta - b.divergenceDelta
    )[0]!;
  }, [radar.scoredTheses]);

  const filteredRows = useMemo(() => {
    let rows = radar.scoredTheses;
    if (tableFilter === "hype_trap") {
      rows = rows.filter((r) => r.quadrant === "hype_trap");
    } else if (tableFilter === "debates") {
      rows = rows.filter((r) => r.debate !== null);
    } else if (tableFilter === "quiet") {
      rows = rows.filter(
        (r) =>
          r.quadrant === "quiet_conviction" ||
          r.quadrant === "validated_consensus"
      );
    }
    const q = search.trim().toLowerCase();
    if (q) {
      rows = rows.filter(
        (r) =>
          r.asset.symbol.toLowerCase().includes(q) ||
          r.asset.name.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q)
      );
    }
    return rows;
  }, [radar.scoredTheses, tableFilter, search]);

  const active = selectedThesis ?? radar.scoredTheses[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Page Title & Live One-Line Finding */}
      <div className="flex flex-col gap-4 border-b border-[var(--border)] pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h1 className="text-[26px] font-semibold tracking-tight text-white">
            Conviction radar
          </h1>
          <p className="max-w-3xl text-[14px] text-[var(--muted)]">
            {widestGap ? (
              <>
                <span className="num text-white">{radar.hypeTraps.length}</span>{" "}
                high-reach theses currently read as hype traps;{" "}
                <span className="text-white">
                  {widestGap.asset.symbol} {widestGap.side}
                </span>{" "}
                carries the widest gap (
                <span className="num text-[var(--negative)]">
                  {formatSigned(widestGap.divergenceDelta)} pts
                </span>{" "}
                between Centaur reach and verified skill).
              </>
            ) : (
              "Re-scoring live Centaur theses by verified 30D backer skill and active open holdings instead of follower reach."
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadClass(assetClass)}
            disabled={loading}
            className="term-btn"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>{loading ? "Refreshing" : "Refresh"}</span>
          </button>
          <Link href="/xray" className="term-btn-primary">
            <span>X-Ray a book</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Asset-Class Underline Tabs + Single-Row Signal Strip */}
      <div className="flex flex-col gap-3 border-b border-[var(--border)] sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex items-center gap-5 overflow-x-auto whitespace-nowrap"
          role="tablist"
          aria-label="Asset class filter"
        >
          {CLASS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={assetClass === tab.id}
              data-active={assetClass === tab.id ? "true" : "false"}
              onClick={() => void loadClass(tab.id)}
              className="term-tab shrink-0"
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-5 pb-2 text-[12px] text-[var(--muted)] sm:pb-0">
          <span>
            Smart money <strong className="num font-medium text-white">{radar.signalHighlights.smartMoneyCount}</strong>
          </span>
          <span>
            Crowd fade <strong className="num font-medium text-white">{radar.signalHighlights.crowdFadeCount}</strong>
          </span>
          <span>
            Specialists <strong className="num font-medium text-white">{radar.signalHighlights.specialistIdeasCount}</strong>
          </span>
          <span>
            Active debates <strong className="num font-medium text-white">{radar.activeDebates.length}</strong>
          </span>
        </div>
      </div>

      {error && (
        <div className="rounded border border-[var(--negative)]/40 bg-[var(--pill-negative-bg)] px-4 py-3 text-[13px] text-[var(--pill-negative-ink)]">
          {error} — retry Refresh above or verify your CENTAUR_API_KEY.
        </div>
      )}

      {/* Primary Hero Grid: Quadrant (8 cols) + Live Selected Inspector (4 cols) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <section className="term-card flex flex-col p-5 lg:col-span-8">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-semibold text-white">
                Reach vs. verified evidence
              </h2>
              <p className="text-[12px] text-[var(--muted)]">
                Each point compares Centaur popularity importance against backer 30D win rate, Sharpe, and live holdings.
              </p>
            </div>
            <span className="num text-[12px] text-[var(--muted)]">
              {radar.scoredTheses.length} live theses plotted
            </span>
          </div>

          {radar.scoredTheses.length > 0 ? (
            <ConvictionQuadrant
              theses={radar.scoredTheses}
              selectedId={active?.id ?? null}
              onSelect={setSelectedThesis}
            />
          ) : (
            <div className="flex min-h-[300px] items-center justify-center text-[13px] text-[var(--muted)]">
              No live standard theses found for this asset class right now.
            </div>
          )}
        </section>

        {/* Right Inspector: Selected Narrative Deep-Card */}
        <aside className="term-card flex flex-col justify-between p-5 lg:col-span-4">
          {active ? (
            <>
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="num text-[18px] font-semibold text-white">
                        {active.asset.symbol}
                      </span>
                      <StatusPill
                        tone={active.side === "long" ? "positive" : "negative"}
                      >
                        {active.side === "long" ? "Long" : "Short"}
                      </StatusPill>
                    </div>
                    <p className="text-[12px] text-[var(--muted)]">
                      {active.asset.name}
                    </p>
                  </div>
                  <QuadrantPill quadrant={active.quadrant} />
                </div>

                <div>
                  <h3 className="text-[14px] font-medium leading-snug text-white">
                    {active.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-3 text-[12px] leading-relaxed text-[var(--muted)]">
                    {active.statement}
                  </p>
                </div>

                {/* Hairline-divided 4-metric readout */}
                <div className="grid grid-cols-2 border-y border-[var(--border)] py-3">
                  <div className="border-r border-[var(--border)] pr-3">
                    <div className="text-[12px] text-[var(--muted)]">Reach score</div>
                    <div className="num mt-0.5 text-[20px] font-medium text-white">
                      {active.reachScore.toFixed(1)}
                    </div>
                  </div>
                  <div className="pl-3">
                    <div className="text-[12px] text-[var(--muted)]">Evidence score</div>
                    <div className="num mt-0.5 text-[20px] font-medium text-white">
                      {active.evidenceScore.toFixed(1)}
                    </div>
                  </div>
                  <div className="mt-3 border-r border-[var(--border)] pr-3 pt-3 border-t">
                    <div className="text-[12px] text-[var(--muted)]">Divergence</div>
                    <div
                      className={`num mt-0.5 text-[16px] font-medium ${
                        active.divergenceDelta < -10
                          ? "text-[var(--negative)]"
                          : active.divergenceDelta > 5
                            ? "text-[var(--positive)]"
                            : "text-white"
                      }`}
                    >
                      {formatSigned(active.divergenceDelta, " pts")}
                    </div>
                  </div>
                  <div className="mt-3 pl-3 pt-3 border-t border-[var(--border)]">
                    <div className="text-[12px] text-[var(--muted)]">Active holders</div>
                    <div className="num mt-0.5 text-[16px] font-medium text-white">
                      {active.activeHolderCount}/{active.analyzedBackers}
                      <span className="ml-1 text-[11px] font-normal text-[var(--muted)]">
                        ({active.activeHolderRatioPct}%)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Talk vs. Trade Stacked Ratio Bar */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[12px]">
                    <span className="text-[var(--muted)]">Trade events vs. talk views</span>
                    <span className="num text-white">
                      {active.talkOnlyRatioPct}% talk
                    </span>
                  </div>
                  <div className="flex h-2 w-full overflow-hidden rounded-sm bg-[var(--raised)]">
                    <div
                      style={{ width: `${Math.max(4, 100 - active.talkOnlyRatioPct)}%` }}
                      className="bg-[var(--accent)]"
                      title="Structured trade events"
                    />
                    <div
                      style={{ width: `${active.talkOnlyRatioPct}%` }}
                      className="bg-[#36363d]"
                      title="Talk-only trade views"
                    />
                  </div>
                  <div className="mt-1 flex justify-between text-[11px] text-[var(--muted)] num">
                    <span>{active.supportCounts.tradeEvents} trade events</span>
                    <span>{active.supportCounts.tradeViews} views</span>
                  </div>
                </div>

                {active.wrongIf && (
                  <div className="term-inset p-3">
                    <div className="text-[11px] font-medium text-[var(--warning)]">
                      Falsifiable wrong-if trigger
                    </div>
                    <p className="mt-1 line-clamp-3 text-[12px] leading-relaxed text-[#d6d7dc]">
                      {active.wrongIf}
                    </p>
                  </div>
                )}

                {active.signalTags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {active.signalTags.slice(0, 3).map((tag) => (
                      <StatusPill
                        key={tag}
                        tone={
                          tag.includes("TRAP") || tag.includes("OPPOSED") || tag.includes("FLIP")
                            ? "negative"
                            : tag.includes("ALIGNED") || tag.includes("SPECIALIST") || tag.includes("EARLY")
                              ? "positive"
                              : "warning"
                        }
                      >
                        {humanizeTag(tag)}
                      </StatusPill>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center gap-2 border-t border-[var(--border)] pt-4">
                <Link
                  href={`/debates/${active.id}`}
                  className="term-btn-primary flex-1"
                >
                  <span>Open debate courtroom</span>
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    setAiContext({
                      mode: "debate",
                      thesisId: active.id,
                      title: `${active.asset.symbol} — ${active.title}`,
                    })
                  }
                  className="term-btn"
                  title="Run grounded AI Red-Team memo"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Red-team</span>
                </button>
              </div>
            </>
          ) : (
            <div className="flex h-full items-center justify-center text-[13px] text-[var(--muted)]">
              Select any node on the quadrant to inspect its backing evidence.
            </div>
          )}
        </aside>
      </div>

      {/* Section 2: Narrative Mispricing Table (42px pitch, right-aligned tabular mono, zero zebra) */}
      <section className="term-card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[var(--border)] px-5 py-3.5 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-5">
            <h2 className="text-[16px] font-semibold text-white">
              Live narrative ledger
            </h2>
            <div className="flex items-center gap-4">
              {(
                [
                  ["all", `All (${radar.scoredTheses.length})`],
                  ["hype_trap", `Hype traps (${radar.hypeTraps.length})`],
                  ["debates", `Active debates (${radar.activeDebates.length})`],
                  ["quiet", "Constructive"],
                ] as Array<[TableFilter, string]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  data-active={tableFilter === key ? "true" : "false"}
                  onClick={() => setTableFilter(key)}
                  className="term-tab h-8 text-[12px]"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full md:w-64">
            <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-[var(--muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter ticker or thesis..."
              aria-label="Filter theses by ticker or keyword"
              className="h-8 w-full rounded border border-[var(--border)] bg-[var(--ground)] pr-3 pl-8 text-[12px] text-white placeholder:text-[var(--muted)]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="term-table">
            <thead>
              <tr>
                <th>Asset &amp; narrative</th>
                <th>Quadrant</th>
                <th className="text-right">Reach</th>
                <th className="text-right">Evidence</th>
                <th className="text-right">Gap</th>
                <th className="text-right">Holders</th>
                <th className="text-right">Talk share</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-[var(--muted)]">
                    No theses match the current filter.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const isSel = active?.id === row.id;
                  return (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedThesis(row)}
                      className={`cursor-pointer ${isSel ? "bg-white/[0.03]" : ""}`}
                    >
                      <td className="max-w-[360px]">
                        <div className="flex items-center gap-2">
                          <span className="num font-semibold text-white">
                            {row.asset.symbol}
                          </span>
                          <span className="text-[11px] text-[var(--muted)]">
                            {row.side === "long" ? "Long" : "Short"}
                          </span>
                          {row.debate && (
                            <span className="rounded border border-[var(--border)] px-1.5 py-0.5 text-[11px] text-[#cfd1d6]">
                              Debate
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[13px] text-[var(--muted)]">
                          {row.title}
                        </p>
                      </td>
                      <td>
                        <QuadrantPill quadrant={row.quadrant} />
                      </td>
                      <td className="num text-right text-[#d5d6db]">
                        {row.reachScore.toFixed(1)}
                      </td>
                      <td className="num text-right font-medium text-white">
                        {row.evidenceScore.toFixed(1)}
                      </td>
                      <td
                        className={`num text-right font-medium ${
                          row.divergenceDelta <= -15
                            ? "text-[var(--negative)]"
                            : row.divergenceDelta >= 10
                              ? "text-[var(--positive)]"
                              : "text-[#d5d6db]"
                        }`}
                      >
                        {formatSigned(row.divergenceDelta)}
                      </td>
                      <td className="num text-right text-[#d5d6db]">
                        {row.activeHolderCount}/{row.analyzedBackers}
                      </td>
                      <td className="num text-right text-[var(--muted)]">
                        {row.talkOnlyRatioPct.toFixed(0)}%
                      </td>
                      <td className="text-right">
                        <Link
                          href={`/debates/${row.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent)] hover:underline"
                        >
                          <span>Courtroom</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 3: Thesis Graveyard & Exit Discipline */}
      <section id="graveyard" className="space-y-4 pt-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-[20px] font-medium text-[#cfd1d6]">
              Thesis graveyard
            </h2>
            <p className="text-[13px] text-[var(--muted)]">
              Recently invalidated, played-out, and expired Centaur theses — with live web-check citations and backer exit discipline.
            </p>
          </div>
          <span className="num text-[12px] text-[var(--muted)]">
            Last 30 days · {initialGraveyard.length} tracked endings
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {initialGraveyard.slice(0, 6).map((item) => (
            <article
              key={item.id}
              className="term-card flex flex-col justify-between p-5"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="num text-[15px] font-semibold text-white">
                      {item.asset.symbol}
                    </span>
                    <StatusPill
                      tone={
                        item.status === "invalidated"
                          ? "negative"
                          : item.status === "played_out" || item.status === "target_hit"
                            ? "positive"
                            : "warning"
                      }
                    >
                      {item.status.replace("_", " ")}
                    </StatusPill>
                  </div>
                  <span className="num text-[12px] text-[var(--muted)]">
                    Ended {formatDateShort(item.endedAt)}
                  </span>
                </div>

                <div>
                  <h3 className="text-[14px] font-medium leading-snug text-white">
                    {item.title}
                  </h3>
                  {item.wrongIf && (
                    <p className="mt-1.5 line-clamp-2 text-[12px] text-[var(--muted)]">
                      Wrong-if: {item.wrongIf}
                    </p>
                  )}
                </div>

                {/* Exit Discipline Counters */}
                <div className="grid grid-cols-3 border-y border-[var(--border)] py-2.5 text-[12px]">
                  <div>
                    <div className="text-[var(--muted)]">Cut in time</div>
                    <div className="num mt-0.5 text-[15px] font-medium text-[var(--positive)]">
                      {item.cutBeforeDeathCount}
                    </div>
                  </div>
                  <div className="border-x border-[var(--border)] px-3">
                    <div className="text-[var(--muted)]">Held past end</div>
                    <div
                      className={`num mt-0.5 text-[15px] font-medium ${
                        item.heldPastInvalidationCount > 0
                          ? "text-[var(--negative)]"
                          : "text-white"
                      }`}
                    >
                      {item.heldPastInvalidationCount}
                    </div>
                  </div>
                  <div className="pl-3">
                    <div className="text-[var(--muted)]">Talk only</div>
                    <div className="num mt-0.5 text-[15px] font-medium text-[#cfd1d6]">
                      {item.talkOnlyCount}
                    </div>
                  </div>
                </div>
              </div>

              {/* Verified Web-Check Citations */}
              <div className="mt-3 space-y-1.5">
                {item.citations.length > 0 ? (
                  item.citations.slice(0, 2).map((c) => (
                    <a
                      key={c.url}
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 text-[12px] text-[var(--accent)] hover:underline"
                    >
                      <span className="truncate">{c.title}</span>
                      <span className="flex shrink-0 items-center gap-1 text-[11px] text-[var(--muted)] num">
                        {c.publishedOn || ""}
                        <ExternalLink className="h-3 w-3" />
                      </span>
                    </a>
                  ))
                ) : (
                  <p className="text-[12px] text-[var(--muted)]">
                    Ended via {item.endReason || "silence"} · No external web citations attached.
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      <AiAnalystDrawer
        open={aiContext !== null}
        onClose={() => setAiContext(null)}
        context={aiContext}
      />
    </div>
  );
}
