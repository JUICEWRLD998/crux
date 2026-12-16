"use client";

import { useState } from "react";
import type { ScoredThesis } from "@/lib/crux/conviction";

interface ConvictionQuadrantProps {
  theses: ScoredThesis[];
  selectedId: number | null;
  onSelect: (thesis: ScoredThesis) => void;
}

const COLOR_BY_QUADRANT: Record<ScoredThesis["quadrant"], string> = {
  quiet_conviction: "#34d399",
  validated_consensus: "#38bdf8",
  hype_trap: "#fb7185",
  fading_zombie: "#fbbf24",
};

export function ConvictionQuadrant({
  theses,
  selectedId,
  onSelect,
}: ConvictionQuadrantProps) {
  const [hoveredId, setHoveredId] = useState<number | null>(null);

  // Tall, crisp aspect matched cleanly to the adjacent Selected Thesis Inspector
  const W = 740;
  const H = 396;
  const padL = 48;
  const padR = 26;
  const padT = 22;
  const padB = 42;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const toX = (reach: number) =>
    padL + (Math.max(0, Math.min(100, reach)) / 100) * plotW;
  const toY = (evidence: number) =>
    padT + plotH - (Math.max(0, Math.min(100, evidence)) / 100) * plotH;

  const ticks = [0, 25, 50, 75, 100];

  // Prioritize active/hovered node first, then highest-divergence non-overlapping nodes
  const focusId = hoveredId ?? selectedId;
  const priorityOrder = [...theses].sort((a, b) => {
    if (a.id === focusId) return -1;
    if (b.id === focusId) return 1;
    return Math.abs(b.divergenceDelta) - Math.abs(a.divergenceDelta);
  });

  const labelAnchorMap = new Map<
    number,
    { lx: number; ly: number; anchor: "start" | "end"; text: string }
  >();
  const occupiedBoxes: Array<{ x1: number; y1: number; x2: number; y2: number }> =
    [];

  // Reserve dot centers so labels never draw over another circle
  const dotPoints = theses.map((t) => ({
    id: t.id,
    cx: toX(t.reachScore),
    cy: toY(t.evidenceScore),
    r: Math.min(10, Math.max(5.5, 4.5 + Math.sqrt(t.backerCount) * 0.9)),
  }));

  for (const t of priorityOrder) {
    const isFocus = t.id === focusId;
    if (!isFocus && labelAnchorMap.size >= 5) continue;

    const pt = dotPoints.find((p) => p.id === t.id)!;
    const text = `${t.asset.symbol} ${t.side === "short" ? "S" : "L"}`;
    const estW = text.length * 7.2 + 10;
    const estH = 18;

    // Try 4 candidate positions around the dot (left, above, right, below)
    const candidates: Array<{
      lx: number;
      ly: number;
      anchor: "start" | "end";
      x1: number;
      y1: number;
      x2: number;
      y2: number;
    }> = [
      {
        lx: pt.cx - pt.r - 8,
        ly: pt.cy + 4,
        anchor: "end",
        x1: pt.cx - pt.r - 8 - estW,
        y1: pt.cy - estH / 2,
        x2: pt.cx - pt.r - 6,
        y2: pt.cy + estH / 2,
      },
      {
        lx: pt.cx + pt.r + 8,
        ly: pt.cy + 4,
        anchor: "start",
        x1: pt.cx + pt.r + 6,
        y1: pt.cy - estH / 2,
        x2: pt.cx + pt.r + 8 + estW,
        y2: pt.cy + estH / 2,
      },
      {
        lx: pt.cx - pt.r - 4,
        ly: pt.cy - pt.r - 6,
        anchor: "end",
        x1: pt.cx - pt.r - 4 - estW,
        y1: pt.cy - pt.r - 18,
        x2: pt.cx - pt.r - 2,
        y2: pt.cy - pt.r - 2,
      },
      {
        lx: pt.cx + pt.r + 4,
        ly: pt.cy - pt.r - 6,
        anchor: "start",
        x1: pt.cx + pt.r + 2,
        y1: pt.cy - pt.r - 18,
        x2: pt.cx + pt.r + 4 + estW,
        y2: pt.cy - pt.r - 2,
      },
    ];

    for (const c of candidates) {
      if (c.x1 < padL + 2 || c.x2 > W - padR - 2 || c.y1 < padT + 18 || c.y2 > padT + plotH - 18) {
        continue;
      }
      const hitsLabel = occupiedBoxes.some(
        (b) => !(c.x2 < b.x1 || c.x1 > b.x2 || c.y2 < b.y1 || c.y1 > b.y2)
      );
      const hitsDot = dotPoints.some(
        (d) =>
          d.id !== t.id &&
          d.cx + d.r + 2 > c.x1 &&
          d.cx - d.r - 2 < c.x2 &&
          d.cy + d.r + 2 > c.y1 &&
          d.cy - d.r - 2 < c.y2
      );
      if (!hitsLabel && (!hitsDot || isFocus)) {
        labelAnchorMap.set(t.id, {
          lx: c.lx,
          ly: c.ly,
          anchor: c.anchor,
          text,
        });
        occupiedBoxes.push({ x1: c.x1, y1: c.y1, x2: c.x2, y2: c.y2 });
        break;
      }
    }
  }

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full select-none"
        role="img"
        aria-label="Scatter plot comparing Centaur popularity reach score against verified evidence conviction score across live market theses"
      >
        {/* Subtle horizontal and vertical gridlines */}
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
                stroke={t === 0 ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.06)"}
                strokeWidth={t === 0 ? 1.25 : 1}
              />
              {t > 0 && t < 100 && (
                <line
                  x1={x}
                  y1={padT}
                  x2={x}
                  y2={padT + plotH}
                  stroke="rgba(255,255,255,0.05)"
                  strokeWidth={1}
                />
              )}
              <text
                x={padL - 10}
                y={y + 4}
                textAnchor="end"
                fill="#71717a"
                fontSize="11"
                className="num"
              >
                {t}
              </text>
              <text
                x={x}
                y={H - 18}
                textAnchor="middle"
                fill="#71717a"
                fontSize="11"
                className="num"
              >
                {t}
              </text>
            </g>
          );
        })}

        {/* Equilibrium diagonal */}
        <line
          x1={toX(0)}
          y1={toY(0)}
          x2={toX(100)}
          y2={toY(100)}
          stroke="#32333a"
          strokeWidth={1}
          strokeDasharray="4 4"
        />

        {/* Quiet corner labels */}
        <text
          x={padL + 10}
          y={padT + 16}
          fill="#5fc39c"
          fontSize="11.5"
          fontWeight="500"
        >
          Quiet conviction (low reach, high evidence)
        </text>
        <text
          x={W - padR - 10}
          y={padT + 16}
          textAnchor="end"
          fill="#8a8c92"
          fontSize="11.5"
        >
          Validated consensus
        </text>
        <text
          x={W - padR - 10}
          y={padT + plotH - 10}
          textAnchor="end"
          fill="#e5566f"
          fontSize="11.5"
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
          fontSize="11.5"
        >
          Centaur reach score (popularity weight)
        </text>
        <text
          x={14}
          y={padT + plotH / 2}
          textAnchor="middle"
          fill="#8a8c92"
          fontSize="11.5"
          transform={`rotate(-90 14 ${padT + plotH / 2})`}
        >
          Verified evidence score
        </text>

        {/* Circles first so labels always sit cleanly on top */}
        {theses.map((t) => {
          const cx = toX(t.reachScore);
          const cy = toY(t.evidenceScore);
          const isSelected = t.id === selectedId;
          const isHovered = t.id === hoveredId;
          const fill = COLOR_BY_QUADRANT[t.quadrant];
          const r = Math.min(10, Math.max(5.5, 4.5 + Math.sqrt(t.backerCount) * 0.9));

          return (
            <g
              key={t.id}
              role="button"
              tabIndex={0}
              aria-label={`${t.asset.symbol} ${t.side}: reach ${t.reachScore}, evidence ${t.evidenceScore}`}
              onClick={() => onSelect(t)}
              onMouseEnter={() => setHoveredId(t.id)}
              onMouseLeave={() => setHoveredId(null)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(t);
                }
              }}
              className="cursor-pointer outline-none"
            >
              {(isSelected || isHovered) && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={r + 5}
                  fill="none"
                  stroke={isSelected ? "#ffffff" : "#8a8c92"}
                  strokeWidth={1.5}
                />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill={fill}
                fillOpacity={isSelected || isHovered ? 1 : 0.84}
                stroke="#131217"
                strokeWidth={1.25}
              />
            </g>
          );
        })}

        {/* Collision-free ticker labels with subtle surface backing */}
        {Array.from(labelAnchorMap.entries()).map(([id, lbl]) => {
          const isFocus = id === focusId;
          const pillW = lbl.text.length * 7 + 8;
          const rectX = lbl.anchor === "end" ? lbl.lx - pillW + 4 : lbl.lx - 4;
          return (
            <g key={`lbl-${id}`} className="pointer-events-none">
              <rect
                x={rectX}
                y={lbl.ly - 11.5}
                width={pillW}
                height={15}
                rx={3}
                fill="#0c0d11"
                fillOpacity={0.94}
              />
              <text
                x={lbl.lx}
                y={lbl.ly}
                textAnchor={lbl.anchor}
                fill={isFocus ? "#ffffff" : "#d5d6db"}
                fontSize="11"
                fontWeight={isFocus ? "600" : "500"}
                className="num"
              >
                {lbl.text}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Matched inline legend right under plot */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-3 text-[12px] text-[#71717a]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#fb7185]" />
            Hype trap
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#34d399]" />
            Quiet conviction
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#38bdf8]" />
            Validated consensus
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#fbbf24]" />
            Fading / stale
          </span>
        </div>
        <span className="num">Dot size = backers · Click any node</span>
      </div>
    </div>
  );
}
