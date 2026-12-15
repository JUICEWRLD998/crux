import type { ConvictionQuadrant } from "@/lib/crux/conviction";
import { Badge } from "./ui/badge";

export function QuadrantPill({
  quadrant,
  dark = false,
}: {
  quadrant: ConvictionQuadrant;
  dark?: boolean;
}) {
  if (quadrant === "hype_trap") {
    return (
      <Badge variant={dark ? "crimsonDark" : "crimson"}>Hype trap</Badge>
    );
  }
  if (quadrant === "quiet_conviction") {
    return (
      <Badge variant={dark ? "emeraldDark" : "emerald"}>Quiet conviction</Badge>
    );
  }
  if (quadrant === "fading_zombie") {
    return (
      <Badge variant={dark ? "amberDark" : "amber"}>Fading / stale</Badge>
    );
  }
  return (
    <Badge variant={dark ? "slateDark" : "cobalt"}>Validated consensus</Badge>
  );
}

export function StatusPill({
  tone,
  dark = false,
  children,
}: {
  tone: "positive" | "negative" | "warning" | "neutral" | "cobalt";
  dark?: boolean;
  children: React.ReactNode;
}) {
  const variant =
    tone === "positive"
      ? dark
        ? "emeraldDark"
        : "emerald"
      : tone === "negative"
        ? dark
          ? "crimsonDark"
          : "crimson"
        : tone === "warning"
          ? dark
            ? "amberDark"
            : "amber"
          : tone === "cobalt"
            ? "cobalt"
            : dark
              ? "slateDark"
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
    HIGH_TALK_LOW_TRADE: "High talk / low trade",
    STALE_THESIS: "Stale thesis",
    BACKER_FLIP_DETECTED: "Backer flipped",
  };
  return map[tag] || tag.toLowerCase().replaceAll("_", " ");
}
