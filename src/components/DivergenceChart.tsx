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
    <div className="space-y-3">
      {/* Clean sentence-case axis header */}
      <div className="grid grid-cols-12 items-center gap-3 border-b border-white/[0.07] px-3 pb-2.5 text-[12px] font-medium text-[#7a86a3]">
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

      {/* Ruled precision list — zero box-in-box clutter, 2px ice-cyan edge indicator on selection */}
      <div className="divide-y divide-white/[0.05]">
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
              className={`group grid w-full grid-cols-12 items-center gap-3 border-l-2 px-3 py-3 text-left transition-colors duration-150 cursor-pointer ${
                isSelected
                  ? "border-l-[#6e8eff] bg-white/[0.04]"
                  : "border-l-transparent bg-transparent hover:bg-white/[0.025]"
              }`}
            >
              {/* Asset label */}
              <div className="col-span-4 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="num text-[13.5px] font-semibold text-[#e6eaf5]">
                    {t.asset.symbol}
                  </span>
                  <span
                    className={`text-[11px] font-medium ${
                      t.side === "long" ? "text-[#34d399]" : "text-[#fb7185]"
                    }`}
                  >
                    {t.side === "long" ? "Long" : "Short"}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[12px] text-[#7a86a3]">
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
                      className="pointer-events-none absolute top-1.5 bottom-1.5 w-px bg-white/[0.07]"
                    />
                  ))}
                  <div className="absolute top-1/2 right-0 left-0 h-px -translate-y-1/2 bg-white/[0.1]" />
                  <div
                    style={{
                      left: `${leftPct}%`,
                      width: `${widthPct}%`,
                    }}
                    className={`absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full ${
                      isTrap
                        ? "bg-[#fb7185]"
                        : isConstructive
                          ? "bg-[#34d399]"
                          : "bg-[#6e8eff]"
                    }`}
                  />
                  {/* Reach marker */}
                  <span
                    style={{ left: `${reach}%` }}
                    title={`Centaur reach: ${reach.toFixed(1)}`}
                    className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#bcc4d8] bg-[#0d1220]"
                  />
                  {/* Evidence marker */}
                  <span
                    style={{ left: `${ev}%` }}
                    title={`Verified evidence: ${ev.toFixed(1)}`}
                    className={`absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#0d1220] ${
                      isTrap
                        ? "bg-[#fb7185]"
                        : isConstructive
                          ? "bg-[#34d399]"
                          : "bg-[#6e8eff]"
                    }`}
                  />
                </div>
              </div>

              {/* Delta readout */}
              <div className="col-span-2 text-right">
                <div
                  className={`num text-[13.5px] font-semibold ${
                    isTrap
                      ? "text-[#fb7185]"
                      : isConstructive
                        ? "text-[#34d399]"
                        : "text-[#d3d9e8]"
                  }`}
                >
                  {formatSigned(t.divergenceDelta)}
                </div>
                <div className="num text-[11px] text-[#7a86a3]">
                  {ev.toFixed(0)} vs {reach.toFixed(0)}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Clean legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-3.5 text-[12px] text-[#7a86a3]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-[#bcc4d8] bg-[#0d1220]" />
            Popularity reach
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#fb7185]" />
            Evidence (hype trap)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#34d399]" />
            Evidence (constructive)
          </span>
        </div>
        <span>Select any row to inspect dossier</span>
      </div>
    </div>
  );
}
