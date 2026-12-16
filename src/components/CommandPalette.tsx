"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bot,
  Crosshair,
  ScanLine,
  Search,
  ShieldCheck,
  Skull,
  X,
} from "lucide-react";

interface QuickCommand {
  id: string;
  label: string;
  meta: string;
  href: string;
  icon: "radar" | "xray" | "gate" | "graveyard" | "agents";
}

const COMMANDS: QuickCommand[] = [
  {
    id: "nav-radar",
    label: "Conviction Radar",
    meta: "Reach vs. verified evidence divergence across live Centaur theses",
    href: "/radar",
    icon: "radar",
  },
  {
    id: "nav-xray",
    label: "Live Book X-Ray",
    meta: "Paste any Hyperliquid 0x wallet or multi-asset book",
    href: "/xray",
    icon: "xray",
  },
  {
    id: "nav-gate",
    label: "Pre-Trade Gate",
    meta: "PASS / CAUTION / BLOCK with a size cap",
    href: "/gate",
    icon: "gate",
  },
  {
    id: "nav-receipts",
    label: "Proof of Position",
    meta: "Does the caller on X actually hold the trade?",
    href: "/proof",
    icon: "gate",
  },
  {
    id: "nav-agents",
    label: "Agents & MCP",
    meta: "Connect crux-mcp to Claude, Cursor or your own agent",
    href: "/agents",
    icon: "agents",
  },
  {
    id: "nav-graveyard",
    label: "Thesis Graveyard",
    meta: "Recently invalidated theses and backer exit discipline",
    href: "/radar#graveyard",
    icon: "graveyard",
  },
  {
    id: "preset-nvda",
    label: "NVDA Bull vs. Bear Debate (#7237)",
    meta: "Live reach 91% bull vs. verified evidence 55% bull",
    href: "/debates/7237",
    icon: "radar",
  },
  {
    id: "preset-whale",
    label: "X-Ray Live Hyperliquid Whale (39 Open Perps)",
    meta: "0xf5d8...ad53 live on-chain open positions",
    href: "/xray?address=0xf5d81a135f756ca16544e53c20fc20643ec3ad53",
    icon: "xray",
  },
  {
    id: "preset-gate-nvda",
    label: "Run Pre-Trade Gate on NVDA Long",
    meta: "6-check deterministic risk verdict and specialist alternatives",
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
        c.label.toLowerCase().includes(q) || c.meta.toLowerCase().includes(q)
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
    if (icon === "agents") return Bot;
    return Crosshair;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Crux Command Palette"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-[14vh] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-lg border border-white/[0.12] bg-[#0d1220] shadow-[0_24px_64px_rgba(0,0,0,0.8)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-white/[0.08] px-4 py-3.5">
          <Search className="h-4 w-4 text-[#7a86a3]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Jump to a screen, ticker debate, or Hyperliquid whale..."
            className="flex-1 bg-transparent text-[14px] text-[#e6eaf5] placeholder:text-[#56617c] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded-md p-1 text-[#7a86a3] hover:bg-white/[0.06] hover:text-[#e6eaf5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[340px] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-[13px] text-[#7a86a3]">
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
                  className={`flex w-full items-center justify-between gap-3 rounded-md px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    selected
                      ? "bg-white/[0.06] text-[#e6eaf5]"
                      : "text-[#97a2bc] hover:bg-white/[0.03]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        selected ? "text-[#6e8eff]" : "text-[#56617c]"
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-medium text-[#e6eaf5]">
                        {cmd.label}
                      </div>
                      <div className="truncate text-[12px] text-[#7a86a3]">
                        {cmd.meta}
                      </div>
                    </div>
                  </div>
                  <ArrowRight
                    className={`h-3.5 w-3.5 shrink-0 ${
                      selected ? "text-[#6e8eff]" : "opacity-0"
                    }`}
                  />
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.07] bg-[#0a0e19] px-4 py-2.5 text-[11.5px] text-[#7a86a3] num">
          <span>Arrows to navigate, Enter to open, Esc to close</span>
          <span>Centaur v2</span>
        </div>
      </div>
    </div>
  );
}
