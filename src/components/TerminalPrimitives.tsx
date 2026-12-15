import type { ConvictionQuadrant } from "@/lib/crux/conviction";

export function QuadrantPill({ quadrant }: { quadrant: ConvictionQuadrant }) {
  const map: Record<
    ConvictionQuadrant,
    { label: string; bg: string; ink: string }
  > = {
    hype_trap: {
      label: "Hype trap",
      bg: "var(--pill-negative-bg)",
      ink: "var(--pill-negative-ink)",
    },
    quiet_conviction: {
      label: "Quiet conviction",
      bg: "var(--pill-positive-bg)",
      ink: "var(--pill-positive-ink)",
    },
    validated_consensus: {
      label: "Validated consensus",
      bg: "var(--pill-neutral-bg)",
      ink: "var(--pill-neutral-ink)",
    },
    fading_zombie: {
      label: "Fading / stale",
      bg: "var(--pill-warning-bg)",
      ink: "var(--pill-warning-ink)",
    },
  };
  const cfg = map[quadrant];
  return (
    <span
      className="inline-flex items-center rounded px-2 py-0.5 text-[11px] font-medium"
      style={{ backgroundColor: cfg.bg, color: cfg.ink }}
    >
      {cfg.label}
    </span>
  );
}

export function StatusPill({
  tone,
  children,
}: {
  tone: "positive" | "negative" | "warning" | "neutral";
  children: React.ReactNode;
}) {
  const styles = {
    positive: { bg: "var(--pill-positive-bg)", ink: "var(--pill-positive-ink)" },
    negative: { bg: "var(--pill-negative-bg)", ink: "var(--pill-negative-ink)" },
    warning: { bg: "var(--pill-warning-bg)", ink: "var(--pill-warning-ink)" },
    neutral: { bg: "var(--pill-neutral-bg)", ink: "var(--pill-neutral-ink)" },
  }[tone];

  return (
    <span
      className="inline-flex items-center rounded px-2 py-0.5 text-[11px] font-medium"
      style={{ backgroundColor: styles.bg, color: styles.ink }}
    >
      {children}
    </span>
  );
}

export function formatSigned(val: number | null | undefined, suffix = ""): string {
  if (val == null || !Number.isFinite(val)) return "—";
  const sign = val > 0 ? "+" : val < 0 ? "−" : "";
  return `${sign}${Math.abs(val).toFixed(1)}${suffix}`;
}

export function formatUsd(val: number | null | undefined): string {
  if (val == null || !Number.isFinite(val)) return "—";
  const sign = val < 0 ? "−" : "";
  const abs = Math.abs(val);
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${sign}$${Math.round(abs).toLocaleString()}`;
  return `${sign}$${abs.toFixed(2)}`;
}

export function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function humanizeTag(tag: string): string {
  const map: Record<string, string> = {
    SMART_MONEY_ALIGNED: "Smart money aligned",
    SMART_MONEY_OPPOSED: "Smart money opposed",
    SPECIALIST_CLUSTER: "Specialist cluster",
    SPECIALISTS_OPPOSED: "Specialists opposed",
    CROWD_FADE_TRAP: "Crowd fade trap",
    CONTRARIAN_FADE: "Contrarian fade",
    EARLY_OPPORTUNITY: "Early setup",
    TRENDING_INFLOW: "Trending inflow",
    HIGH_TALK_LOW_TRADE: "High talk / low trade",
    STALE_THESIS: "Stale thesis",
    BACKER_FLIP_DETECTED: "Backer flipped",
  };
  return map[tag] || tag.toLowerCase().replaceAll("_", " ");
}
