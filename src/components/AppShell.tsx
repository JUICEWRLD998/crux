"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Crosshair,
  ScanLine,
  ShieldCheck,
  Skull,
  ExternalLink,
} from "lucide-react";
import { CruxMark } from "./CruxMark";

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  match: (pathname: string) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Conviction Radar",
    shortLabel: "Radar",
    icon: Crosshair,
    match: (p) => p === "/" || p.startsWith("/debates"),
  },
  {
    href: "/xray",
    label: "Book X-Ray",
    shortLabel: "X-Ray",
    icon: ScanLine,
    match: (p) => p.startsWith("/xray"),
  },
  {
    href: "/gate",
    label: "Pre-Trade Gate & MCP",
    shortLabel: "Gate",
    icon: ShieldCheck,
    match: (p) => p.startsWith("/gate"),
  },
  {
    href: "/#graveyard",
    label: "Thesis Graveyard",
    shortLabel: "Graveyard",
    icon: Skull,
    match: () => false,
  },
];

function getScopeLabel(pathname: string): string {
  if (pathname.startsWith("/debates")) return "Debate courtroom";
  if (pathname.startsWith("/xray")) return "Portfolio & Hyperliquid X-Ray";
  if (pathname.startsWith("/gate")) return "Pre-trade firewall & MCP";
  return "Conviction radar";
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const scopeLabel = getScopeLabel(pathname);

  return (
    <div className="min-h-screen bg-[var(--ground)] text-[var(--text)]">
      {/* Desktop Icon Rail (54px, 1px hairline, active 1px cobalt edge) */}
      <aside
        aria-label="Primary navigation"
        className="fixed inset-y-0 left-0 z-30 hidden w-[54px] flex-col items-center border-r border-[var(--border)] bg-[var(--surface)] py-3 md:flex"
      >
        <Link
          href="/"
          title="CRUX — Conviction Radar"
          aria-label="CRUX Home"
          className="flex h-9 w-9 items-center justify-center rounded transition-opacity hover:opacity-85"
        >
          <CruxMark size={22} />
        </Link>

        <div className="my-3 h-px w-5 bg-[var(--border)]" />

        <nav className="flex flex-1 flex-col items-center gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-10 w-[54px] items-center justify-center transition-colors ${
                  active
                    ? "bg-white/[0.02] text-white"
                    : "text-[var(--muted)] hover:text-white"
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-2 right-0 w-[1px] bg-[var(--accent)]"
                  />
                )}
                <Icon className="h-[17px] w-[17px]" />
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto flex flex-col items-center gap-3 pb-1">
          <div className="h-px w-5 bg-[var(--border)]" />
          <a
            href="https://docs.centaur.io"
            target="_blank"
            rel="noopener noreferrer"
            title="Centaur API v2 Docs"
            aria-label="Centaur API v2 Docs"
            className="flex h-9 w-9 items-center justify-center text-[var(--muted)] transition-colors hover:text-white"
          >
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </aside>

      {/* Main Content Area (offset 54px on desktop, bottom-bar safe on mobile) */}
      <div className="flex min-h-screen flex-col pb-16 md:pl-[54px] md:pb-0">
        {/* Compact Terminal Context Header (48px, real product identity + scope + destinations) */}
        <header className="sticky top-0 z-20 flex h-12 items-center justify-between border-b border-[var(--border)] bg-[var(--ground)]/95 px-5 backdrop-blur-sm md:px-8">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="md:hidden">
                <CruxMark size={18} />
              </span>
              <span className="text-[14px] font-semibold tracking-tight text-white">
                CRUX
              </span>
            </Link>
            <span className="h-3.5 w-px bg-[var(--border)]" aria-hidden="true" />
            <span className="text-[13px] text-[var(--muted)]">{scopeLabel}</span>
          </div>

          <div className="flex items-center gap-6">
            <nav
              aria-label="Workspace views"
              className="hidden items-center gap-5 sm:flex"
            >
              {NAV_ITEMS.slice(0, 3).map((item) => {
                const active = item.match(pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    data-active={active ? "true" : "false"}
                    className="term-tab h-12"
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 text-[12px] text-[var(--muted)]">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[var(--positive)]"
                aria-hidden="true"
              />
              <span className="num">Centaur v2 live</span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 px-5 py-6 md:px-8 md:py-7">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (<768px) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex h-14 items-center justify-around border-t border-[var(--border)] bg-[var(--surface)] md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.match(pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] ${
                active ? "text-white" : "text-[var(--muted)]"
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-6 top-0 h-[1px] bg-[var(--accent)]"
                />
              )}
              <Icon className="h-4 w-4" />
              <span>{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
