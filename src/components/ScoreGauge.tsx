/** Semicircle 0-100 gauge. Arc animates in on mount (crux-gauge keyframe). */
export function ScoreGauge({ value, color, size = 132, label }: { value: number; color: string; size?: number; label?: string }) {
  const v = Math.max(0, Math.min(100, value));
  const r = size / 2 - 8;
  const cx = size / 2;
  const cy = size / 2;
  const len = Math.PI * r;
  const d = `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`;
  return (
    <div className="relative" style={{ width: size, height: size / 2 + 14 }}>
      <svg width={size} height={size / 2 + 8} viewBox={`0 0 ${size} ${size / 2 + 8}`} aria-hidden>
        <path d={d} fill="none" stroke="rgb(255 255 255 / 0.07)" strokeWidth={8} strokeLinecap="round" />
        {[25, 50, 75].map((t) => {
          const a = Math.PI * (1 - t / 100);
          return (
            <line
              key={t}
              x1={cx + (r - 9) * Math.cos(a)}
              y1={cy - (r - 9) * Math.sin(a)}
              x2={cx + (r - 13) * Math.cos(a)}
              y2={cy - (r - 13) * Math.sin(a)}
              stroke="rgb(255 255 255 / 0.18)"
              strokeWidth={1}
            />
          );
        })}
        <path
          d={d}
          fill="none"
          stroke={color}
          strokeWidth={8}
          strokeLinecap="round"
          className="crux-gauge"
          style={{ strokeDasharray: len, strokeDashoffset: len * (1 - v / 100), ["--len" as string]: `${len}` }}
        />
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">
        <div className="num text-[26px] font-medium leading-none text-[#e6eaf5]">{Math.round(v)}</div>
        {label && <div className="mt-1 text-[11px] text-[#7a86a3]">{label}</div>}
      </div>
    </div>
  );
}
