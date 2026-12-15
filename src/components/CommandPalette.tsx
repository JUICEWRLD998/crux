"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Crosshair,
  ScanLine,
  Search,
  ShieldCheck,
  Skull,
  X,
} from "lucide-react";

interface QuickCommand {
  id: string;
  group: "Destinations" | "Live Presets" | "Quick Actions";
  label: string;
  meta: string;
  href: string;
  icon: "radar" | "xray" | "gate" | "graveyard";
}

const COMMANDS: QuickCommand[] = [
  {
    id: "nav-radar",
    group: "Destinations",
    label: "Conviction Radar",
    meta: "Reach vs. verified evidence divergence",
    href: "/",
    icon: "radar",
  },
  {
    id: "nav-xray",
    group: "Destinations",
    label: "Live Book X-Ray",
    meta: "Paste any Hyperliquid 0x wallet or multi-asset book",
    href: "/xray",
    icon: "xray",
  },
  {
    id: "nav-gate",
    group: "Destinations",
    label: "Pre-Trade Gate & MCP Firewall",
    meta: "Deterministic PASS / CAUTION / BLOCK + AI agent MCP",
    href: "/gate",
    icon: "gate",
  },
  {
    id: "nav-graveyard",
    group: "Destinations",
    label: "Thesis Graveyard",
    meta: "Recently invalidated theses & backer exit discipline",
    href: "/#graveyard",
    icon: "graveyard",
  },
  {
    id: "preset-nvda",
    group: "Live Presets",
    label: "Inspect NVDA Bull vs. Bear Crux Debate (#7237)",
    meta: "Live Reach 91% Bull vs. Evidence 55% Bull compression",
    href: "/debates/7237",
    icon: "radar",
  },
  {
    id: "preset-whale",
    group: "Live Presets",
    label: "X-Ray Live Hyperliquid Whale (39 Open Perps)",
    meta: "0xf5d8...ad53 · Real-time on-chain positions",
    href: "/xray?address=0xf5d81a135f756ca16544e53c20fc20643ec3ad53",
    icon: "xray",
  },
  {
    id: "preset-gate-nvda",
    group: "Quick Actions",
    label: "Run Pre-Trade Gate on NVDA Long",
    meta: "6-check deterministic risk verdict + specialist alternatives",
    href: "/gate?asset=NVDA&direction=long",
    icon: "gate",
  },
];

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COMMANDS;
    return COMMANDS.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.meta.toLowerCase().includes(q) ||
        c.group.toLowerCase().includes(q)
    );
  }, [query]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) =>
          filtered.length ? (i - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === "Enter" && filtered[activeIndex]) {
        e.preventDefault();
        router.push(filtered[activeIndex]!.href);
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, filtered, activeIndex, router, onClose]);

  if (!open) return null;

  const IconFor = (icon: QuickCommand["icon"]) => {
    if (icon === "xray") return ScanLine;
    if (icon === "gate") return ShieldCheck;
    if (icon === "graveyard") return Skull;
    return Crosshair;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="CRUX Command Palette"
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 px-4 pt-[14vh] backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-[10px] border border-[var(--color-rule)] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-[var(--color-rule)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--color-ink-3)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Jump to a screen, ticker debate, or Hyperliquid whale..."
            className="flex-1 bg-transparent text-[14px] text-[var(--color-ink)] placeholder:text-[var(--color-ink-3)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded p-1 text-[var(--color-ink-3)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[340px] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-[13px] text-[var(--color-ink-3)]">
              No matching commands. Try “NVDA”, “Whale”, “X-Ray”, or “Gate”.
            </div>
          ) : (
            filtered.map((cmd, idx) => {
              const Icon = IconFor(cmd.icon);
              const selected = idx === activeIndex;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    router.push(cmd.href);
                    onClose();
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-[6px] px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    selected
                      ? "bg-[var(--color-accent-soft)] text-[var(--color-ink)]"
                      : "text-[var(--color-ink-2)] hover:bg-[var(--color-paper)]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        selected
                          ? "text-[var(--color-accent)]"
                          : "text-[var(--color-ink-3)]"
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-medium text-[var(--color-ink)]">
                        {cmd.label}
                      </div>
                      <div className="truncate text-[12px] text-[var(--color-ink-3)]">
                        {cmd.meta}
                      </div>
                    </div>
                  </div>
                  <ArrowRight
                    className={`h-3.5 w-3.5 shrink-0 ${
                      selected ? "text-[var(--color-accent)]" : "opacity-0"
                    }`}
                  />
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--color-rule)] bg-[var(--color-paper)] px-4 py-2 text-[11px] text-[var(--color-ink-3)] num">
          <span>↑↓ Navigate · ↵ Open · Esc Close</span>
          <span>CRUX · Centaur v2</span>
        </div>
      </div>
    </div>
  );
}
