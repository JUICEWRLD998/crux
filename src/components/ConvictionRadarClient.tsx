"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ExternalLink,
  RefreshCw,
  Search,
  Crosshair,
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
  const activeIsTrap = active?.quadrant === "hype_trap";
  const activeIsConstructive =
    active?.quadrant === "quiet_conviction" ||
    active?.quadrant === "validated_consensus";

  return (
    <div className="space-y-8">
      {/* Studio Workspace Header — Clean typography, zero ALL-CAPS eyebrows, inline live metrics */}
      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-2">
            <h1 className="text-[28px] font-bold leading-[1.15] tracking-[-0.03em] text-white sm:text-[34px]">
              Evidence-weighted conviction radar
            </h1>
            <p className="text-[14.5px] leading-relaxed text-slate-400">
              {widestGap ? (
                <>
                  Centaur ranks theses by social reach. Crux re-scores every live
                  narrative by verified 30D skill and open holdings. Right now{" "}
                  <span className="font-medium text-slate-100">
                    {widestGap.asset.symbol} {widestGap.side}
                  </span>{" "}
                  carries the sharpest hype divergence at{" "}
                  <span className="num font-semibold text-rose-400">
                    {formatSigned(widestGap.divergenceDelta)} pts
                  </span>
                  .
                </>
              ) : (
                "Re-scoring live Centaur theses by verified 30D backer skill and active open holdings instead of follower reach."
              )}
            </p>
          </div>

          {/* Clean unboxed inline typographic metrics (Anthropic frontend-design restraint) */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-slate-800/80 pt-4 sm:flex sm:flex-wrap sm:items-center sm:gap-7 lg:border-t-0 lg:pt-0">
            <div>
              <div className="text-[12px] text-slate-400">Hype traps</div>
              <div className="num mt-0.5 text-[24px] font-semibold tracking-tight text-rose-400">
                {radar.hypeTraps.length}
              </div>
            </div>
            <div className="hidden h-8 w-px bg-slate-800 sm:block" />
            <div>
              <div className="text-[12px] text-slate-400">Active debates</div>
              <div className="num mt-0.5 text-[24px] font-semibold tracking-tight text-white">
                {radar.activeDebates.length}
              </div>
            </div>
            <div className="hidden h-8 w-px bg-slate-800 sm:block" />
            <div>
              <div className="text-[12px] text-slate-400">Crowd fade</div>
              <div className="num mt-0.5 text-[24px] font-semibold tracking-tight text-slate-200">
                {radar.signalHighlights.crowdFadeCount}
              </div>
            </div>
            <div className="hidden h-8 w-px bg-slate-800 sm:block" />
            <div>
              <div className="text-[12px] text-slate-400">Smart money</div>
              <div className="num mt-0.5 text-[24px] font-semibold tracking-tight text-emerald-400">
                {radar.signalHighlights.smartMoneyCount}
              </div>
            </div>
          </div>
        </div>

        {/* Unified Filter & Action Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-4 sm:flex-row sm:items-center sm:justify-between">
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

          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadClass(assetClass)}
              disabled={loading}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              <span>{loading ? "Refreshing" : "Refresh"}</span>
            </Button>
            <Link
              href="/gate"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              <span>Run Pre-Trade Gate</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-[13px] text-rose-300">
            {error} — retry Refresh or verify your CENTAUR_API_KEY.
          </div>
        )}
      </section>

      {/* Primary Focal Workspace: Divergence Studio (7 cols) + Live Evidence Dossier (5 cols) */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <Card className="flex flex-col justify-between p-5 lg:col-span-7">
          <div>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-white">
                  Reach vs. verified evidence
                </h2>
                <p className="mt-0.5 text-[13px] text-slate-400">
                  Widest live gaps between social popularity and verified 30D backer skill.
                </p>
              </div>

              <TabsList>
                <TabsTrigger
                  active={chartMode === "divergence"}
                  onClick={() => setChartMode("divergence")}
                >
                  Divergence bars
                </TabsTrigger>
                <TabsTrigger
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
        </Card>

        {/* Selected Thesis Dossier with subtle semantic top wash */}
        <Card
          className={cn(
            "flex flex-col justify-between overflow-hidden p-5 lg:col-span-5",
            activeIsTrap &&
              "bg-gradient-to-b from-rose-500/[0.07] via-[#0d121d] to-[#0d121d]",
            activeIsConstructive &&
              "bg-gradient-to-b from-emerald-500/[0.07] via-[#0d121d] to-[#0d121d]"
          )}
        >
          {active ? (
            <>
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="num text-[22px] font-bold tracking-tight text-white">
                        {active.asset.symbol}
                      </span>
                      <StatusPill
                        tone={active.side === "long" ? "positive" : "negative"}
                      >
                        {active.side === "long" ? "Long" : "Short"}
                      </StatusPill>
                    </div>
                    <p className="mt-0.5 text-[13px] text-slate-400">
                      {active.asset.name} ({active.asset.assetClass})
                    </p>
                  </div>
                  <QuadrantPill quadrant={active.quadrant} />
                </div>

                <div>
                  <h3 className="text-[16px] font-semibold leading-snug text-white">
                    {active.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-3 text-[13px] leading-relaxed text-slate-400">
                    {active.statement}
                  </p>
                </div>

                {/* 4-column metric bar */}
                <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-800/90 bg-[#080c14]/90 p-4 sm:grid-cols-4">
                  <div>
                    <div className="text-[11.5px] text-slate-400">Reach</div>
                    <div className="num mt-1 text-[18px] font-semibold text-slate-200">
                      {active.reachScore.toFixed(1)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11.5px] text-slate-400">Evidence</div>
                    <div className="num mt-1 text-[18px] font-semibold text-white">
                      {active.evidenceScore.toFixed(1)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11.5px] text-slate-400">Gap</div>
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
                    <div className="text-[11.5px] text-slate-400">Holders</div>
                    <div className="num mt-1 text-[18px] font-semibold text-white">
                      {active.activeHolderCount}/{active.analyzedBackers}
                    </div>
                  </div>
                </div>

                {/* Skin-in-the-Game Meter */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[12.5px]">
                    <span className="text-slate-300">
                      Structured trade events vs. talk-only views
                    </span>
                    <span className="num font-semibold text-white">
                      {active.talkOnlyRatioPct.toFixed(0)}% talk
                    </span>
                  </div>
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      style={{
                        width: `${Math.max(4, 100 - active.talkOnlyRatioPct)}%`,
                      }}
                      className="bg-blue-500"
                    />
                    <div
                      style={{ width: `${active.talkOnlyRatioPct}%` }}
                      className="bg-slate-600/60"
                    />
                  </div>
                  <div className="mt-1.5 flex justify-between text-[11.5px] text-slate-500 num">
                    <span>{active.supportCounts.tradeEvents} trade events</span>
                    <span>{active.supportCounts.tradeViews} views</span>
                  </div>
                </div>

                {active.wrongIf && (
                  <div className="rounded-lg border border-amber-500/25 bg-amber-500/[0.07] p-3.5">
                    <div className="text-[12px] font-medium text-amber-300">
                      Falsifiable wrong-if trigger
                    </div>
                    <p className="mt-1 text-[13px] leading-relaxed text-slate-200">
                      {active.wrongIf}
                    </p>
                  </div>
                )}

                {active.signalTags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {active.signalTags.slice(0, 4).map((tag) => (
                      <StatusPill
                        key={tag}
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
              </div>

              <div className="mt-6 flex items-center gap-2.5 border-t border-slate-800/80 pt-4">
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
                  variant="outline"
                  onClick={() =>
                    setAiContext({
                      mode: "debate",
                      thesisId: active.id,
                      title: `${active.asset.symbol} — ${active.title}`,
                    })
                  }
                >
                  <Crosshair className="h-3.5 w-3.5 text-blue-400" />
                  <span>Red-team</span>
                </Button>
              </div>
            </>
          ) : (
            <div className="flex min-h-[360px] items-center justify-center text-[13px] text-slate-400">
              Select a narrative on the left to inspect its evidence dossier.
            </div>
          )}
        </Card>
      </section>

      {/* Live Narrative Ledger Table */}
      <section>
        <Card className="overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-800/80 px-5 py-4 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-4">
              <h2 className="text-[16px] font-semibold text-white">
                Live narrative ledger
              </h2>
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
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-500" />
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
                <TableHead>Asset and narrative</TableHead>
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
                    className="py-10 text-center text-slate-400"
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
                      <TableCell className="max-w-[380px]">
                        <div className="flex items-center gap-2">
                          <span className="num font-semibold text-white">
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
                        <p className="mt-0.5 truncate text-[12.5px] text-slate-400">
                          {row.title}
                        </p>
                      </TableCell>
                      <TableCell>
                        <QuadrantPill quadrant={row.quadrant} />
                      </TableCell>
                      <TableCell className="num text-right text-slate-300">
                        {row.reachScore.toFixed(1)}
                      </TableCell>
                      <TableCell className="num text-right font-semibold text-white">
                        {row.evidenceScore.toFixed(1)}
                      </TableCell>
                      <TableCell
                        className={`num text-right font-semibold ${
                          row.divergenceDelta <= -15
                            ? "text-rose-400"
                            : row.divergenceDelta >= 10
                              ? "text-emerald-400"
                              : "text-slate-300"
                        }`}
                      >
                        {formatSigned(row.divergenceDelta)}
                      </TableCell>
                      <TableCell className="num text-right text-slate-300">
                        {row.activeHolderCount}/{row.analyzedBackers}
                      </TableCell>
                      <TableCell className="num text-right text-slate-400">
                        {row.talkOnlyRatioPct.toFixed(0)}%
                      </TableCell>
                      <TableCell className="text-right">
                        <Link
                          href={`/debates/${row.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-blue-400 hover:text-blue-300"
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
      <section id="graveyard" className="space-y-5">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-[22px] font-bold tracking-[-0.02em] text-white">
              Thesis graveyard
            </h2>
            <p className="mt-1 text-[14px] text-slate-400">
              Ended and web-invalidated Centaur theses from the past 30 days, showing who cut before invalidation vs. held on.
            </p>
          </div>
          <span className="num text-[12.5px] text-slate-500">
            {initialGraveyard.length} verified endings
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {initialGraveyard.slice(0, 6).map((item) => (
            <Card
              key={item.id}
              className={`flex flex-col justify-between border-t-2 ${
                item.status === "invalidated"
                  ? "border-t-rose-500/80"
                  : item.status === "played_out" || item.status === "target_hit"
                    ? "border-t-emerald-500/80"
                    : "border-t-amber-500/80"
              }`}
            >
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="num text-[16px] font-bold text-white">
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
                  <span className="num text-[12px] text-slate-500">
                    Ended {formatDateShort(item.endedAt)}
                  </span>
                </div>
                <CardTitle className="pt-1 text-[15px] leading-snug">
                  {item.title}
                </CardTitle>
                {item.wrongIf && (
                  <CardDescription className="line-clamp-2 text-[12.5px]">
                    Wrong-if: {item.wrongIf}
                  </CardDescription>
                )}
              </CardHeader>

              <CardContent className="space-y-3.5">
                <div className="grid grid-cols-3 divide-x divide-slate-800 rounded-lg border border-slate-800/90 bg-[#080c14] py-2.5 text-center">
                  <div>
                    <div className="text-[11.5px] text-slate-400">Cut in time</div>
                    <div className="num mt-0.5 text-[16px] font-semibold text-emerald-400">
                      {item.cutBeforeDeathCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11.5px] text-slate-400">Bagheld</div>
                    <div
                      className={`num mt-0.5 text-[16px] font-semibold ${
                        item.heldPastInvalidationCount > 0
                          ? "text-rose-400"
                          : "text-slate-200"
                      }`}
                    >
                      {item.heldPastInvalidationCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11.5px] text-slate-400">Talk only</div>
                    <div className="num mt-0.5 text-[16px] font-semibold text-slate-300">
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
                        className="flex items-center justify-between gap-2 text-[12.5px] font-medium text-blue-400 hover:text-blue-300 hover:underline"
                      >
                        <span className="truncate">{c.title}</span>
                        <span className="flex shrink-0 items-center gap-1 text-[11px] text-slate-500 num">
                          {c.publishedOn || ""}
                          <ExternalLink className="h-3 w-3" />
                        </span>
                      </a>
                    ))
                  ) : (
                    <p className="text-[12px] text-slate-500">
                      Ended via {item.endReason || "silence"} with no external web citations attached.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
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
