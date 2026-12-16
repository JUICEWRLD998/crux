import { cn } from "@/lib/utils";

/**
 * Signature instrument: Centaur reach (hollow ring) vs CRUX verified evidence (solid dot)
 * on one 0-100 track. The segment between them is the gap, coloured by direction.
 */
export function GapBar({
  reach,
  evidence,
  className,
  size = "sm",
  animate = false,
}: {
  reach: number;
  evidence: number;
  className?: string;
  size?: "sm" | "md";
  animate?: boolean;
}) {
  const r = Math.max(0, Math.min(100, reach));
  const e = Math.max(0, Math.min(100, evidence));
  const left = Math.min(r, e);
  const width = Math.max(1, Math.abs(r - e));
  const trap = e < r - 8;
  const constructive = e >= r;
  const tone = trap ? "#fb7185" : constructive ? "#34d399" : "#6e8eff";

  return (
    <div
      className={cn("relative w-full", size === "md" ? "h-5" : "h-4", className)}
      role="img"
      aria-label={`Reach ${r.toFixed(0)}, verified evidence ${e.toFixed(0)}`}
    >
      <div className="absolute top-1/2 right-0 left-0 h-px -translate-y-1/2 bg-white/[0.09]" />
      {[25, 50, 75].map((t) => (
        <span
          key={t}
          style={{ left: `${t}%` }}
          className="absolute top-1/2 h-1.5 w-px -translate-y-1/2 bg-white/[0.08]"
        />
      ))}
      <div
        style={{ left: `${left}%`, width: `${width}%`, backgroundColor: tone }}
        className={cn(
          "absolute top-1/2 -translate-y-1/2 rounded-full opacity-80",
          size === "md" ? "h-[3px]" : "h-[2px]",
          animate && "crux-fill"
        )}
      />
      <span
        style={{ left: `${r}%` }}
        className={cn(
          "absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#97a2bc] bg-[#0d1220]",
          size === "md" ? "h-2.5 w-2.5" : "h-2 w-2"
        )}
      />
      <span
        style={{ left: `${e}%`, backgroundColor: tone }}
        className={cn(
          "absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-[#0d1220]",
          size === "md" ? "h-3 w-3" : "h-2.5 w-2.5"
        )}
      />
    </div>
  );
}

export function GapLegend({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-4 text-[11.5px] text-[#7a86a3]", className)}>
      <span className="flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full border border-[#97a2bc]" />
        Centaur reach
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-[#fb7185]" />
        Verified evidence
      </span>
    </div>
  );
}

export function gapTone(delta: number) {
  return delta <= -15 ? "text-[#fb7185]" : delta >= 5 ? "text-[#34d399]" : "text-[#bcc4d8]";
}
