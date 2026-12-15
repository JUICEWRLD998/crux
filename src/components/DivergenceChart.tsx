"use client";

import type { ScoredThesis } from "@/lib/crux/conviction";
import { formatSigned } from "./TerminalPrimitives";

interface DivergenceChartProps {
  theses: ScoredThesis[];
  selectedId: number | null;
  onSelect: (thesis: ScoredThesis) => void;
}

/**
 * Dumbbell Divergence Chart: compares Centaur popularity Reach (0-100) against
 * CRUX verified Evidence (0-100) on one shared horizontal instrument axis per thesis.
 * Eliminates scatter crowding and makes Reach-vs-Evidence gaps readable in 2 seconds.
 */
export function DivergenceChart({
  theses,
  selectedId,
  onSelect,
}: DivergenceChartProps) {
  const ranked = [...theses]
    .sort((a, b) => Math.abs(b.divergenceDelta) - Math.abs(a.divergenceDelta))
    .slice(0, 7);

  return (
    <div className="space-y-2">
      {/* Shared axis scale header */}
      <div className="grid grid-cols-12 items-center gap-3 px-3 pb-1 text-[11px] text-slate-400">
        <div className="col-span-4 font-[family-name:var(--font-mono)] uppercase tracking-[0.06em]">
          Asset &amp; thesis
        </div>
        <div className="col-span-6 flex justify-between font-[family-name:var(--font-mono)]">
          <span>0</span>
          <span>25</span>
          <span>50</span>
          <span>75</span>
          <span>100</span>
        </div>
        <div className="col-span-2 text-right font-[family-name:var(--font-mono)] uppercase tracking-[0.06em]">
          Gap
        </div>
      </div>

      <div className="space-y-1">
        {ranked.map((t) => {
          const isSelected = t.id === selectedId;
          const reach = Math.max(0, Math.min(100, t.reachScore));
          const ev = Math.max(0, Math.min(100, t.evidenceScore));
          const leftPct = Math.min(reach, ev);
          const widthPct = Math.max(1.5, Math.abs(reach - ev));
          const isTrap = ev < reach - 8;
          const isConstructive = ev >= reach;

          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelect(t)}
              className={`group grid w-full grid-cols-12 items-center gap-3 rounded-[7px] border px-3 py-2.5 text-left transition-all cursor-pointer ${
                isSelected
                  ? "border-[var(--color-accent)] bg-white/[0.08]"
                  : "border-transparent bg-white/[0.025] hover:border-white/10 hover:bg-white/[0.05]"
              }`}
            >
              {/* Asset label */}
              <div className="col-span-4 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="num text-[13px] font-semibold text-white">
                    {t.asset.symbol}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-medium uppercase ${
                      t.side === "long"
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-rose-500/15 text-rose-300"
                    }`}
                  >
                    {t.side}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11.5px] text-slate-400">
                  {t.title}
                </p>
              </div>

              {/* Dumbbell track (0..100) */}
              <div className="col-span-6">
                <div className="relative h-6 w-full">
                  {/* Faint grid ticks */}
                  {[0, 25, 50, 75, 100].map((tick) => (
                    <span
                      key={tick}
                      style={{ left: `${tick}%` }}
                      className="pointer-events-none absolute top-1 bottom-1 w-px bg-white/[0.08]"
                    />
                  ))}
                  {/* Baseline track */}
                  <div className="absolute top-1/2 right-0 left-0 h-[2px] -translate-y-1/2 rounded-full bg-white/10" />
                  {/* Tension span between Evidence & Reach */}
                  <div
                    style={{
                      left: `${leftPct}%`,
                      width: `${widthPct}%`,
                    }}
                    className={`absolute top-1/2 h-[4px] -translate-y-1/2 rounded-full ${
                      isTrap
                        ? "bg-rose-500/75"
                        : isConstructive
                          ? "bg-emerald-400/80"
                          : "bg-blue-400/75"
                    }`}
                  />
                  {/* Reach marker (hollow slate ring) */}
                  <span
                    style={{ left: `${reach}%` }}
                    title={`Centaur Reach: ${reach.toFixed(1)}`}
                    className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-300 bg-[#0d1320]"
                  />
                  {/* Evidence marker (solid polarity dot) */}
                  <span
                    style={{ left: `${ev}%` }}
                    title={`Verified Evidence: ${ev.toFixed(1)}`}
                    className={`absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#0d1320] ${
                      isTrap
                        ? "bg-rose-400"
                        : isConstructive
                          ? "bg-emerald-400"
                          : "bg-blue-400"
                    }`}
                  />
                </div>
              </div>

              {/* Delta column */}
              <div className="col-span-2 text-right">
                <div
                  className={`num text-[13px] font-semibold ${
                    isTrap
                      ? "text-rose-400"
                      : isConstructive
                        ? "text-emerald-400"
                        : "text-slate-200"
                  }`}
                >
                  {formatSigned(t.divergenceDelta)}
                </div>
                <div className="num text-[10.5px] text-slate-400">
                  {ev.toFixed(0)} vs {reach.toFixed(0)}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Inline legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-[11.5px] text-slate-400">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-slate-300 bg-[#0d1320]" />
            Centaur popularity reach
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
            Verified evidence (hype trap)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            Verified evidence (constructive)
          </span>
        </div>
        <span className="num">Click any row to inspect dossier</span>
      </div>
    </div>
  );
}
