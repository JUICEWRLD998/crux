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
    <div className="flex min-h-screen flex-col bg-[#060709] text-[#f4f5f7]">
      {/* Precision carbon top bar — 56px tall, 1px hairline, signature ice-cyan active edge line */}
      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#060709]/92 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1380px] items-center justify-between gap-4 px-6 md:px-10">
          <div className="flex h-full items-center gap-10">
            <Link href="/" className="flex items-center gap-2.5 whitespace-nowrap">
              <CruxMark size={24} />
              <span className="font-display text-[17px] font-semibold tracking-[-0.03em] text-[#f4f5f7]">
                CRUX
              </span>
              <span className="hidden items-center gap-1.5 border-l border-white/[0.1] pl-2.5 text-[12px] text-[#71717a] sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-[#34d399]" />
                Centaur v2
              </span>
            </Link>

            <nav aria-label="Primary navigation" className="hidden h-full items-center gap-1 md:flex">
              {NAV_LINKS.map((item) => {
                const active = item.match(pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex h-full items-center whitespace-nowrap px-3.5 text-[13px] font-medium transition-colors border-b-2 -mb-px",
                      active
                        ? "border-[#38bdf8] text-[#f4f5f7]"
                        : "border-transparent text-[#71717a] hover:text-[#d4d4d8]"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              aria-label="Open command palette"
              className="hidden h-8 items-center gap-2.5 rounded-md border border-white/[0.08] bg-[#0c0d11] px-3 text-[12.5px] text-[#71717a] transition-colors hover:border-white/[0.16] hover:text-[#d4d4d8] sm:inline-flex cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 text-[#52525b]" />
              <span>Search theses or 0x wallets</span>
              <kbd className="ml-2 inline-flex items-center gap-0.5 rounded border border-white/[0.1] bg-[#060709] px-1.5 py-0.5 num text-[10.5px] text-[#71717a]">
                <Command className="h-2.5 w-2.5" />K
              </kbd>
            </button>

            <Link
              href="/xray"
              className={cn(buttonVariants({ variant: "default", size: "sm" }), "h-8 px-3.5")}
            >
              <span>X-Ray Wallet</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Clean mobile nav */}
        <div className="flex items-center gap-1 overflow-x-auto border-t border-white/[0.06] bg-[#060709] px-5 md:hidden">
          {NAV_LINKS.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "whitespace-nowrap border-b-2 px-3 py-2 text-[12.5px] font-medium -mb-px",
                  active
                    ? "border-[#38bdf8] text-[#f4f5f7]"
                    : "border-transparent text-[#71717a]"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1380px] flex-1 px-6 py-8 md:px-10 md:py-10">
        {children}
      </main>

      <footer className="mt-20 border-t border-white/[0.07]">
        <div className="mx-auto flex max-w-[1380px] flex-col items-start justify-between gap-4 px-6 py-8 text-[12.5px] text-[#71717a] sm:flex-row sm:items-center md:px-10">
          <div className="flex items-center gap-2.5">
            <CruxMark size={18} />
            <span className="font-display font-semibold tracking-[-0.02em] text-[#e4e4e7]">CRUX</span>
            <span>Evidence-weighted thesis intelligence on Centaur API v2.</span>
          </div>
          <div className="flex items-center gap-6 text-[12.5px]">
            <a
              href="https://t.me/cruxii_bot"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-[#f4f5f7]"
            >
              Telegram @cruxii_bot
            </a>
            <a
              href="https://docs.centaur.io"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-[#f4f5f7]"
            >
              Centaur API Docs
            </a>
            <a
              href="https://github.com/JUICEWRLD998/crux"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-[#f4f5f7]"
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
