"use client";

import type { ScoredThesis } from "@/lib/crux/conviction";

interface ConvictionQuadrantProps {
  theses: ScoredThesis[];
  selectedId: number | null;
  onSelect: (thesis: ScoredThesis) => void;
}

const COLOR_BY_QUADRANT: Record<ScoredThesis["quadrant"], string> = {
  quiet_conviction: "#5fc39c",
  validated_consensus: "#4a8ad6",
  hype_trap: "#e5566f",
  fading_zombie: "#d9a441",
};

export function ConvictionQuadrant({
  theses,
  selectedId,
  onSelect,
}: ConvictionQuadrantProps) {
  // SVG coordinate system: clean 720x350 plot with crisp margins
  const W = 720;
  const H = 350;
  const padL = 46;
  const padR = 24;
  const padT = 20;
  const padB = 38;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const toX = (reach: number) => padL + (Math.max(0, Math.min(100, reach)) / 100) * plotW;
  const toY = (evidence: number) =>
    padT + plotH - (Math.max(0, Math.min(100, evidence)) / 100) * plotH;

  const ticks = [0, 25, 50, 75, 100];

  // Decide which labels to show cleanly without overlapping
  const labelIds = new Set<number>();
  if (selectedId != null) labelIds.add(selectedId);
  const byExtreme = [...theses].sort(
    (a, b) => Math.abs(b.divergenceDelta) - Math.abs(a.divergenceDelta)
  );
  for (const t of byExtreme.slice(0, 7)) {
    labelIds.add(t.id);
  }

  // Simple collision avoidance for text labels
  const placedLabels: Array<{ x: number; y: number }> = [];

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full select-none"
        role="img"
        aria-label="Scatter plot comparing Centaur popularity reach score against verified evidence conviction score across live market theses"
      >
        {/* Subtle horizontal and vertical gridlines (4 steps) */}
        {ticks.map((t) => {
          const y = toY(t);
          const x = toX(t);
          return (
            <g key={t}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke={t === 0 ? "#2c2c30" : "#1f1e24"}
                strokeWidth={t === 0 ? 1.25 : 1}
              />
              {t > 0 && t < 100 && (
                <line
                  x1={x}
                  y1={padT}
                  x2={x}
                  y2={padT + plotH}
                  stroke="#1b1a20"
                  strokeWidth={1}
                />
              )}
              {/* Y-axis ticks */}
              <text
                x={padL - 10}
                y={y + 4}
                textAnchor="end"
                fill="#8a8c92"
                fontSize="11"
                className="num"
              >
                {t}
              </text>
              {/* X-axis ticks */}
              <text
                x={x}
                y={H - 16}
                textAnchor="middle"
                fill="#8a8c92"
                fontSize="11"
                className="num"
              >
                {t}
              </text>
            </g>
          );
        })}

        {/* Equilibrium diagonal: Reach = Evidence */}
        <line
          x1={toX(0)}
          y1={toY(0)}
          x2={toX(100)}
          y2={toY(100)}
          stroke="#32333a"
          strokeWidth={1}
          strokeDasharray="4 4"
        />

        {/* Quiet corner quadrant labels */}
        <text x={padL + 10} y={padT + 16} fill="#5fc39c" fontSize="11" fontWeight="500">
          Quiet conviction (low reach, high evidence)
        </text>
        <text
          x={W - padR - 10}
          y={padT + 16}
          textAnchor="end"
          fill="#8a8c92"
          fontSize="11"
        >
          Validated consensus
        </text>
        <text
          x={W - padR - 10}
          y={padT + plotH - 10}
          textAnchor="end"
          fill="#e5566f"
          fontSize="11"
          fontWeight="500"
        >
          Hype trap (high reach, weak evidence)
        </text>

        {/* Axis captions */}
        <text
          x={padL + plotW / 2}
          y={H - 2}
          textAnchor="middle"
          fill="#8a8c92"
          fontSize="11"
        >
          Centaur reach score (popularity weight)
        </text>
        <text
          x={13}
          y={padT + plotH / 2}
          textAnchor="middle"
          fill="#8a8c92"
          fontSize="11"
          transform={`rotate(-90 13 ${padT + plotH / 2})`}
        >
          Verified evidence score
        </text>

        {/* Data points */}
        {theses.map((t) => {
          const cx = toX(t.reachScore);
          const cy = toY(t.evidenceScore);
          const isSelected = t.id === selectedId;
          const fill = COLOR_BY_QUADRANT[t.quadrant];
          const r = Math.min(10, Math.max(5.5, 4.5 + Math.sqrt(t.backerCount) * 0.9));

          // Check label placement collision
          let showLabel = labelIds.has(t.id);
          const lx = cx > W - 110 ? cx - r - 6 : cx + r + 6;
          const anchor = cx > W - 110 ? "end" : "start";
          const ly = cy + 3.5;

          if (showLabel && !isSelected) {
            const collides = placedLabels.some(
              (p) => Math.abs(p.x - cx) < 58 && Math.abs(p.y - cy) < 16
            );
            if (collides) showLabel = false;
          }
          if (showLabel) placedLabels.push({ x: cx, y: cy });

          return (
            <g
              key={t.id}
              role="button"
              tabIndex={0}
              aria-label={`${t.asset.symbol} ${t.side}: reach ${t.reachScore}, evidence ${t.evidenceScore}`}
              onClick={() => onSelect(t)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(t);
                }
              }}
              className="cursor-pointer outline-none"
            >
              {isSelected && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={r + 5}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth={1.5}
                />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill={fill}
                fillOpacity={isSelected ? 1 : 0.84}
                stroke="#131217"
                strokeWidth={1.25}
              />
              {showLabel && (
                <text
                  x={lx}
                  y={ly}
                  textAnchor={anchor}
                  fill={isSelected ? "#ffffff" : "#cfd1d6"}
                  fontSize={isSelected ? "11.5" : "11"}
                  fontWeight={isSelected ? "600" : "500"}
                  className="num"
                >
                  {t.asset.symbol} {t.side === "short" ? "S" : "L"}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {/* Matched inline legend right under plot (no floating gap) */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] pt-3 text-[12px] text-[var(--muted)]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#e5566f]" />
            Hype trap
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#5fc39c]" />
            Quiet conviction
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#4a8ad6]" />
            Validated consensus
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#d9a441]" />
            Fading / stale
          </span>
        </div>
        <span className="num">Dot size = backer count · Click any node to inspect</span>
      </div>
    </div>
  );
}
