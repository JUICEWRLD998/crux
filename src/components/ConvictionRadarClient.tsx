"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Crosshair,
  ExternalLink,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react";
import type { AssetClass } from "@/lib/centaur/types";
import type {
  ConvictionRadarPayload,
  ScoredThesis,
} from "@/lib/crux/conviction";
import type { GraveyardThesisItem } from "@/lib/crux/debate";
import { AiAnalystDrawer, type AiBriefContext } from "./AiAnalystDrawer";
import { CountUp } from "./CountUp";
import { ReachEvidenceScatter, ScatterLegend } from "./ReachEvidenceScatter";
import { GapBar, GapLegend, gapTone } from "./GapBar";
import {
  QuadrantPill,
  SideTag,
  StatusPill,
  formatDateShort,
  formatSigned,
  humanizeTag,
} from "./TerminalPrimitives";
import { Button, buttonVariants } from "./ui/button";
import { Input } from "./ui/input";
import { PageHeader, Segmented, Stat, StatStrip } from "./ui/page";
import { cn } from "@/lib/utils";

interface ConvictionRadarClientProps {
  initialRadar: ConvictionRadarPayload;
  initialGraveyard: GraveyardThesisItem[];
}

const CLASS_OPTIONS: Array<{ value: AssetClass | "all"; label: string }> = [
  { value: "all", label: "All" },
  { value: "crypto", label: "Crypto" },
  { value: "stocks", label: "Stocks" },
  { value: "commodities", label: "Commodities" },
  { value: "indices", label: "Indices" },
  { value: "fx", label: "FX" },
];

type RowFilter = "all" | "hype_trap" | "debates" | "quiet";
type View = "live" | "graveyard";

export function ConvictionRadarClient({
  initialRadar,
  initialGraveyard,
}: ConvictionRadarClientProps) {
  const [radar, setRadar] = useState<ConvictionRadarPayload>(initialRadar);
  const [assetClass, setAssetClass] = useState<AssetClass | "all">("all");
  const [view, setView] = useState<View>("live");
  const [layout, setLayout] = useState<"list" | "map">("map");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(
    initialRadar.hypeTraps[0]?.id ?? initialRadar.scoredTheses[0]?.id ?? null
  );
  const [rowFilter, setRowFilter] = useState<RowFilter>("all");
  const [search, setSearch] = useState("");
  const [aiContext, setAiContext] = useState<AiBriefContext | null>(null);
  const dossierRef = useRef<HTMLElement | null>(null);

  function selectRow(id: number) {
    setSelectedId(id);
    // Below xl the dossier sits under the list: bring it into view on tap.
    if (typeof window !== "undefined" && window.innerWidth < 1280) {
      requestAnimationFrame(() =>
        dossierRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
      );
    }
  }

  useEffect(() => {
    if (window.location.hash === "#graveyard") setView("graveyard");
  }, []);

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
      setSelectedId(data.hypeTraps[0]?.id ?? data.scoredTheses[0]?.id ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to refresh radar");
    } finally {
      setLoading(false);
    }
  }

  const rows = useMemo(() => {
    let list = [...radar.scoredTheses].sort(
      (a, b) => a.divergenceDelta - b.divergenceDelta
    );
    if (rowFilter === "hype_trap") list = list.filter((r) => r.quadrant === "hype_trap");
    else if (rowFilter === "debates") list = list.filter((r) => r.debate !== null);
    else if (rowFilter === "quiet")
      list = list.filter(
        (r) => r.quadrant === "quiet_conviction" || r.quadrant === "validated_consensus"
      );
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (r) =>
          r.asset.symbol.toLowerCase().includes(q) ||
          r.asset.name.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q)
      );
    }
    return list;
  }, [radar.scoredTheses, rowFilter, search]);

  const active =
    radar.scoredTheses.find((t) => t.id === selectedId) ?? rows[0] ?? null;

  const widest = useMemo(
    () =>
      [...radar.scoredTheses].sort((a, b) => a.divergenceDelta - b.divergenceDelta)[0] ??
      null,
    [radar.scoredTheses]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Conviction Radar"
        description={
          widest ? (
            <>
              Widest gap now:{" "}
              <span className="font-medium text-[#e6eaf5]">
                {widest.asset.symbol} {widest.side}
              </span>{" "}
              at{" "}
              <span className="num text-[#fb7185]">
                {formatSigned(widest.divergenceDelta)}
              </span>
              .
            </>
          ) : (
            "Live Centaur theses, re-scored by who actually holds the trade."
          )
        }
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadClass(assetClass)}
              disabled={loading}
              aria-label="Refresh radar"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
              {loading ? "Refreshing" : "Refresh"}
            </Button>
            <Link
              href={
                active
                  ? `/gate?asset=${encodeURIComponent(active.asset.symbol)}&direction=${active.side === "short" ? "short" : "long"}`
                  : "/gate"
              }
              className={buttonVariants({ variant: "default", size: "sm" })}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Gate a trade
            </Link>
          </>
        }
      />

      <StatStrip>
        <Stat label="Hype traps" value={<CountUp value={radar.hypeTraps.length} />} tone="neg" />
        <Stat label="Quiet conviction" value={<CountUp value={radar.quietConviction.length} />} tone="pos" />
        <Stat label="Live debates" value={<CountUp value={radar.activeDebates.length} />} />
        <Stat label="Crowd-fade signals" value={<CountUp value={radar.signalHighlights.crowdFadeCount} />} tone="muted" />
      </StatStrip>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented<View>
            value={view}
            onChange={setView}
            options={[
              { value: "live", label: `Live theses` },
              { value: "graveyard", label: `Graveyard` },
            ]}
          />
          {view === "live" && (
            <div className="scroll-quiet max-w-full overflow-x-auto">
              <Segmented<AssetClass | "all">
                value={assetClass}
                onChange={(v) => void loadClass(v)}
                options={CLASS_OPTIONS}
              />
            </div>
          )}
        </div>
        {view === "live" && (
          <div className="relative w-full lg:w-60">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#7a86a3]" />
            <Input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by ticker or thesis"
              aria-label="Filter theses by ticker or keyword"
              className="h-8 pl-8 text-[13px]"
            />
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-[10px] border border-[#fb7185]/25 bg-[#fb7185]/[0.06] px-4 py-3 text-[13px] text-[#fda4af]">
          {error}. Try Refresh, or check CENTAUR_API_KEY.
        </div>
      )}

      {view === "graveyard" ? (
        <Graveyard items={initialGraveyard} />
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
          {/* Ledger */}
          <section className="min-w-0 overflow-hidden rounded-[10px] border border-white/[0.07] bg-[#0d1220]">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-2.5">
              <div className="flex items-center gap-1">
                {(
                  [
                    ["all", "All", radar.scoredTheses.length],
                    ["hype_trap", "Hype traps", radar.hypeTraps.length],
                    ["debates", "Debates", radar.activeDebates.length],
                    ["quiet", "Constructive", null],
                  ] as Array<[RowFilter, string, number | null]>
                ).map(([key, label, count]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setRowFilter(key)}
                    className={cn(
                      "flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 text-[12.5px] font-medium transition-colors",
                      rowFilter === key
                        ? "bg-white/[0.06] text-[#e6eaf5]"
                        : "text-[#7a86a3] hover:text-[#bcc4d8]"
                    )}
                  >
                    {label}
                    {count !== null && (
                      <span className="num text-[11px] text-[#7a86a3]">{count}</span>
                    )}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3">
                {layout === "map" ? <ScatterLegend className="hidden md:flex" /> : <GapLegend className="hidden md:flex" />}
                <Segmented<"list" | "map">
                  value={layout}
                  onChange={setLayout}
                  options={[
                    { value: "map", label: "Chart" },
                    { value: "list", label: "List" },
                  ]}
                />
              </div>
            </header>

            {layout === "map" ? (
              <div className="px-3 pt-4 pb-3">
                <ReachEvidenceScatter
                  theses={rows}
                  height={640}
                  labelTop={5}
                  selectedId={active?.id ?? null}
                  onSelect={(t) => selectRow(t.id)}
                />
              </div>
            ) : (
              <>
                <div className="hidden grid-cols-[minmax(0,1fr)_200px_64px_56px_20px] items-center gap-4 border-b border-white/[0.05] px-4 py-2 text-[11.5px] font-medium text-[#7a86a3] md:grid">
                  <span>Thesis</span>
                  <span className="flex justify-between">
                    <span>Reach vs. evidence</span>
                    <span className="num">0–100</span>
                  </span>
                  <span className="text-right">Gap</span>
                  <span className="text-right">Holders</span>
                  <span />
                </div>
                {rows.length === 0 ? (
                  <div className="px-4 py-14 text-center text-[13px] text-[#7a86a3]">
                    No live theses match this filter.
                  </div>
                ) : (
                  <ul className="divide-y divide-white/[0.05]">
                    {rows.map((row) => {
                      const isSel = active?.id === row.id;
                      return (
                        <li key={row.id}>
                          <button
                            type="button"
                            onClick={() => selectRow(row.id)}
                            aria-pressed={isSel}
                            className={cn(
                              "relative grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-3 text-left transition-colors duration-150 md:grid-cols-[minmax(0,1fr)_200px_64px_56px_20px]",
                              isSel ? "bg-white/[0.04]" : "hover:bg-white/[0.02]"
                            )}
                          >
                            {isSel && (
                              <span className="absolute inset-y-2 left-0 w-[2px] rounded-full bg-[#6e8eff]" />
                            )}
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="num text-[13px] font-semibold text-[#e6eaf5]">
                                  {row.asset.symbol}
                                </span>
                                <SideTag side={row.side} />
                                {row.quadrant === "hype_trap" && (
                                  <span className="text-[11.5px] text-[#7a86a3]">· Hype trap</span>
                                )}
                                {row.quadrant === "quiet_conviction" && (
                                  <span className="text-[11.5px] text-[#7a86a3]">· Quiet conviction</span>
                                )}
                                {row.debate && (
                                  <span className="text-[11.5px] text-[#7a86a3]">· Debate</span>
                                )}
                              </div>
                              <p className="mt-0.5 truncate text-[12.5px] text-[#97a2bc]">
                                {row.title}
                              </p>
                            </div>
                            <GapBar
                              reach={row.reachScore}
                              evidence={row.evidenceScore}
                              className="order-last col-span-2 md:order-none md:col-span-1"
                            />
                            <span
                              className={cn(
                                "num text-right text-[13px] font-medium",
                                gapTone(row.divergenceDelta)
                              )}
                            >
                              {formatSigned(row.divergenceDelta)}
                            </span>
                            <span className="num hidden text-right text-[12.5px] text-[#97a2bc] md:block">
                              {row.activeHolderCount}/{row.analyzedBackers}
                            </span>
                            <ChevronRight className="hidden h-4 w-4 text-[#56617c] md:block" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </>
            )}
          </section>

          {/* Dossier */}
          <aside ref={dossierRef} className="scroll-mt-28 xl:sticky xl:top-6 xl:self-start">
            {active ? (
              <Dossier
                thesis={active}
                onRedTeam={() =>
                  setAiContext({
                    mode: "debate",
                    thesisId: active.id,
                    title: `${active.asset.symbol} — ${active.title}`,
                  })
                }
              />
            ) : (
              <div className="rounded-[10px] border border-white/[0.07] bg-[#0d1220] px-5 py-16 text-center text-[13px] text-[#7a86a3]">
                Select a thesis to see its evidence.
              </div>
            )}
          </aside>
        </div>
      )}

      <AiAnalystDrawer
        open={aiContext !== null}
        onClose={() => setAiContext(null)}
        context={aiContext}
      />
    </div>
  );
}

function Dossier({
  thesis: t,
  onRedTeam,
}: {
  thesis: ScoredThesis;
  onRedTeam: () => void;
}) {
  const skinPct = Math.max(0, 100 - t.talkOnlyRatioPct);
  return (
    <div key={t.id} className="crux-rise overflow-hidden rounded-[10px] border border-white/[0.07] bg-[#0d1220]">
      <div className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="num text-[18px] font-semibold tracking-tight text-[#e6eaf5]">
                {t.asset.symbol}
              </span>
              <SideTag side={t.side} className="text-[12.5px]" />
            </div>
            <p className="mt-0.5 text-[12.5px] text-[#7a86a3]">
              {t.asset.name} · {t.asset.assetClass}
            </p>
          </div>
          <QuadrantPill quadrant={t.quadrant} />
        </div>

        <div>
          <h3 className="text-[15px] font-medium leading-snug text-[#e6eaf5]">{t.title}</h3>
          <p className="mt-1.5 line-clamp-3 text-[13px] leading-relaxed text-[#97a2bc]">
            {t.statement}
          </p>
        </div>

        <div className="rounded-[8px] border border-white/[0.06] bg-[#0a0e19] p-3.5">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <div className="text-[11.5px] text-[#7a86a3]">Reach</div>
              <div className="num mt-0.5 text-[17px] font-medium text-[#bcc4d8]">
                {t.reachScore.toFixed(0)}
              </div>
            </div>
            <div>
              <div className="text-[11.5px] text-[#7a86a3]">Evidence</div>
              <div className="num mt-0.5 text-[17px] font-medium text-[#e6eaf5]">
                {t.evidenceScore.toFixed(0)}
              </div>
            </div>
            <div>
              <div className="text-[11.5px] text-[#7a86a3]">Gap</div>
              <div className={cn("num mt-0.5 text-[17px] font-medium", gapTone(t.divergenceDelta))}>
                {formatSigned(t.divergenceDelta)}
              </div>
            </div>
          </div>
          <GapBar reach={t.reachScore} evidence={t.evidenceScore} size="md" className="mt-3" animate />
        </div>

        <dl className="space-y-2.5 text-[12.5px]">
          <div className="flex items-center justify-between">
            <dt className="text-[#7a86a3]">Backers still holding</dt>
            <dd className="num text-[#e6eaf5]">
              {t.activeHolderCount} of {t.analyzedBackers}
            </dd>
          </div>
          <div>
            <div className="flex items-center justify-between">
              <dt className="text-[#7a86a3]">Trades vs. talk</dt>
              <dd className="num text-[#e6eaf5]">{skinPct.toFixed(0)}% backed by trades</dd>
            </div>
            <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/[0.07]">
              <div
                style={{ width: `${Math.max(2, skinPct)}%` }}
                className="crux-fill h-full rounded-full bg-[#6e8eff]"
              />
            </div>
          </div>
        </dl>

        {t.topBackers.length > 0 && (
          <div>
            <div className="flex items-center justify-between text-[11.5px] text-[#7a86a3]">
              <span>Why this score · top backers</span>
              <span>Weight</span>
            </div>
            <ul className="mt-1.5 divide-y divide-white/[0.05] rounded-[8px] border border-white/[0.06]">
              {[...t.topBackers]
                .sort((a, b) => b.evidenceWeight - a.evidenceWeight)
                .slice(0, 4)
                .map((b) => (
                  <li key={b.traderId} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-2">
                    <div className="min-w-0">
                      <div className="truncate text-[12.5px] text-[#d3d9e8]">{b.traderName}</div>
                      <div className="text-[11.5px] text-[#7a86a3]">
                        {b.holdingStatus === "aligned_holding"
                          ? "Holds the trade"
                          : b.holdingStatus === "talk_only"
                            ? "Talk only"
                            : "Flipped side"}
                        {b.assetSpecificWinRate30dPct != null
                          ? ` · ${b.assetSpecificWinRate30dPct.toFixed(0)}% win on ${t.asset.symbol} (${b.assetSpecificScored30d})`
                          : b.winRate30dPct != null
                            ? ` · ${b.winRate30dPct.toFixed(0)}% 30D win`
                            : " · no scored trades"}
                      </div>
                    </div>
                    <span
                      className={cn(
                        "num text-[12.5px]",
                        b.holdingStatus === "aligned_holding" ? "text-[#e6eaf5]" : "text-[#7a86a3]"
                      )}
                    >
                      {b.evidenceWeight.toFixed(2)}
                    </span>
                  </li>
                ))}
            </ul>
          </div>
        )}

        {t.wrongIf && (
          <div className="border-l-2 border-[#fbbf24]/60 pl-3">
            <div className="text-[11.5px] font-medium text-[#fbbf24]">Wrong if</div>
            <p className="mt-0.5 text-[13px] leading-relaxed text-[#bcc4d8]">{t.wrongIf}</p>
          </div>
        )}

        {t.signalTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {t.signalTags.slice(0, 4).map((tag) => (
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

      <div className="flex items-center gap-2 border-t border-white/[0.06] bg-[#0b0f1a] px-5 py-3">
        <Link
          href={`/debates/${t.id}`}
          className={cn(buttonVariants({ variant: "default", size: "sm" }), "flex-1")}
        >
          {t.debate ? "Open bull vs. bear" : "Open evidence"}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        <Button type="button" variant="outline" size="sm" onClick={onRedTeam}>
          <Crosshair className="h-3.5 w-3.5" />
          Red-team
        </Button>
      </div>
    </div>
  );
}

function Graveyard({ items }: { items: GraveyardThesisItem[] }) {
  if (items.length === 0) {
    return (
      <div className="rounded-[10px] border border-white/[0.07] bg-[#0d1220] px-5 py-16 text-center text-[13px] text-[#7a86a3]">
        No theses ended in the last 30 days.
      </div>
    );
  }
  return (
    <section className="overflow-hidden rounded-[10px] border border-white/[0.07] bg-[#0d1220]">
      <header className="border-b border-white/[0.06] px-4 py-3">
        <h2 className="text-[13.5px] font-medium text-[#e6eaf5]">Ended in the last 30 days</h2>
        <p className="mt-0.5 text-[12.5px] text-[#7a86a3]">
          Who cut before the thesis died, and who held on.
        </p>
      </header>
      <div className="hidden grid-cols-[minmax(0,1fr)_84px_84px_84px] gap-4 border-b border-white/[0.05] px-4 py-2 text-[11.5px] font-medium text-[#7a86a3] md:grid">
        <span>Thesis</span>
        <span className="text-right">Cut in time</span>
        <span className="text-right">Held past</span>
        <span className="text-right">Talk only</span>
      </div>
      <ul className="divide-y divide-white/[0.05]">
        {items.map((item) => (
          <li
            key={item.id}
            className="grid grid-cols-3 gap-x-4 gap-y-2 px-4 py-4 md:grid-cols-[minmax(0,1fr)_84px_84px_84px]"
          >
            <div className="col-span-3 min-w-0 md:col-span-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="num text-[13px] font-semibold text-[#e6eaf5]">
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
                <span className="num text-[11.5px] text-[#7a86a3]">
                  {formatDateShort(item.endedAt)}
                </span>
              </div>
              <p className="mt-1 text-[13px] font-medium text-[#d3d9e8]">{item.title}</p>
              {item.wrongIf && (
                <p className="mt-0.5 line-clamp-2 text-[12.5px] text-[#7a86a3]">
                  Wrong if: {item.wrongIf}
                </p>
              )}
              {item.citations.length > 0 && (
                <div className="mt-2 flex flex-col gap-1">
                  {item.citations.slice(0, 2).map((c) => (
                    <a
                      key={c.url}
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-w-0 items-center gap-1.5 text-[12px] text-[#6e8eff] hover:text-[#8fa8ff]"
                    >
                      <ExternalLink className="h-3 w-3 shrink-0" />
                      <span className="truncate">{c.title}</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
            <Count label="Cut in time" value={item.cutBeforeDeathCount} tone={item.cutBeforeDeathCount > 0 ? "pos" : "muted"} />
            <Count label="Held past" value={item.heldPastInvalidationCount} tone={item.heldPastInvalidationCount > 0 ? "neg" : "muted"} />
            <Count label="Talk only" value={item.talkOnlyCount} tone="muted" />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Count({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "pos" | "neg" | "muted";
}) {
  return (
    <div className="md:text-right">
      <div className="text-[11px] text-[#7a86a3] md:hidden">{label}</div>
      <div
        className={cn(
          "num text-[15px] font-medium",
          tone === "pos" && "text-[#34d399]",
          tone === "neg" && "text-[#fb7185]",
          tone === "muted" && "text-[#97a2bc]"
        )}
      >
        {value}
      </div>
    </div>
  );
}
