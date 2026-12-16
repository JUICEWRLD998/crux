"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Crosshair,
  ExternalLink,
  Layers,
  Loader2,
  Plus,
  Share2,
  ShieldAlert,
  Trash2,
  Wallet,
} from "lucide-react";
import type { Direction } from "@/lib/centaur/types";
import type {
  BookXrayPayload,
  PositionRiskStatus,
  XrayPositionReport,
} from "@/lib/crux/xray";
import type { PresetPortfolio } from "@/lib/external/hyperliquid";
import { cn } from "@/lib/utils";
import { AiAnalystDrawer, type AiBriefContext } from "./AiAnalystDrawer";
import { Badge } from "./ui/badge";
import { Button, buttonVariants } from "./ui/button";
import { Card } from "./ui/card";
import { Input } from "./ui/input";
import { TabsList, TabsTrigger } from "./ui/tabs";

interface BookXrayClientProps {
  initialXray: BookXrayPayload | null;
  initialError: string | null;
  presets: PresetPortfolio[];
  savedSnapshot?: {
    id: string;
    createdAt: string;
  } | null;
}

interface ManualRow {
  id: string;
  symbol: string;
  direction: Direction;
  weightUsd: string;
}

function gradeTone(grade: BookXrayPayload["resilienceGrade"]) {
  if (grade === "A" || grade === "B") {
    return {
      text: "text-[#34d399]",
      border: "border-[#34d399]/35",
      bg: "bg-[#34d399]/12",
      wash: "border-t-2 border-t-[#4cc38a]/75",
      bar: "bg-[#34d399]",
      label: "Resilient diversification",
    };
  }
  if (grade === "C") {
    return {
      text: "text-amber-300",
      border: "border-amber-500/35",
      bg: "bg-amber-500/12",
      wash: "border-t-2 border-t-amber-400/75",
      bar: "bg-amber-400",
      label: "Moderate hidden crowding",
    };
  }
  return {
    text: "text-[#fb7185]",
    border: "border-[#fb7185]/35",
    bg: "bg-[#fb7185]/12",
    wash: "border-t-2 border-t-[#e5484d]/75",
    bar: "bg-[#fb7185]",
    label: "High hidden concentration",
  };
}

function riskStatusMeta(status: PositionRiskStatus): {
  label: string;
  variant: "emerald" | "crimson" | "amber" | "cobalt" | "secondary";
} {
  switch (status) {
    case "aligned_smart_money":
      return { label: "Smart money aligned", variant: "emerald" };
    case "crowd_fade_trap":
      return { label: "Crowd fade trap", variant: "crimson" };
    case "thesis_invalidated":
      return { label: "Thesis invalidated", variant: "crimson" };
    case "smart_money_opposed":
      return { label: "Smart money opposed", variant: "amber" };
    case "neutral":
      return { label: "Neutral", variant: "secondary" };
    case "uncovered":
      return { label: "No Centaur thesis", variant: "secondary" };
  }
}

function formatUsd(val: number | null | undefined, signed = false): string {
  if (val === null || val === undefined || !Number.isFinite(val)) {
    return "Unavailable";
  }
  const abs = Math.abs(val);
  const sign = val < 0 ? "-" : signed && val > 0 ? "+" : "";
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`;
  return `${sign}$${abs.toFixed(0)}`;
}

function formatPrice(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) {
    return "Unavailable";
  }
  if (val >= 1000) return `$${val.toLocaleString(undefined, { maximumFractionDigits: 1 })}`;
  if (val >= 1) return `$${val.toFixed(2)}`;
  return `$${val.toFixed(4)}`;
}

function shortAddr(addr: string | null): string {
  if (!addr) return "";
  if (addr.length < 14) return addr;
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

const DEFAULT_MANUAL_ROWS: ManualRow[] = [
  { id: "r1", symbol: "NVDA", direction: "long", weightUsd: "35000" },
  { id: "r2", symbol: "BTC", direction: "long", weightUsd: "30000" },
  { id: "r3", symbol: "SOL", direction: "long", weightUsd: "20000" },
  { id: "r4", symbol: "ETH", direction: "long", weightUsd: "15000" },
  { id: "r5", symbol: "COIN", direction: "long", weightUsd: "15000" },
];

export function BookXrayClient({
  initialXray,
  initialError,
  presets,
  savedSnapshot = null,
}: BookXrayClientProps) {
  const [mode, setMode] = useState<"hyperliquid" | "multi-asset">(
    initialXray?.kind === "multi-asset" ? "multi-asset" : "hyperliquid"
  );
  const [addressInput, setAddressInput] = useState(
    initialXray?.address ??
      presets.find((p) => p.kind === "hyperliquid")?.address ??
      "0xf5d81a135f756ca16544e53c20fc20643ec3ad53"
  );
  const [bookLabel, setBookLabel] = useState("AI & Crypto Consensus Book");
  const [manualRows, setManualRows] = useState<ManualRow[]>(DEFAULT_MANUAL_ROWS);

  const [xray, setXray] = useState<BookXrayPayload | null>(initialXray);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  const [shareId, setShareId] = useState<string | null>(
    savedSnapshot?.id ?? null
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [posFilter, setPosFilter] = useState<
    "all" | "at_risk" | "smart_money" | "uncovered"
  >("all");
  const [expandedKey, setExpandedKey] = useState<string | null>(() => {
    const firstRisk = initialXray?.positions.find(
      (p) =>
        p.riskStatus === "crowd_fade_trap" ||
        p.riskStatus === "thesis_invalidated" ||
        p.riskStatus === "smart_money_opposed"
    );
    const first = firstRisk ?? initialXray?.positions[0];
    return first ? `${first.symbol}-${first.direction}` : null;
  });

  const [feedbackSent, setFeedbackSent] = useState<Record<number, boolean>>({});
  const [feedbackBusy, setFeedbackBusy] = useState<number | null>(null);
  const [aiContext, setAiContext] = useState<AiBriefContext | null>(null);

  const hyperliquidPresets = useMemo(
    () => presets.filter((p) => p.kind === "hyperliquid" && p.address),
    [presets]
  );
  const multiAssetPresets = useMemo(
    () => presets.filter((p) => p.kind === "multi-asset" && p.positions?.length),
    [presets]
  );

  async function runHyperliquidXray(address: string, save = false) {
    const trimmed = address.trim();
    if (!/^0x[a-fA-F0-9]{40}$/.test(trimmed)) {
      setError("Enter a valid 42-character 0x Hyperliquid wallet address.");
      return;
    }

    if (save) setSaving(true);
    else setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/xray", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind: "hyperliquid",
          address: trimmed,
          maxPositions: 10,
          save,
        }),
      });
      const json = (await res.json()) as {
        xray?: BookXrayPayload;
        shareId?: string | null;
        error?: string;
      };
      if (!res.ok || !json.xray) {
        throw new Error(json.error ?? `HTTP ${res.status}`);
      }
      setXray(json.xray);
      if (json.shareId) {
        setShareId(json.shareId);
      } else if (!save) {
        setShareId(null);
      }
      const first =
        json.xray.positions.find(
          (p) =>
            p.riskStatus === "crowd_fade_trap" ||
            p.riskStatus === "thesis_invalidated"
        ) ?? json.xray.positions[0];
      setExpandedKey(first ? `${first.symbol}-${first.direction}` : null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run Book X-Ray");
    } finally {
      setLoading(false);
      setSaving(false);
    }
  }

  async function runMultiAssetXray(
    positions: Array<{ symbol: string; direction: Direction; weightUsd?: number }>,
    label: string,
    save = false
  ) {
    const clean = positions
      .map((p) => ({
        symbol: p.symbol.trim().toUpperCase(),
        direction: p.direction,
        weightUsd:
          p.weightUsd && Number.isFinite(p.weightUsd) && p.weightUsd > 0
            ? p.weightUsd
            : 10_000,
      }))
      .filter((p) => p.symbol.length > 0);

    if (clean.length === 0) {
      setError("Add at least one ticker symbol to stress-test.");
      return;
    }

    if (save) setSaving(true);
    else setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/xray", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind: "multi-asset",
          label: label.trim() || "Custom Multi-Asset Book",
          positions: clean,
          save,
        }),
      });
      const json = (await res.json()) as {
        xray?: BookXrayPayload;
        shareId?: string | null;
        error?: string;
      };
      if (!res.ok || !json.xray) {
        throw new Error(json.error ?? `HTTP ${res.status}`);
      }
      setXray(json.xray);
      if (json.shareId) {
        setShareId(json.shareId);
      } else if (!save) {
        setShareId(null);
      }
      const first =
        json.xray.positions.find(
          (p) =>
            p.riskStatus === "crowd_fade_trap" ||
            p.riskStatus === "thesis_invalidated"
        ) ?? json.xray.positions[0];
      setExpandedKey(first ? `${first.symbol}-${first.direction}` : null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to run Multi-Asset X-Ray"
      );
    } finally {
      setLoading(false);
      setSaving(false);
    }
  }

  async function handleSaveSnapshot() {
    if (!xray) return;
    if (xray.kind === "hyperliquid" && xray.address) {
      await runHyperliquidXray(xray.address, true);
    } else {
      await runMultiAssetXray(
        xray.positions.map((p) => ({
          symbol: p.symbol,
          direction: p.direction,
          weightUsd: p.weightUsd,
        })),
        xray.label,
        true
      );
    }
  }

  async function requestMissingThesis(assetId: number, symbol: string) {
    setFeedbackBusy(assetId);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          assetId,
          rating: "down",
          category: "missing_thesis",
          comment: `Requested via Crux Book X-Ray for active holding ${symbol}.`,
        }),
      });
      if (res.ok) {
        setFeedbackSent((prev) => ({ ...prev, [assetId]: true }));
      }
    } finally {
      setFeedbackBusy(null);
    }
  }

  function copyText(key: string, value: string) {
    void navigator.clipboard.writeText(value).then(() => {
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    });
  }

  const shareUrl = useMemo(() => {
    if (!shareId) return "";
    if (typeof window !== "undefined") {
      return `${window.location.origin}/xray/${shareId}`;
    }
    return `/xray/${shareId}`;
  }, [shareId]);

  const tweetShareHref = useMemo(() => {
    if (!xray || !shareId) return "";
    const topTrap = xray.urgentRisks[0]
      ? `Top risk: ${xray.urgentRisks[0].slice(0, 90)}`
      : `${xray.smartMoneyAlignedCount} positions aligned with Centaur Smart Money`;
    const text = `Ran a live @centaur_io Book X-Ray with Crux:\n• Grade: ${xray.resilienceGrade} (${xray.resilienceScore}/100)\n• ${xray.analyzedPositionsCount} positions → ${xray.effectiveIndependentBets} Effective Independent Bets\n• ${topTrap}\n\nInspect full report:`;
    return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`;
  }, [xray, shareId, shareUrl]);

  const filteredPositions = useMemo(() => {
    if (!xray) return [];
    return xray.positions.filter((p) => {
      if (posFilter === "at_risk") {
        return (
          p.riskStatus === "crowd_fade_trap" ||
          p.riskStatus === "thesis_invalidated" ||
          p.riskStatus === "smart_money_opposed"
        );
      }
      if (posFilter === "smart_money") {
        return p.riskStatus === "aligned_smart_money";
      }
      if (posFilter === "uncovered") {
        return p.riskStatus === "uncovered";
      }
      return true;
    });
  }, [xray, posFilter]);

  const tone = gradeTone(xray?.resilienceGrade ?? "C");

  return (
    <div className="space-y-8">
      {/* Saved Snapshot Banner (shown on /xray/[id]) */}
      {savedSnapshot && xray && (
        <div className="flex flex-col justify-between gap-3 rounded-lg border border-[#38bdf8]/30 bg-[#38bdf8]/[0.07] px-4 py-3.5 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-[#e4e4e7]">
            <Badge variant="cobalt" className="num">
              Saved snapshot #{savedSnapshot.id}
            </Badge>
            <span>
              Captured {new Date(savedSnapshot.createdAt).toLocaleString()}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => copyText("snap-url", shareUrl)}
            >
              {copiedKey === "snap-url" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Link copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy share link</span>
                </>
              )}
            </Button>
            {tweetShareHref && (
              <a
                href={tweetShareHref}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ variant: "default", size: "sm" }))}
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Share to X</span>
              </a>
            )}
            <Link
              href="/xray"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              <span>Run live X-Ray</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Studio Header */}
      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-2">
            <h1 className="font-display text-[32px] font-semibold leading-[1.08] tracking-[-0.035em] text-[#f4f5f7] sm:text-[34px]">
              Live book X-ray
            </h1>
            <p className="text-[14.5px] leading-relaxed text-[#a1a1aa]">
              {xray ? (
                <>
                  Stress-testing{" "}
                  <span className="font-medium text-[#f4f5f7]">
                    {xray.address ? shortAddr(xray.address) : xray.label}
                  </span>{" "}
                  against Centaur v2 Position Intelligence.{" "}
                  <span className="num font-semibold text-white">
                    {xray.analyzedPositionsCount}
                  </span>{" "}
                  open positions compress into{" "}
                  <span className={cn("num font-semibold", tone.text)}>
                    {xray.effectiveIndependentBets} effective independent bets
                  </span>
                  .
                </>
              ) : (
                "Paste any live Hyperliquid wallet or build a multi-asset portfolio to uncover hidden trader crowding, crowd fade traps, and active wrong-if tripwires."
              )}
            </p>
          </div>

          {/* Clean inline KPI strip */}
          {xray && (
            <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-white/[0.07] pt-4 sm:flex sm:flex-wrap sm:items-center sm:gap-7 lg:border-t-0 lg:pt-0">
              <div>
                <div className="text-[12px] text-[#a1a1aa]">Resilience grade</div>
                <div
                  className={cn(
                    "num mt-0.5 text-[24px] font-semibold tracking-tight",
                    tone.text
                  )}
                >
                  {xray.resilienceGrade}
                  <span className="ml-1.5 text-[13px] font-normal text-[#a1a1aa]">
                    ({xray.resilienceScore})
                  </span>
                </div>
              </div>
              <div className="hidden h-8 w-px bg-white/[0.07] sm:block" />
              <div>
                <div className="text-[12px] text-[#a1a1aa]">
                  Independent bets
                </div>
                <div className="num mt-0.5 text-[24px] font-semibold tracking-tight text-white">
                  {xray.effectiveIndependentBets}
                  <span className="text-[14px] font-normal text-[#a1a1aa]">
                    /{xray.analyzedPositionsCount}
                  </span>
                </div>
              </div>
              <div className="hidden h-8 w-px bg-white/[0.07] sm:block" />
              <div>
                <div className="text-[12px] text-[#a1a1aa]">Crowd traps</div>
                <div
                  className={cn(
                    "num mt-0.5 text-[24px] font-semibold tracking-tight",
                    xray.crowdFadeTrapCount > 0
                      ? "text-rose-400"
                      : "text-emerald-400"
                  )}
                >
                  {xray.crowdFadeTrapCount}
                </div>
              </div>
              <div className="hidden h-8 w-px bg-white/[0.07] sm:block" />
              <div>
                <div className="text-[12px] text-[#a1a1aa]">Smart money</div>
                <div className="num mt-0.5 text-[24px] font-semibold tracking-tight text-emerald-400">
                  {xray.smartMoneyAlignedCount}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Dual-Mode Input Deck (hidden on static snapshot route so snapshot stays crisp) */}
        {!savedSnapshot && (
          <Card className="p-5">
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <TabsList>
                  <TabsTrigger
                    active={mode === "hyperliquid"}
                    onClick={() => setMode("hyperliquid")}
                  >
                    Hyperliquid wallet
                  </TabsTrigger>
                  <TabsTrigger
                    active={mode === "multi-asset"}
                    onClick={() => setMode("multi-asset")}
                  >
                    Multi-asset builder
                  </TabsTrigger>
                </TabsList>

                <div className="flex flex-wrap items-center gap-2">
                  {multiAssetPresets.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setMode("multi-asset");
                        setBookLabel(preset.label);
                        if (preset.positions) {
                          setManualRows(
                            preset.positions.map((pos, idx) => ({
                              id: `${preset.id}-${idx}`,
                              symbol: pos.symbol,
                              direction: pos.direction,
                              weightUsd: String(pos.weightUsd ?? 10_000),
                            }))
                          );
                          void runMultiAssetXray(preset.positions, preset.label);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[12px] font-medium text-[#d4d4d8] transition-colors hover:bg-white/[0.06] hover:text-white cursor-pointer"
                    >
                      <Layers className="h-3.5 w-3.5 text-[#38bdf8]" />
                      <span>{preset.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {mode === "hyperliquid" ? (
                <>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void runHyperliquidXray(addressInput);
                    }}
                    className="grid grid-cols-1 gap-3 md:grid-cols-12"
                  >
                    <div className="md:col-span-9">
                      <Input
                        value={addressInput}
                        onChange={(e) => setAddressInput(e.target.value)}
                        placeholder="Paste any 0x Hyperliquid mainnet wallet address..."
                        aria-label="Hyperliquid wallet address"
                        className="num text-[13px]"
                      />
                    </div>
                    <div className="md:col-span-3">
                      <Button type="submit" disabled={loading} className="w-full">
                        {loading ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Scanning wallet...</span>
                          </>
                        ) : (
                          <>
                            <Wallet className="h-4 w-4" />
                            <span>Run Book X-Ray</span>
                          </>
                        )}
                      </Button>
                    </div>
                  </form>

                  {hyperliquidPresets.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[12px] text-[#a1a1aa]">
                        Live Hyperliquid whales:
                      </span>
                      {hyperliquidPresets.map((whale) => {
                        const isActive =
                          xray?.address?.toLowerCase() ===
                          whale.address?.toLowerCase();
                        return (
                          <button
                            key={whale.id}
                            type="button"
                            onClick={() => {
                              if (!whale.address) return;
                              setAddressInput(whale.address);
                              void runHyperliquidXray(whale.address);
                            }}
                            className={cn(
                              "rounded-md border px-2.5 py-1 text-[12px] font-medium transition-colors cursor-pointer",
                              isActive
                                ? "border-[#38bdf8]/40 bg-[#38bdf8]/[0.09] text-[#7dd3fc]"
                                : "border-white/[0.08] bg-white/[0.03] text-[#d4d4d8] hover:bg-white/[0.06] hover:text-white"
                            )}
                          >
                            {whale.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-8">
                      <Input
                        value={bookLabel}
                        onChange={(e) => setBookLabel(e.target.value)}
                        placeholder="Portfolio name (e.g. Q1 Macro & AI Book)"
                        aria-label="Portfolio label"
                      />
                    </div>
                    <div className="flex gap-2 sm:col-span-4">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                          setManualRows((rows) => [
                            ...rows,
                            {
                              id: `row-${Date.now()}`,
                              symbol: "",
                              direction: "long",
                              weightUsd: "15000",
                            },
                          ])
                        }
                        className="flex-1"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Add row</span>
                      </Button>
                      <Button
                        type="button"
                        disabled={loading}
                        onClick={() =>
                          void runMultiAssetXray(
                            manualRows.map((r) => ({
                              symbol: r.symbol,
                              direction: r.direction,
                              weightUsd: Number(r.weightUsd) || 10_000,
                            })),
                            bookLabel
                          )
                        }
                        className="flex-1"
                      >
                        {loading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <span>Run X-Ray</span>
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                    {manualRows.map((row) => (
                      <div
                        key={row.id}
                        className="flex items-center gap-2 rounded-lg border border-white/[0.07] bg-[#090a0e]/80 p-2"
                      >
                        <Input
                          value={row.symbol}
                          onChange={(e) =>
                            setManualRows((prev) =>
                              prev.map((r) =>
                                r.id === row.id
                                  ? { ...r, symbol: e.target.value.toUpperCase() }
                                  : r
                              )
                            )
                          }
                          placeholder="NVDA"
                          className="num h-8 w-24 text-[12.5px] uppercase"
                        />
                        <div className="flex rounded-md border border-white/[0.08] bg-[#090a0e] p-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              setManualRows((prev) =>
                                prev.map((r) =>
                                  r.id === row.id ? { ...r, direction: "long" } : r
                                )
                              )
                            }
                            className={cn(
                              "rounded px-2 py-1 text-[11.5px] font-semibold cursor-pointer",
                              row.direction === "long"
                                ? "bg-emerald-500/20 text-emerald-300"
                                : "text-[#a1a1aa]"
                            )}
                          >
                            Long
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setManualRows((prev) =>
                                prev.map((r) =>
                                  r.id === row.id
                                    ? { ...r, direction: "short" }
                                    : r
                                )
                              )
                            }
                            className={cn(
                              "rounded px-2 py-1 text-[11.5px] font-semibold cursor-pointer",
                              row.direction === "short"
                                ? "bg-rose-500/20 text-rose-300"
                                : "text-[#a1a1aa]"
                            )}
                          >
                            Short
                          </button>
                        </div>
                        <Input
                          value={row.weightUsd}
                          onChange={(e) =>
                            setManualRows((prev) =>
                              prev.map((r) =>
                                r.id === row.id
                                  ? { ...r, weightUsd: e.target.value }
                                  : r
                              )
                            )
                          }
                          placeholder="USD"
                          className="num h-8 flex-1 text-[12.5px]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setManualRows((prev) =>
                              prev.length > 1
                                ? prev.filter((r) => r.id !== row.id)
                                : prev
                            )
                          }
                          aria-label="Remove position"
                          className="rounded-md p-1.5 text-[#a1a1aa] hover:bg-white/[0.06] hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-[13px] text-rose-300">
                  {error}
                </div>
              )}
            </div>
          </Card>
        )}
      </section>

      {/* Primary Focal Workspace: Hidden Overlap Studio (7 cols) + Ambient Resilience Dossier (5 cols) */}
      {xray && (
        <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          {/* Left: Effective Independent Bets & Hidden Overlap Matrix */}
          <Card className="flex flex-col justify-between p-5 lg:col-span-7">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-white">
                    Hidden trader &amp; thesis overlap
                  </h2>
                  <p className="mt-0.5 text-[13px] text-[#a1a1aa]">
                    Measures whether separate tickers are held by the exact same
                    Centaur trader cohort and macro thesis.
                  </p>
                </div>
                <Badge variant="cobalt" className="num">
                  {xray.diversificationRatioPct}% diversification
                </Badge>
              </div>

              {/* Effective Independent Bets Gauge */}
              <div className="rounded-lg border border-white/[0.08] bg-[#090a0e]/90 p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <span className="num text-[26px] font-bold text-white">
                      {xray.effectiveIndependentBets}
                    </span>
                    <span className="ml-2 text-[13px] text-[#a1a1aa]">
                      effective independent bets across{" "}
                      <span className="num font-semibold text-[#e4e4e7]">
                        {xray.analyzedPositionsCount}
                      </span>{" "}
                      analyzed positions
                    </span>
                  </div>
                  <span className="num text-[12px] text-[#a1a1aa]">
                    {xray.totalOpenPositions > xray.analyzedPositionsCount
                      ? `Top ${xray.analyzedPositionsCount} of ${xray.totalOpenPositions} open perps`
                      : `${xray.coveredPositionsCount}/${xray.analyzedPositionsCount} Centaur covered`}
                  </span>
                </div>

                <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/[0.07]">
                  <div
                    className={cn("h-full rounded-full transition-[width] duration-300", tone.bar)}
                    style={{
                      width: `${Math.max(
                        6,
                        Math.min(100, xray.diversificationRatioPct)
                      )}%`,
                    }}
                  />
                </div>
                <div className="mt-2 flex justify-between text-[11.5px] text-[#a1a1aa]">
                  <span>1.0 (Single crowded bet)</span>
                  <span>
                    {xray.analyzedPositionsCount}.0 (Fully uncorrelated book)
                  </span>
                </div>
              </div>

              {/* Pairwise Overlap Rows */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[12px] font-medium text-[#a1a1aa] px-1">
                  <span>Most correlated holding pairs</span>
                  <span>Cohort overlap</span>
                </div>

                {xray.overlapPairs.length === 0 ? (
                  <div className="rounded-lg border border-white/[0.07] bg-[#090a0e]/70 px-4 py-6 text-center text-[13px] text-[#a1a1aa]">
                    No significant hidden trader or thesis overlap detected
                    between analyzed positions.
                  </div>
                ) : (
                  xray.overlapPairs.slice(0, 6).map((pair) => {
                    const severe = pair.similarityPct >= 65;
                    const moderate = pair.similarityPct >= 40 && !severe;
                    return (
                      <div
                        key={`${pair.symbolA}-${pair.directionA}-${pair.symbolB}-${pair.directionB}`}
                        className="rounded-lg border border-white/[0.07] bg-[#090a0e]/80 px-4 py-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="num text-[13.5px] font-semibold text-white">
                              {pair.symbolA}
                            </span>
                            <Badge
                              variant={
                                pair.directionA === "long"
                                  ? "emerald"
                                  : "crimson"
                              }
                            >
                              {pair.directionA === "long" ? "Long" : "Short"}
                            </Badge>
                            <span className="text-[#a1a1aa]">↔</span>
                            <span className="num text-[13.5px] font-semibold text-white">
                              {pair.symbolB}
                            </span>
                            <Badge
                              variant={
                                pair.directionB === "long"
                                  ? "emerald"
                                  : "crimson"
                              }
                            >
                              {pair.directionB === "long" ? "Long" : "Short"}
                            </Badge>
                          </div>

                          <span
                            className={cn(
                              "num text-[13.5px] font-semibold",
                              severe
                                ? "text-rose-400"
                                : moderate
                                  ? "text-amber-300"
                                  : "text-[#38bdf8]"
                            )}
                          >
                            {pair.similarityPct}% overlap
                          </span>
                        </div>

                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                          <div
                            className={cn(
                              "h-full rounded-full",
                              severe
                                ? "bg-rose-500"
                                : moderate
                                  ? "bg-amber-400"
                                  : "bg-[#38bdf8]"
                            )}
                            style={{ width: `${Math.min(100, pair.similarityPct)}%` }}
                          />
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#a1a1aa]">
                          <span>{pair.sharedReason}</span>
                          <span className="num">
                            {pair.sharedTradersCount} shared Centaur traders
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </Card>

          {/* Right: Ambient Resilience Dossier & Shareable PNG Card */}
          <Card
            className={cn(
              "flex flex-col justify-between overflow-hidden p-5 lg:col-span-5",
              tone.wash
            )}
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[19px] font-bold tracking-tight text-white">
                    {xray.kind === "hyperliquid"
                      ? shortAddr(xray.address)
                      : xray.label}
                  </h2>
                  <p className="mt-0.5 text-[13px] text-[#a1a1aa]">
                    {tone.label}
                  </p>
                </div>

                <div
                  className={cn(
                    "num flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border text-[28px] font-bold",
                    tone.border,
                    tone.bg,
                    tone.text
                  )}
                >
                  {xray.resilienceGrade}
                </div>
              </div>

              {/* Book Telemetry Grid */}
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-white/[0.08] bg-[#090a0e]/90 p-3.5">
                <div>
                  <div className="text-[11.5px] text-[#a1a1aa]">
                    Total notional
                  </div>
                  <div className="num mt-0.5 text-[15px] font-semibold text-white">
                    {formatUsd(xray.totalNotionalUsd)}
                  </div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[#a1a1aa]">
                    Unrealized PnL
                  </div>
                  <div
                    className={cn(
                      "num mt-0.5 text-[15px] font-semibold",
                      xray.totalUnrealizedPnlUsd === null
                        ? "text-[#a1a1aa]"
                        : xray.totalUnrealizedPnlUsd >= 0
                          ? "text-emerald-400"
                          : "text-rose-400"
                    )}
                  >
                    {formatUsd(xray.totalUnrealizedPnlUsd, true)}
                  </div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[#a1a1aa]">
                    Account equity
                  </div>
                  <div className="num mt-0.5 text-[15px] font-semibold text-[#e4e4e7]">
                    {formatUsd(xray.accountValueUsd)}
                  </div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[#a1a1aa]">
                    Centaur coverage
                  </div>
                  <div className="num mt-0.5 text-[15px] font-semibold text-[#e4e4e7]">
                    {xray.coveredPositionsCount} / {xray.analyzedPositionsCount}
                  </div>
                </div>
              </div>

              {/* Urgent Book Risks */}
              <div className="rounded-md border border-white/[0.07] border-l-2 border-l-[#fb7185]/70 bg-[#090a0e] p-4">
                <div className="flex items-center gap-2 text-[12.5px] font-semibold text-rose-300">
                  <ShieldAlert className="h-4 w-4" />
                  <span>Urgent book risks ({xray.urgentRisks.length})</span>
                </div>
                {xray.urgentRisks.length === 0 ? (
                  <p className="mt-2 text-[12.5px] text-[#d4d4d8]">
                    No acute crowd-fade traps or invalidated theses flagged
                    right now.
                  </p>
                ) : (
                  <ul className="mt-2.5 space-y-2 text-[12.5px] leading-relaxed text-[#e4e4e7]">
                    {xray.urgentRisks.slice(0, 4).map((risk, idx) => (
                      <li key={idx} className="flex gap-2">
                        <span className="num text-rose-400">{idx + 1}.</span>
                        <span>{risk}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Shareable Snapshot Card Preview (unlocked once saved or on /xray/[id]) */}
              {shareId && (
                <div className="space-y-2.5 rounded-lg border border-[#38bdf8]/30 bg-[#38bdf8]/[0.07] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12.5px] font-semibold text-[#bae6fd]">
                      Shareable PNG X-Ray Card ready
                    </span>
                    <a
                      href={`/api/xray/${shareId}/og`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11.5px] text-[#7dd3fc] hover:text-[#bae6fd]"
                    >
                      <span>Open PNG</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>

                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/xray/${shareId}/og`}
                    alt="Crux Book X-Ray OG Card Preview"
                    className="w-full rounded-md border border-white/[0.1]"
                  />

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <Link
                      href={`/xray/${shareId}`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "flex-1"
                      )}
                    >
                      <span>Open /xray/{shareId}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyText("card-link", shareUrl)}
                    >
                      {copiedKey === "card-link" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </Button>
                    {tweetShareHref && (
                      <a
                        href={tweetShareHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                          buttonVariants({ variant: "default", size: "sm" })
                        )}
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        <span>Share to X</span>
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Action Footer */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-white/[0.07] pt-4">
              <Button
                variant="default"
                className="flex-1"
                onClick={() =>
                  setAiContext({
                    mode: "xray",
                    address: xray.address ?? undefined,
                    label: xray.label,
                    positions:
                      xray.kind === "multi-asset"
                        ? xray.positions.map((p) => ({
                            symbol: p.symbol,
                            direction: p.direction,
                            weightUsd: p.weightUsd,
                          }))
                        : undefined,
                    title: `${xray.address ? shortAddr(xray.address) : xray.label} (Grade ${xray.resilienceGrade})`,
                  })
                }
              >
                <Crosshair className="h-4 w-4" />
                <span>Red-team book</span>
              </Button>
              {!savedSnapshot && (
                <Button
                  variant="outline"
                  disabled={saving}
                  onClick={() => void handleSaveSnapshot()}
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="h-3.5 w-3.5" />
                      <span>{shareId ? "Re-save Card" : "Save & Share Card"}</span>
                    </>
                  )}
                </Button>
              )}
            </div>
          </Card>
        </section>
      )}

      {/* Position-by-Position Forensic Breakdown */}
      {xray && (
        <section className="space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-white">
                Position-by-position forensic audit
              </h2>
              <p className="mt-0.5 text-[13.5px] text-[#a1a1aa]">
                Expand any holding to inspect Centaur Smart Money alignment,
                opposing crux debates, and active wrong-if tripwires.
              </p>
            </div>

            <TabsList>
              <TabsTrigger
                active={posFilter === "all"}
                onClick={() => setPosFilter("all")}
              >
                All ({xray.positions.length})
              </TabsTrigger>
              <TabsTrigger
                active={posFilter === "at_risk"}
                onClick={() => setPosFilter("at_risk")}
              >
                At risk (
                {
                  xray.positions.filter(
                    (p) =>
                      p.riskStatus === "crowd_fade_trap" ||
                      p.riskStatus === "thesis_invalidated" ||
                      p.riskStatus === "smart_money_opposed"
                  ).length
                }
                )
              </TabsTrigger>
              <TabsTrigger
                active={posFilter === "smart_money"}
                onClick={() => setPosFilter("smart_money")}
              >
                Smart money ({xray.smartMoneyAlignedCount})
              </TabsTrigger>
              <TabsTrigger
                active={posFilter === "uncovered"}
                onClick={() => setPosFilter("uncovered")}
              >
                Uncovered (
                {xray.positions.filter((p) => p.riskStatus === "uncovered").length}
                )
              </TabsTrigger>
            </TabsList>
          </div>

          <Card className="divide-y divide-white/[0.06] overflow-hidden">
            {filteredPositions.length === 0 ? (
              <div className="px-5 py-8 text-center text-[13px] text-[#a1a1aa]">
                No positions match this filter.
              </div>
            ) : (
              filteredPositions.map((pos: XrayPositionReport) => {
                const rowKey = `${pos.symbol}-${pos.direction}`;
                const expanded = expandedKey === rowKey;
                const meta = riskStatusMeta(pos.riskStatus);
                const missingThesisAssetId =
                  !pos.supportingThesis && pos.centaurAsset
                    ? pos.centaurAsset.id
                    : null;

                return (
                  <div key={rowKey} className="transition-colors">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedKey((prev) =>
                          prev === rowKey ? null : rowKey
                        )
                      }
                      className="flex w-full flex-wrap items-center justify-between gap-4 px-5 py-4 text-left hover:bg-white/[0.025] cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-[200px]">
                        <span className="num text-[15px] font-bold text-white">
                          {pos.symbol}
                        </span>
                        <Badge
                          variant={
                            pos.direction === "long" ? "emerald" : "crimson"
                          }
                        >
                          {pos.direction === "long" ? "Long" : "Short"}
                        </Badge>
                        {pos.leverage !== null && (
                          <span className="num rounded bg-white/[0.05] px-1.5 py-0.5 text-[11px] text-[#d4d4d8]">
                            {pos.leverage.toFixed(1)}x
                          </span>
                        )}
                        <span className="text-[12.5px] text-[#a1a1aa]">
                          {pos.weightPct}% weight
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                        <div className="text-right">
                          <div className="text-[11px] text-[#a1a1aa]">
                            Notional
                          </div>
                          <div className="num text-[13px] font-medium text-[#e4e4e7]">
                            {formatUsd(pos.weightUsd)}
                          </div>
                        </div>

                        {pos.unrealizedPnlUsd !== null && (
                          <div className="text-right">
                            <div className="text-[11px] text-[#a1a1aa]">
                              uPnL
                            </div>
                            <div
                              className={cn(
                                "num text-[13px] font-medium",
                                pos.unrealizedPnlUsd >= 0
                                  ? "text-emerald-400"
                                  : "text-rose-400"
                              )}
                            >
                              {formatUsd(pos.unrealizedPnlUsd, true)}
                            </div>
                          </div>
                        )}

                        <div className="text-right">
                          <div className="text-[11px] text-[#a1a1aa]">
                            Health
                          </div>
                          <div
                            className={cn(
                              "num text-[13px] font-semibold",
                              pos.positionScore >= 65
                                ? "text-emerald-400"
                                : pos.positionScore >= 40
                                  ? "text-amber-300"
                                  : "text-rose-400"
                            )}
                          >
                            {pos.positionScore}/100
                          </div>
                        </div>

                        <Badge variant={meta.variant}>{meta.label}</Badge>

                        {expanded ? (
                          <ChevronUp className="h-4 w-4 text-[#a1a1aa]" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-[#a1a1aa]" />
                        )}
                      </div>
                    </button>

                    {expanded && (
                      <div className="border-t border-white/[0.06] bg-[#090a0e]/90 px-5 py-4 space-y-4">
                        {/* Telemetry row */}
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                          <div className="rounded-lg border border-white/[0.07] bg-[#0c0d11] p-3">
                            <div className="text-[11.5px] text-[#a1a1aa]">
                              Centaur open book
                            </div>
                            <div className="num mt-0.5 text-[13.5px] font-semibold text-white">
                              {pos.centaurOpenLongs}L / {pos.centaurOpenShorts}S
                            </div>
                          </div>
                          <div className="rounded-lg border border-white/[0.07] bg-[#0c0d11] p-3">
                            <div className="text-[11.5px] text-[#a1a1aa]">
                              Talk-only views
                            </div>
                            <div className="num mt-0.5 text-[13.5px] font-semibold text-white">
                              {pos.talkViewsCount} views
                            </div>
                          </div>
                          <div className="rounded-lg border border-white/[0.07] bg-[#0c0d11] p-3">
                            <div className="text-[11.5px] text-[#a1a1aa]">
                              Entry / Mark
                            </div>
                            <div className="num mt-0.5 text-[13.5px] font-semibold text-[#e4e4e7]">
                              {pos.entryPrice !== null
                                ? `${formatPrice(pos.entryPrice)} → ${formatPrice(pos.markPrice)}`
                                : "Manual book"}
                            </div>
                          </div>
                          <div className="rounded-lg border border-white/[0.07] bg-[#0c0d11] p-3">
                            <div className="text-[11.5px] text-[#a1a1aa]">
                              Crowd fade signal
                            </div>
                            <div
                              className={cn(
                                "num mt-0.5 text-[13.5px] font-semibold",
                                pos.crowdFadeAgainst
                                  ? "text-rose-400"
                                  : "text-emerald-400"
                              )}
                            >
                              {pos.crowdFadeAgainst
                                ? `Active (${pos.crowdFadeOpenReturnPct !== null ? `${pos.crowdFadeOpenReturnPct.toFixed(1)}%` : "Crowded"})`
                                : "Clear"}
                            </div>
                          </div>
                        </div>

                        {/* Supporting Thesis, Opposing Crux, and Invalidation */}
                        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                          {pos.supportingThesis && (
                            <div className="rounded-lg border border-white/[0.08] bg-[#0c0d11] p-3.5 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[12px] font-semibold text-[#d4d4d8]">
                                  Aligned thesis ({pos.supportingThesis.backerCount}{" "}
                                  backers)
                                </span>
                                <Link
                                  href={`/debates/${pos.supportingThesis.id}`}
                                  className="inline-flex items-center gap-1 text-[12px] text-[#38bdf8] hover:text-[#7dd3fc]"
                                >
                                  <span>Inspect debate</span>
                                  <ArrowUpRight className="h-3 w-3" />
                                </Link>
                              </div>
                              <p className="text-[13.5px] font-medium text-white">
                                {pos.supportingThesis.title}
                              </p>
                              {pos.supportingThesis.wrongIf && (
                                <div className="rounded-md border border-amber-500/25 bg-amber-500/[0.06] px-3 py-2 text-[12px] text-amber-200">
                                  <span className="font-semibold">
                                    Wrong if:{" "}
                                  </span>
                                  {pos.supportingThesis.wrongIf}
                                </div>
                              )}
                            </div>
                          )}

                          {pos.opposingThesis && (
                            <div className="rounded-md border border-white/[0.07] border-l-2 border-l-[#fb7185]/70 bg-[#090a0e] p-3.5 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[12px] font-semibold text-rose-300">
                                  Opposing crux counter-thesis (
                                  {pos.opposingThesis.backerCount} backers)
                                </span>
                                <Link
                                  href={`/debates/${pos.opposingThesis.id}`}
                                  className="inline-flex items-center gap-1 text-[12px] text-rose-300 hover:text-rose-200"
                                >
                                  <span>Open Courtroom</span>
                                  <ArrowUpRight className="h-3 w-3" />
                                </Link>
                              </div>
                              <p className="text-[13.5px] font-medium text-white">
                                {pos.opposingThesis.title}
                              </p>
                              {pos.opposingThesis.crux && (
                                <p className="text-[12px] text-[#d4d4d8]">
                                  Crux: {pos.opposingThesis.crux}
                                </p>
                              )}
                            </div>
                          )}
                        </div>

                        {pos.recentInvalidatedThesis && (
                          <div className="flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-[12.5px] text-rose-200">
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                            <div>
                              <span className="font-semibold">
                                Recently invalidated thesis:{" "}
                              </span>
                              {pos.recentInvalidatedThesis.title}
                              {pos.recentInvalidatedThesis.reason
                                ? ` — ${pos.recentInvalidatedThesis.reason}`
                                : ""}
                            </div>
                          </div>
                        )}

                        {/* Position flags & actions */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {pos.flags.map((flag, idx) => (
                              <Badge key={idx} variant="secondary">
                                {flag}
                              </Badge>
                            ))}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {missingThesisAssetId && (
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={
                                  feedbackBusy === missingThesisAssetId ||
                                  Boolean(feedbackSent[missingThesisAssetId])
                                }
                                onClick={() =>
                                  void requestMissingThesis(
                                    missingThesisAssetId,
                                    pos.symbol
                                  )
                                }
                              >
                                {feedbackSent[missingThesisAssetId] ? (
                                  <>
                                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                                    <span>Requested on Centaur</span>
                                  </>
                                ) : feedbackBusy === missingThesisAssetId ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    <span>Sending...</span>
                                  </>
                                ) : (
                                  <span>Request missing thesis</span>
                                )}
                              </Button>
                            )}

                            <Link
                              href={`/gate?asset=${encodeURIComponent(pos.symbol)}&direction=${pos.direction}${xray.address ? `&wallet=${encodeURIComponent(xray.address)}` : ""}`}
                              className={cn(
                                buttonVariants({
                                  variant: "outline",
                                  size: "sm",
                                })
                              )}
                            >
                              <span>Run Pre-Trade Gate</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </Card>
        </section>
      )}

      <AiAnalystDrawer
        open={Boolean(aiContext)}
        onClose={() => setAiContext(null)}
        context={aiContext}
      />
    </div>
  );
}
