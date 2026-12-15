"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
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
import { DivergenceChart } from "./DivergenceChart";
import {
  QuadrantPill,
  StatusPill,
  formatDateShort,
  formatSigned,
  humanizeTag,
} from "./TerminalPrimitives";
import { Button, buttonVariants } from "./ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { Input } from "./ui/input";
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
  const [chartMode, setChartMode] = useState<"divergence" | "quadrant">(
    "divergence"
  );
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
    <div>
      {/* ====================================================================
          BAND 1 (LIGHT PAPER): Executive Workbench Header + Live Signal Strip
          ==================================================================== */}
      <section className="mx-auto max-w-[1280px] px-5 pt-8 pb-7 md:px-8 md:pt-10 md:pb-8">
        <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[var(--color-accent)]" />
              <span className="mono-label text-[var(--color-accent)]">
                Live Conviction Engine · Centaur Theses + Position Intelligence
              </span>
            </div>
            <h1 className="font-[family-name:var(--font-display)] text-[32px] font-bold leading-[1.12] tracking-[-0.03em] text-[var(--color-ink)] sm:text-[38px]">
              Evidence-weighted market conviction.
            </h1>
            <p className="max-w-2xl text-[15px] leading-relaxed text-[var(--color-ink-2)]">
              {widestGap ? (
                <>
                  Centaur ranks theses by social reach. CRUX re-scores every live
                  narrative by verified 30D backer skill and active holdings —{" "}
                  <strong className="font-semibold text-[var(--color-ink)]">
                    {widestGap.asset.symbol} {widestGap.side}
                  </strong>{" "}
                  currently carries a{" "}
                  <span className="num font-semibold text-[var(--color-crimson)]">
                    {formatSigned(widestGap.divergenceDelta)} pt
                  </span>{" "}
                  hype-to-evidence gap.
                </>
              ) : (
                "Re-scoring live Centaur theses by verified 30D backer skill and active open holdings instead of follower reach."
              )}
            </p>
          </div>

          {/* Right: Crisp 4-metric shadcn summary card */}
          <div className="lg:col-span-5">
            <Card className="overflow-hidden">
              <div className="grid grid-cols-4 divide-x divide-[var(--color-rule)]">
                <div className="p-3.5">
                  <div className="mono-label text-[var(--color-ink-3)]">Traps</div>
                  <div className="num mt-1 text-[22px] font-semibold text-[var(--color-crimson)]">
                    {radar.hypeTraps.length}
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="mono-label text-[var(--color-ink-3)]">Debates</div>
                  <div className="num mt-1 text-[22px] font-semibold text-[var(--color-accent)]">
                    {radar.activeDebates.length}
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="mono-label text-[var(--color-ink-3)]">Fade</div>
                  <div className="num mt-1 text-[22px] font-semibold text-[var(--color-ink)]">
                    {radar.signalHighlights.crowdFadeCount}
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="mono-label text-[var(--color-ink-3)]">Smart</div>
                  <div className="num mt-1 text-[22px] font-semibold text-[var(--color-emerald)]">
                    {radar.signalHighlights.smartMoneyCount}
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>

        {/* Filter & Refresh Control Row */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="overflow-x-auto pb-1 sm:pb-0">
            <TabsList>
              {CLASS_TABS.map((tab) => (
                <TabsTrigger
                  key={tab.id}
                  active={assetClass === tab.id}
                  onClick={() => void loadClass(tab.id)}
                >
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadClass(assetClass)}
              disabled={loading}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span>{loading ? "Refreshing" : "Refresh live"}</span>
            </Button>
            <Link
              href="/gate"
              className={cn(buttonVariants({ variant: "graphite", size: "sm" }))}
            >
              <span>Pre-Trade Gate</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-[8px] border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700">
            {error} — click Refresh live or verify your CENTAUR_API_KEY.
          </div>
        )}
      </section>

      {/* ====================================================================
          BAND 2 (HALLMARK COBALT SIGNATURE DARK GRAPHITE SHOWCASE BAND)
          ==================================================================== */}
      <section className="border-y border-slate-800/80 bg-[var(--color-graphite)] text-white">
        <div className="mx-auto max-w-[1280px] px-5 py-8 md:px-8 md:py-10">
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* Left (7 cols): Divergence Studio */}
            <div className="rounded-[10px] border border-white/10 bg-[#11192a] p-5 lg:col-span-7">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <h2 className="font-[family-name:var(--font-display)] text-[17px] font-semibold tracking-[-0.015em] text-white">
                    Reach vs. verified evidence divergence
                  </h2>
                  <p className="mt-0.5 text-[12.5px] text-slate-400">
                    Biggest live mispricings between follower popularity and verified 30D skill.
                  </p>
                </div>

                <TabsList variant="dark">
                  <TabsTrigger
                    variant="dark"
                    active={chartMode === "divergence"}
                    onClick={() => setChartMode("divergence")}
                  >
                    Divergence bars
                  </TabsTrigger>
                  <TabsTrigger
                    variant="dark"
                    active={chartMode === "quadrant"}
                    onClick={() => setChartMode("quadrant")}
                  >
                    Quadrant map
                  </TabsTrigger>
                </TabsList>
              </div>

              {radar.scoredTheses.length === 0 ? (
                <div className="flex min-h-[320px] items-center justify-center text-[13px] text-slate-400">
                  No live standard theses found for this asset class right now.
                </div>
              ) : chartMode === "divergence" ? (
                <DivergenceChart
                  theses={radar.scoredTheses}
                  selectedId={active?.id ?? null}
                  onSelect={setSelectedThesis}
                />
              ) : (
                <ConvictionQuadrant
                  theses={radar.scoredTheses}
                  selectedId={active?.id ?? null}
                  onSelect={setSelectedThesis}
                />
              )}
            </div>

            {/* Right (5 cols): Live Selected Thesis Evidence Dossier */}
            <aside className="rounded-[10px] border border-white/10 bg-[#151e30] p-5 lg:col-span-5">
              {active ? (
                <div className="flex flex-col space-y-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="num text-[22px] font-bold tracking-tight text-white">
                          {active.asset.symbol}
                        </span>
                        <StatusPill
                          dark
                          tone={active.side === "long" ? "positive" : "negative"}
                        >
                          {active.side === "long" ? "Long" : "Short"}
                        </StatusPill>
                      </div>
                      <p className="text-[12.5px] text-slate-400">
                        {active.asset.name} · {active.asset.assetClass}
                      </p>
                    </div>
                    <QuadrantPill dark quadrant={active.quadrant} />
                  </div>

                  <div>
                    <h3 className="font-[family-name:var(--font-display)] text-[16px] font-semibold leading-snug text-white">
                      {active.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-3 text-[13px] leading-relaxed text-slate-300">
                      {active.statement}
                    </p>
                  </div>

                  {/* 4-column monospace metric strip */}
                  <div className="grid grid-cols-2 gap-3 rounded-[8px] border border-white/10 bg-[#0d1320]/70 p-3.5 sm:grid-cols-4">
                    <div>
                      <div className="mono-label text-slate-400">Reach</div>
                      <div className="num mt-1 text-[18px] font-semibold text-slate-200">
                        {active.reachScore.toFixed(1)}
                      </div>
                    </div>
                    <div>
                      <div className="mono-label text-slate-400">Evidence</div>
                      <div className="num mt-1 text-[18px] font-semibold text-white">
                        {active.evidenceScore.toFixed(1)}
                      </div>
                    </div>
                    <div>
                      <div className="mono-label text-slate-400">Gap</div>
                      <div
                        className={`num mt-1 text-[18px] font-semibold ${
                          active.divergenceDelta < -10
                            ? "text-rose-400"
                            : active.divergenceDelta > 5
                              ? "text-emerald-400"
                              : "text-white"
                        }`}
                      >
                        {formatSigned(active.divergenceDelta)}
                      </div>
                    </div>
                    <div>
                      <div className="mono-label text-slate-400">Holders</div>
                      <div className="num mt-1 text-[18px] font-semibold text-white">
                        {active.activeHolderCount}/{active.analyzedBackers}
                      </div>
                    </div>
                  </div>

                  {/* Talk vs. Skin-in-the-Game Bar */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-[12px]">
                      <span className="text-slate-300">
                        Real trade events vs. talk-only views
                      </span>
                      <span className="num font-semibold text-white">
                        {active.talkOnlyRatioPct.toFixed(0)}% talk
                      </span>
                    </div>
                    <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        style={{
                          width: `${Math.max(4, 100 - active.talkOnlyRatioPct)}%`,
                        }}
                        className="bg-[var(--color-accent)]"
                      />
                      <div
                        style={{ width: `${active.talkOnlyRatioPct}%` }}
                        className="bg-slate-600/70"
                      />
                    </div>
                    <div className="mt-1.5 flex justify-between text-[11px] text-slate-400 num">
                      <span>{active.supportCounts.tradeEvents} structured events</span>
                      <span>{active.supportCounts.tradeViews} talk-only views</span>
                    </div>
                  </div>

                  {active.wrongIf && (
                    <div className="rounded-[8px] border border-amber-400/25 bg-amber-500/10 p-3.5">
                      <div className="mono-label text-amber-300">
                        Falsifiable wrong-if trigger
                      </div>
                      <p className="mt-1 text-[12.5px] leading-relaxed text-slate-200">
                        {active.wrongIf}
                      </p>
                    </div>
                  )}

                  {active.signalTags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {active.signalTags.slice(0, 4).map((tag) => (
                        <StatusPill
                          key={tag}
                          dark
                          tone={
                            tag.includes("TRAP") ||
                            tag.includes("OPPOSED") ||
                            tag.includes("FLIP")
                              ? "negative"
                              : tag.includes("ALIGNED") ||
                                  tag.includes("SPECIALIST") ||
                                  tag.includes("EARLY")
                                ? "positive"
                                : "warning"
                          }
                        >
                          {humanizeTag(tag)}
                        </StatusPill>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-2.5 border-t border-white/10 pt-4">
                    <Link
                      href={`/debates/${active.id}`}
                      className={cn(
                        buttonVariants({ variant: "default", size: "default" }),
                        "flex-1"
                      )}
                    >
                      <span>Open Debate Courtroom</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                    <Button
                      type="button"
                      variant="outlineDark"
                      onClick={() =>
                        setAiContext({
                          mode: "debate",
                          thesisId: active.id,
                          title: `${active.asset.symbol} — ${active.title}`,
                        })
                      }
                    >
                      <Sparkles className="h-3.5 w-3.5 text-blue-400" />
                      <span>Red-team</span>
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex min-h-[360px] items-center justify-center text-[13px] text-slate-400">
                  Select a narrative on the left to inspect its evidence dossier.
                </div>
              )}
            </aside>
          </div>
        </div>
      </section>

      {/* ====================================================================
          BAND 3 (LIGHT PAPER): Live Narrative Ledger + Thesis Graveyard
          ==================================================================== */}
      <div className="mx-auto max-w-[1280px] space-y-12 px-5 pt-10 md:px-8">
        {/* Live Narrative Ledger Table */}
        <section>
          <Card className="overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-[var(--color-rule)] px-5 py-4 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-wrap items-center gap-4">
                <div>
                  <h2 className="font-[family-name:var(--font-display)] text-[17px] font-semibold text-[var(--color-ink)]">
                    Live narrative ledger
                  </h2>
                </div>
                <TabsList>
                  {(
                    [
                      ["all", `All (${radar.scoredTheses.length})`],
                      ["hype_trap", `Hype traps (${radar.hypeTraps.length})`],
                      ["debates", `Debates (${radar.activeDebates.length})`],
                      ["quiet", "Constructive"],
                    ] as Array<[TableFilter, string]>
                  ).map(([key, label]) => (
                    <TabsTrigger
                      key={key}
                      active={tableFilter === key}
                      onClick={() => setTableFilter(key)}
                    >
                      {label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </div>

              <div className="relative w-full md:w-64">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--color-ink-3)]" />
                <Input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter ticker or thesis..."
                  aria-label="Filter theses by ticker or keyword"
                  className="pl-9"
                />
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Asset &amp; narrative</TableHead>
                  <TableHead>Classification</TableHead>
                  <TableHead className="text-right">Reach</TableHead>
                  <TableHead className="text-right">Evidence</TableHead>
                  <TableHead className="text-right">Gap</TableHead>
                  <TableHead className="text-right">Holders</TableHead>
                  <TableHead className="text-right">Talk</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="py-10 text-center text-[var(--color-ink-3)]"
                    >
                      No live theses match the current filter.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRows.map((row) => {
                    const isSel = active?.id === row.id;
                    return (
                      <TableRow
                        key={row.id}
                        data-selected={isSel ? "true" : "false"}
                        onClick={() => setSelectedThesis(row)}
                        className="cursor-pointer"
                      >
                        <TableCell className="max-w-[360px]">
                          <div className="flex items-center gap-2">
                            <span className="num font-semibold text-[var(--color-ink)]">
                              {row.asset.symbol}
                            </span>
                            <StatusPill
                              tone={row.side === "long" ? "positive" : "negative"}
                            >
                              {row.side === "long" ? "Long" : "Short"}
                            </StatusPill>
                            {row.debate && (
                              <StatusPill tone="cobalt">Debate</StatusPill>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-[12.5px] text-[var(--color-ink-3)]">
                            {row.title}
                          </p>
                        </TableCell>
                        <TableCell>
                          <QuadrantPill quadrant={row.quadrant} />
                        </TableCell>
                        <TableCell className="num text-right text-[var(--color-ink-2)]">
                          {row.reachScore.toFixed(1)}
                        </TableCell>
                        <TableCell className="num text-right font-semibold text-[var(--color-ink)]">
                          {row.evidenceScore.toFixed(1)}
                        </TableCell>
                        <TableCell
                          className={`num text-right font-semibold ${
                            row.divergenceDelta <= -15
                              ? "text-[var(--color-crimson)]"
                              : row.divergenceDelta >= 10
                                ? "text-[var(--color-emerald)]"
                                : "text-[var(--color-ink-2)]"
                          }`}
                        >
                          {formatSigned(row.divergenceDelta)}
                        </TableCell>
                        <TableCell className="num text-right text-[var(--color-ink-2)]">
                          {row.activeHolderCount}/{row.analyzedBackers}
                        </TableCell>
                        <TableCell className="num text-right text-[var(--color-ink-3)]">
                          {row.talkOnlyRatioPct.toFixed(0)}%
                        </TableCell>
                        <TableCell className="text-right">
                          <Link
                            href={`/debates/${row.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-[var(--color-accent)] hover:underline"
                          >
                            <span>Courtroom</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </Card>
        </section>

        {/* Thesis Graveyard & Exit Discipline */}
        <section id="graveyard" className="space-y-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <div className="mono-label text-[var(--color-crimson)]">
                Exit Discipline Forensics · Last 30 Days
              </div>
              <h2 className="mt-1 font-[family-name:var(--font-display)] text-[24px] font-bold tracking-[-0.025em] text-[var(--color-ink)]">
                Thesis graveyard
              </h2>
              <p className="mt-1 text-[14px] text-[var(--color-ink-3)]">
                Ended and web-invalidated Centaur theses — tracking which backers cut in time vs. held past invalidation.
              </p>
            </div>
            <span className="num text-[12px] text-[var(--color-ink-3)]">
              {initialGraveyard.length} verified endings
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {initialGraveyard.slice(0, 6).map((item) => (
              <Card
                key={item.id}
                className={`flex flex-col justify-between border-t-2 ${
                  item.status === "invalidated"
                    ? "border-t-rose-500"
                    : item.status === "played_out" || item.status === "target_hit"
                      ? "border-t-emerald-500"
                      : "border-t-amber-500"
                }`}
              >
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="num text-[16px] font-bold text-[var(--color-ink)]">
                        {item.asset.symbol}
                      </span>
                      <StatusPill
                        tone={
                          item.status === "invalidated"
                            ? "negative"
                            : item.status === "played_out" ||
                                item.status === "target_hit"
                              ? "positive"
                              : "warning"
                        }
                      >
                        {item.status.replace("_", " ")}
                      </StatusPill>
                    </div>
                    <span className="num text-[12px] text-[var(--color-ink-3)]">
                      Ended {formatDateShort(item.endedAt)}
                    </span>
                  </div>
                  <CardTitle className="pt-1.5 text-[15px] leading-snug">
                    {item.title}
                  </CardTitle>
                  {item.wrongIf && (
                    <CardDescription className="line-clamp-2 text-[12.5px]">
                      Wrong-if: {item.wrongIf}
                    </CardDescription>
                  )}
                </CardHeader>

                <CardContent className="space-y-3.5">
                  <div className="grid grid-cols-3 divide-x divide-[var(--color-rule)] rounded-[8px] border border-[var(--color-rule)] bg-[var(--color-paper)] py-2.5 text-center">
                    <div>
                      <div className="mono-label text-[var(--color-ink-3)]">
                        Cut in time
                      </div>
                      <div className="num mt-0.5 text-[16px] font-semibold text-[var(--color-emerald)]">
                        {item.cutBeforeDeathCount}
                      </div>
                    </div>
                    <div>
                      <div className="mono-label text-[var(--color-ink-3)]">
                        Bagheld
                      </div>
                      <div
                        className={`num mt-0.5 text-[16px] font-semibold ${
                          item.heldPastInvalidationCount > 0
                            ? "text-[var(--color-crimson)]"
                            : "text-[var(--color-ink)]"
                        }`}
                      >
                        {item.heldPastInvalidationCount}
                      </div>
                    </div>
                    <div>
                      <div className="mono-label text-[var(--color-ink-3)]">
                        Talk only
                      </div>
                      <div className="num mt-0.5 text-[16px] font-semibold text-[var(--color-ink-2)]">
                        {item.talkOnlyCount}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {item.citations.length > 0 ? (
                      item.citations.slice(0, 2).map((c) => (
                        <a
                          key={c.url}
                          href={c.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-2 text-[12.5px] font-medium text-[var(--color-accent)] hover:underline"
                        >
                          <span className="truncate">{c.title}</span>
                          <span className="flex shrink-0 items-center gap-1 text-[11px] text-[var(--color-ink-3)] num">
                            {c.publishedOn || ""}
                            <ExternalLink className="h-3 w-3" />
                          </span>
                        </a>
                      ))
                    ) : (
                      <p className="text-[12px] text-[var(--color-ink-3)]">
                        Ended via {item.endReason || "silence"} · No external web citations attached.
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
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
