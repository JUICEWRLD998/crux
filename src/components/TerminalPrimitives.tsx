import type { ConvictionQuadrant } from "@/lib/crux/conviction";
import { Badge } from "./ui/badge";

export function QuadrantPill({ quadrant }: { quadrant: ConvictionQuadrant }) {
  if (quadrant === "hype_trap") {
    return <Badge variant="crimson">Hype trap</Badge>;
  }
  if (quadrant === "quiet_conviction") {
    return <Badge variant="emerald">Quiet conviction</Badge>;
  }
  if (quadrant === "fading_zombie") {
    return <Badge variant="amber">Fading</Badge>;
  }
  return <Badge variant="cobalt">Validated</Badge>;
}

export function StatusPill({
  tone,
  children,
}: {
  tone: "positive" | "negative" | "warning" | "neutral" | "cobalt";
  children: React.ReactNode;
}) {
  const variant =
    tone === "positive"
      ? "emerald"
      : tone === "negative"
        ? "crimson"
        : tone === "warning"
          ? "amber"
          : tone === "cobalt"
            ? "cobalt"
            : "secondary";

  return <Badge variant={variant}>{children}</Badge>;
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
    HIGH_TALK_LOW_TRADE: "High talk, low trade",
    STALE_THESIS: "Stale thesis",
    BACKER_FLIP_DETECTED: "Backer flipped",
  };
  return map[tag] || tag.toLowerCase().replaceAll("_", " ");
}
