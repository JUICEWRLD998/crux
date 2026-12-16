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
    href: "/radar",
    label: "Conviction Radar",
    match: (p: string) => p.startsWith("/radar") || p.startsWith("/debates"),
  },
  {
    href: "/xray",
    label: "Book X-Ray",
    match: (p: string) => p.startsWith("/xray"),
  },
  {
    href: "/gate",
    label: "Pre-Trade Gate",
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
    <div className="flex min-h-screen flex-col">
      {/* Cohesive Obsidian Translucent Top Navigation (Linear / Arkham craft) */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#070a10]/82 backdrop-blur-xl">
        <div className="mx-auto flex h-15 max-w-[1320px] items-center justify-between gap-4 px-5 md:px-8">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2.5 whitespace-nowrap">
              <CruxMark size={26} />
              <span className="text-[16px] font-bold tracking-[-0.03em] text-white">
                Crux
              </span>
              <span className="hidden items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300 sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Live Centaur v2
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
                      "whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors",
                      active
                        ? "bg-white/[0.08] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                        : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-100"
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
              className="hidden h-9 items-center gap-2.5 rounded-lg border border-slate-800 bg-[#0d121d] px-3 text-[12.5px] text-slate-400 transition-colors hover:border-slate-700 hover:text-slate-200 sm:inline-flex cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 text-slate-500" />
              <span>Search theses or wallets...</span>
              <kbd className="ml-2 inline-flex items-center gap-0.5 rounded border border-slate-700/80 bg-[#070a10] px-1.5 py-0.5 num text-[11px] text-slate-400">
                <Command className="h-2.5 w-2.5" />K
              </kbd>
            </button>

            <Link
              href="/xray"
              className={cn(buttonVariants({ variant: "default", size: "default" }))}
            >
              <span>X-Ray Wallet</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Clean mobile nav */}
        <div className="flex items-center gap-1 overflow-x-auto border-t border-white/[0.06] bg-[#0a0f18] px-5 py-1.5 md:hidden">
          {NAV_LINKS.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "whitespace-nowrap rounded-md px-3 py-1 text-[12.5px] font-medium",
                  active
                    ? "bg-blue-500/15 text-blue-300"
                    : "text-slate-400"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1320px] flex-1 px-5 py-6 md:px-8 md:py-7">
        {children}
      </main>

      <footer className="mt-14 border-t border-white/[0.07]">
        <div className="mx-auto flex max-w-[1320px] flex-col items-start justify-between gap-3 px-5 py-6 text-[12.5px] text-slate-400 sm:flex-row sm:items-center md:px-8">
          <div className="flex items-center gap-2.5">
            <CruxMark size={18} />
            <span className="font-semibold text-slate-300">Crux</span>
            <span>Evidence-weighted thesis intelligence powered by Centaur API v2.</span>
          </div>
          <div className="flex items-center gap-5 text-[12px]">
            <a
              href="https://docs.centaur.io"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-200"
            >
              Centaur API Docs
            </a>
            <a
              href="https://github.com/JUICEWRLD998/crux"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-200"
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
