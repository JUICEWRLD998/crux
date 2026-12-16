"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ScoredThesis } from "@/lib/crux/conviction";
import { cn } from "@/lib/utils";

// Validated (dataviz validate_palette, dark, surface #0d1220): trap / neutral / constructive.
export const SCATTER_TONE = { trap: "#f43f5e", neutral: "#4493f8", pos: "#10b981" } as const;

function toneFor(t: ScoredThesis) {
  if (t.divergenceDelta <= -15) return SCATTER_TONE.trap;
  if (t.divergenceDelta >= 5) return SCATTER_TONE.pos;
  return SCATTER_TONE.neutral;
}

interface Props {
  theses: ScoredThesis[];
  height?: number;
  selectedId?: number | null;
  onSelect?: (t: ScoredThesis) => void;
  labelTop?: number;
  className?: string;
  compact?: boolean;
}

export function ReachEvidenceScatter({
  theses,
  height = 360,
  selectedId,
  onSelect,
  labelTop = 3,
  className,
  compact = false,
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(560);
  const [hover, setHover] = useState<ScoredThesis | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => setWidth(Math.max(260, entries[0]?.contentRect.width ?? 560)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pad = { l: compact ? 28 : 40, r: 16, t: 14, b: compact ? 26 : 36 };
  const w = width - pad.l - pad.r;
  const h = height - pad.t - pad.b;
  const x = (v: number) => pad.l + (Math.max(0, Math.min(100, v)) / 100) * w;
  const y = (v: number) => pad.t + h - (Math.max(0, Math.min(100, v)) / 100) * h;

  const labelled = useMemo(
    () =>
      new Set(
        [...theses]
          .sort((a, b) => Math.abs(b.divergenceDelta) - Math.abs(a.divergenceDelta))
          .filter((t, i, arr) => arr.findIndex((x) => x.asset.symbol === t.asset.symbol) === i)
          .slice(0, labelTop)
          .map((t) => t.id)
      ),
    [theses, labelTop]
  );

  // Draw labelled and selected points last so they sit on top.
  const ordered = useMemo(
    () =>
      [...theses].sort(
        (a, b) =>
          Number(labelled.has(a.id) || a.id === selectedId) - Number(labelled.has(b.id) || b.id === selectedId)
      ),
    [theses, labelled, selectedId]
  );

  return (
    <div ref={wrapRef} className={cn("relative w-full select-none", className)} style={{ height }}>
      <svg width={width} height={height} className="block" role="img" aria-label="Crowd reach versus verified evidence for live theses">
        <defs>
          <linearGradient id="hype-zone" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor={SCATTER_TONE.trap} stopOpacity="0" />
            <stop offset="1" stopColor={SCATTER_TONE.trap} stopOpacity="0.07" />
          </linearGradient>
        </defs>
        {/* Hype zone: below the parity line, reach exceeds evidence */}
        <path d={`M ${x(0)} ${y(0)} L ${x(100)} ${y(100)} L ${x(100)} ${y(0)} Z`} fill="url(#hype-zone)" />
        {[25, 50, 75].map((g) => (
          <g key={g}>
            <line x1={x(g)} x2={x(g)} y1={y(0)} y2={y(100)} stroke="rgb(255 255 255 / 0.05)" />
            <line x1={x(0)} x2={x(100)} y1={y(g)} y2={y(g)} stroke="rgb(255 255 255 / 0.05)" />
          </g>
        ))}
        <rect x={x(0)} y={y(100)} width={w} height={h} fill="none" stroke="rgb(255 255 255 / 0.08)" />
        <line x1={x(0)} y1={y(0)} x2={x(100)} y2={y(100)} stroke="rgb(255 255 255 / 0.22)" strokeDasharray="3 4" />
        {!compact && (
          <>
            <text x={x(97)} y={y(4)} textAnchor="end" className="fill-[#7a86a3] text-[11px]">Hype trap</text>
            <text x={x(3)} y={y(95)} className="fill-[#7a86a3] text-[11px]">Quiet conviction</text>
            <text x={x(84)} y={y(84) - 8} textAnchor="end" className="fill-[#56617c] text-[10.5px]">evidence = reach</text>
          </>
        )}
        {[0, 50, 100].map((v) => (
          <g key={v} className="num fill-[#56617c] text-[10.5px]">
            <text x={x(v)} y={y(0) + 15} textAnchor="middle">{v}</text>
            <text x={x(0) - 7} y={y(v) + 3.5} textAnchor="end">{v}</text>
          </g>
        ))}
        {!compact && (
          <>
            <text x={x(50)} y={height - 4} textAnchor="middle" className="fill-[#7a86a3] text-[11px]">Crowd reach →</text>
            <text transform={`translate(11 ${y(50)}) rotate(-90)`} textAnchor="middle" className="fill-[#7a86a3] text-[11px]">Verified evidence →</text>
          </>
        )}

        {ordered.map((t, i) => {
          const cx = x(t.reachScore);
          const cy = y(t.evidenceScore);
          const sel = t.id === selectedId;
          const hov = hover?.id === t.id;
          const tone = toneFor(t);
          return (
            <g
              key={t.id}
              className="crux-dot cursor-pointer"
              style={{ animationDelay: `${Math.min(i, 6) * 40}ms`, transformOrigin: `${cx}px ${cy}px` }}
              onMouseEnter={() => setHover(t)}
              onMouseLeave={() => setHover(null)}
              onClick={() => onSelect?.(t)}
            >
              <circle cx={cx} cy={cy} r={14} fill="transparent" />
              {(sel || hov) && <circle cx={cx} cy={cy} r={10} fill="none" stroke={tone} strokeOpacity={0.45} strokeWidth={1.5} />}
              <circle cx={cx} cy={cy} r={sel ? 6.5 : 5} fill={tone} stroke="#0d1220" strokeWidth={2} />
              {labelled.has(t.id) && (
                <text
                  x={cx + (t.reachScore > 85 ? -10 : 10)}
                  y={cy + 4}
                  textAnchor={t.reachScore > 85 ? "end" : "start"}
                  className="num fill-[#d3d9e8] text-[11px] font-medium"
                  style={{ paintOrder: "stroke", stroke: "#0d1220", strokeWidth: 3 }}
                >
                  {t.asset.symbol}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {hover && (
        <div
          className="pointer-events-none absolute z-10 w-56 rounded-[8px] border border-white/[0.1] bg-[#131a2b]/95 px-3 py-2.5 shadow-[0_12px_32px_-12px_rgb(0_0_0/0.8)] backdrop-blur"
          style={{
            left: Math.min(Math.max(x(hover.reachScore) - 112, 4), width - 228),
            top: y(hover.evidenceScore) > height / 2 ? y(hover.evidenceScore) - 104 : y(hover.evidenceScore) + 16,
          }}
        >
          <div className="flex items-center gap-2 text-[12.5px]">
            <span className="h-2 w-2 rounded-full" style={{ background: toneFor(hover) }} />
            <span className="num font-semibold text-[#e6eaf5]">{hover.asset.symbol}</span>
            <span className={hover.side === "short" ? "text-[#fb7185]" : "text-[#34d399]"}>{hover.side === "short" ? "Short" : "Long"}</span>
          </div>
          <p className="mt-1 line-clamp-2 text-[11.5px] leading-snug text-[#97a2bc]">{hover.title}</p>
          <div className="num mt-2 grid grid-cols-3 gap-2 text-[11px]">
            <div><div className="text-[#7a86a3]">reach</div><div className="text-[#e6eaf5]">{hover.reachScore.toFixed(0)}</div></div>
            <div><div className="text-[#7a86a3]">evidence</div><div className="text-[#e6eaf5]">{hover.evidenceScore.toFixed(0)}</div></div>
            <div><div className="text-[#7a86a3]">gap</div><div className="text-[#e6eaf5]">{hover.divergenceDelta > 0 ? "+" : ""}{hover.divergenceDelta.toFixed(1)}</div></div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ScatterLegend({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-3.5 text-[11.5px] text-[#7a86a3]", className)}>
      {[
        ["Hype trap", SCATTER_TONE.trap],
        ["Neutral", SCATTER_TONE.neutral],
        ["Constructive", SCATTER_TONE.pos],
      ].map(([k, c]) => (
        <span key={k} className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: c }} />
          {k}
        </span>
      ))}
    </div>
  );
}
