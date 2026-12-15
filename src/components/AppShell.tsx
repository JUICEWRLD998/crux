"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Command, Search } from "lucide-react";
import { CruxMark } from "./CruxMark";
import { CommandPalette } from "./CommandPalette";
import { buttonVariants } from "./ui/button";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  {
    href: "/",
    label: "Conviction Radar",
    match: (p: string) => p === "/" || p.startsWith("/debates"),
  },
  {
    href: "/xray",
    label: "Book X-Ray",
    match: (p: string) => p.startsWith("/xray"),
  },
  {
    href: "/gate",
    label: "Trade Gate & MCP",
    match: (p: string) => p.startsWith("/gate"),
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [cmdOpen, setCmdOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-paper)] text-[var(--color-ink)]">
      {/* Hallmark Cobalt N13 Bordered Full-Width Top Navigation + Working ⌘K */}
      <header className="sticky top-0 z-30 border-b border-[var(--color-rule)] bg-[var(--color-paper)]/92 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-4 px-5 md:px-8">
          <div className="flex items-center gap-7">
            <Link href="/" className="flex items-center gap-2.5 whitespace-nowrap">
              <CruxMark size={24} />
              <span className="font-[family-name:var(--font-display)] text-[17px] font-bold tracking-[-0.03em] text-[var(--color-ink)]">
                CRUX
              </span>
              <span className="hidden rounded border border-[var(--color-accent)]/25 bg-[var(--color-accent-soft)] px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-semibold tracking-[0.05em] text-[var(--color-accent)] sm:inline-flex">
                CENTAUR V2
              </span>
            </Link>

            <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
              {NAV_LINKS.map((item) => {
                const active = item.match(pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "whitespace-nowrap rounded-[6px] px-3 py-1.5 text-[13px] font-medium transition-colors",
                      active
                        ? "bg-white text-[var(--color-ink)] shadow-2xs ring-1 ring-[var(--color-rule)]"
                        : "text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-ink)]"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              aria-label="Open command palette"
              className="hidden h-9 items-center gap-2.5 rounded-[6px] border border-[var(--color-rule)] bg-white px-3 text-[12px] text-[var(--color-ink-3)] shadow-2xs transition-colors hover:border-[var(--color-rule-strong)] hover:text-[var(--color-ink)] sm:inline-flex cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Jump to thesis or wallet...</span>
              <kbd className="ml-2 inline-flex items-center gap-0.5 rounded border border-[var(--color-rule)] bg-[var(--color-paper)] px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[10px] text-[var(--color-ink-2)]">
                <Command className="h-2.5 w-2.5" />K
              </kbd>
            </button>

            <Link
              href="/xray"
              className={cn(buttonVariants({ variant: "default", size: "default" }))}
            >
              <span>X-Ray Book</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Clean mobile route bar */}
        <div className="flex items-center gap-1 overflow-x-auto border-t border-[var(--color-rule)] bg-white px-5 py-1.5 md:hidden">
          {NAV_LINKS.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "whitespace-nowrap rounded-[5px] px-2.5 py-1 text-[12px] font-medium",
                  active
                    ? "bg-[var(--color-accent-soft)] text-[var(--color-accent)]"
                    : "text-[var(--color-ink-2)]"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </header>

      <main className="flex-1">{children}</main>

      {/* Hallmark Ft2 Inline Single-Line Footer */}
      <footer className="mt-16 border-t border-[var(--color-rule)] bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-3 px-5 py-5 text-[12px] text-[var(--color-ink-3)] sm:flex-row sm:items-center md:px-8">
          <div className="flex items-center gap-2.5">
            <CruxMark size={16} />
            <span className="font-[family-name:var(--font-display)] font-semibold text-[var(--color-ink)]">
              CRUX
            </span>
            <span>Evidence-weighted thesis intelligence, live on Centaur API v2.</span>
          </div>
          <div className="flex items-center gap-4 font-[family-name:var(--font-mono)] text-[11px]">
            <a
              href="https://docs.centaur.io"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--color-accent)]"
            >
              Centaur Docs
            </a>
            <a
              href="https://github.com/JUICEWRLD998/crux"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--color-accent)]"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
  );
}
