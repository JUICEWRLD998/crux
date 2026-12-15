"use client";

import type { ScoredThesis } from "@/lib/crux/conviction";
import { formatSigned } from "./TerminalPrimitives";

interface DivergenceChartProps {
  theses: ScoredThesis[];
  selectedId: number | null;
  onSelect: (thesis: ScoredThesis) => void;
}

export function DivergenceChart({
  theses,
  selectedId,
  onSelect,
}: DivergenceChartProps) {
  const ranked = [...theses]
    .sort((a, b) => Math.abs(b.divergenceDelta) - Math.abs(a.divergenceDelta))
    .slice(0, 7);

  return (
    <div className="space-y-2.5">
      {/* Clean sentence-case axis header */}
      <div className="grid grid-cols-12 items-center gap-3 px-3 pb-1 text-[12px] font-medium text-slate-400">
        <div className="col-span-4">Asset and thesis</div>
        <div className="col-span-6 flex justify-between num text-[11px]">
          <span>0</span>
          <span>25</span>
          <span>50</span>
          <span>75</span>
          <span>100</span>
        </div>
        <div className="col-span-2 text-right">Gap</div>
      </div>

      <div className="space-y-1.5">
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
              className={`group grid w-full grid-cols-12 items-center gap-3 rounded-lg border px-3.5 py-2 text-left transition-all duration-150 cursor-pointer ${
                isSelected
                  ? "border-blue-500/60 bg-blue-500/[0.09] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                  : "border-slate-800/70 bg-[#090d16]/80 hover:border-slate-700 hover:bg-white/[0.03]"
              }`}
            >
              {/* Asset label */}
              <div className="col-span-4 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="num text-[13.5px] font-semibold text-white">
                    {t.asset.symbol}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                      t.side === "long"
                        ? "bg-emerald-500/12 text-emerald-300"
                        : "bg-rose-500/12 text-rose-300"
                    }`}
                  >
                    {t.side === "long" ? "Long" : "Short"}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[12px] text-slate-400">
                  {t.title}
                </p>
              </div>

              {/* Dumbbell instrument scale (0..100) */}
              <div className="col-span-6">
                <div className="relative h-6 w-full">
                  {[0, 25, 50, 75, 100].map((tick) => (
                    <span
                      key={tick}
                      style={{ left: `${tick}%` }}
                      className="pointer-events-none absolute top-1 bottom-1 w-px bg-slate-800"
                    />
                  ))}
                  <div className="absolute top-1/2 right-0 left-0 h-[2px] -translate-y-1/2 rounded-full bg-slate-800" />
                  <div
                    style={{
                      left: `${leftPct}%`,
                      width: `${widthPct}%`,
                    }}
                    className={`absolute top-1/2 h-[4px] -translate-y-1/2 rounded-full ${
                      isTrap
                        ? "bg-gradient-to-r from-rose-500 to-rose-400/70"
                        : isConstructive
                          ? "bg-gradient-to-r from-emerald-500 to-emerald-400"
                          : "bg-blue-400/80"
                    }`}
                  />
                  {/* Reach marker (hollow slate ring) */}
                  <span
                    style={{ left: `${reach}%` }}
                    title={`Centaur reach: ${reach.toFixed(1)}`}
                    className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-300 bg-[#0d121d]"
                  />
                  {/* Evidence marker (solid semantic dot) */}
                  <span
                    style={{ left: `${ev}%` }}
                    title={`Verified evidence: ${ev.toFixed(1)}`}
                    className={`absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#0d121d] ${
                      isTrap
                        ? "bg-rose-400 shadow-[0_0_10px_rgba(244,63,94,0.55)]"
                        : isConstructive
                          ? "bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.55)]"
                          : "bg-blue-400"
                    }`}
                  />
                </div>
              </div>

              {/* Delta readout */}
              <div className="col-span-2 text-right">
                <div
                  className={`num text-[13.5px] font-semibold ${
                    isTrap
                      ? "text-rose-400"
                      : isConstructive
                        ? "text-emerald-400"
                        : "text-slate-200"
                  }`}
                >
                  {formatSigned(t.divergenceDelta)}
                </div>
                <div className="num text-[11px] text-slate-400">
                  {ev.toFixed(0)} vs {reach.toFixed(0)}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Clean legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-3.5 text-[12px] text-slate-400">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-slate-300 bg-[#0d121d]" />
            Popularity reach
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
            Evidence (hype trap)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            Evidence (constructive)
          </span>
        </div>
        <span className="text-slate-400">Select any row to inspect dossier</span>
      </div>
    </div>
  );
}
