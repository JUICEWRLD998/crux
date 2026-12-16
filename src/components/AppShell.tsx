"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  Cpu,
  Menu,
  X,
  Fingerprint,
  Github,
  Radar,
  ScanSearch,
  Search,
  Send,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { CruxMark } from "./CruxMark";
import { CommandPalette } from "./CommandPalette";
import { buttonVariants } from "./ui/button";
import { cn } from "@/lib/utils";

const WORKSPACE = [
  {
    href: "/radar",
    label: "Conviction Radar",
    short: "Radar",
    icon: Radar,
    match: (p: string) => p.startsWith("/radar") || p.startsWith("/debates"),
  },
  {
    href: "/xray",
    label: "Book X-Ray",
    short: "X-Ray",
    icon: ScanSearch,
    match: (p: string) => p.startsWith("/xray"),
  },
  {
    href: "/gate",
    label: "Pre-Trade Gate",
    short: "Gate",
    icon: ShieldCheck,
    match: (p: string) => p.startsWith("/gate"),
  },
  {
    href: "/proof",
    label: "Proof of Position",
    short: "Proof",
    icon: Fingerprint,
    match: (p: string) => p.startsWith("/proof"),
  },
];

const INTEGRATIONS = [
  {
    href: "/agents",
    label: "Agents & MCP",
    short: "Agents",
    icon: Cpu,
    match: (p: string) => p.startsWith("/agents"),
  },
];

function useCmdK() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  return [open, setOpen] as const;
}

function NavItem({
  href,
  label,
  icon: Icon,
  active,
  external,
  onClick,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  active?: boolean;
  external?: boolean;
  onClick?: () => void;
}) {
  const cls = cn(
    "group relative flex h-9 items-center gap-3 rounded-[8px] px-3 text-[13.5px] font-medium transition-colors duration-150",
    active
      ? "bg-[#6e8eff]/[0.12] text-white"
      : "text-[#97a2bc] hover:bg-white/[0.04] hover:text-[#e6eaf5]"
  );
  const inner = (
    <>
      {active && <span className="absolute top-2 bottom-2 -left-3 w-[3px] rounded-r-full bg-[#6e8eff]" />}
      <Icon
        strokeWidth={1.75}
        className={cn(
          "h-[17px] w-[17px] shrink-0",
          active ? "text-[#8fa8ff]" : "text-[#7a86a3] group-hover:text-[#bcc4d8]"
        )}
      />
      <span className="truncate">{label}</span>
      {external && <ArrowUpRight className="ml-auto h-3.5 w-3.5 text-[#56617c]" />}
    </>
  );
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls} onClick={onClick}>
        {inner}
      </a>
    );
  }
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={cls} onClick={onClick}>
      {inner}
    </Link>
  );
}

function SidebarSearch({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="Search theses, tickers or wallets"
      className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-[8px] border border-white/[0.07] bg-white/[0.025] px-3 text-[13px] text-[#7a86a3] transition-colors hover:border-white/[0.13] hover:text-[#bcc4d8]"
    >
      <Search className="h-3.5 w-3.5" />
      <span>Search</span>
      <kbd className="num ml-auto rounded border border-white/[0.08] px-1 text-[10.5px] text-[#7a86a3]">
        Ctrl K
      </kbd>
    </button>
  );
}

/* ---------------------------- Mobile menu ----------------------------- */

function MobileMenu({
  open,
  onClose,
  onSearch,
  pathname,
}: {
  open: boolean;
  onClose: () => void;
  onSearch: () => void;
  pathname: string;
}) {
  // Close on route change, lock page scroll while open, close on Escape.
  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <button
        type="button"
        aria-label="Close menu"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/60 backdrop-blur-[2px]"
      />
      <div className="absolute inset-y-0 right-0 flex w-[84%] max-w-[320px] flex-col border-l border-white/[0.08] bg-[#080c16] shadow-2xl">
        <div className="flex h-14 items-center justify-between px-4">
          <Link href="/" onClick={onClose} className="flex items-center gap-2">
            <CruxMark size={22} />
            <span className="text-[15px] font-semibold tracking-[-0.02em]">CRUX</span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-10 w-10 items-center justify-center rounded-md text-[#97a2bc] hover:bg-white/[0.05]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onSearch();
            }}
            className="flex h-11 w-full items-center gap-2 rounded-[8px] border border-white/[0.07] bg-white/[0.025] px-3 text-[14px] text-[#7a86a3]"
          >
            <Search className="h-4 w-4" />
            Search theses, tickers, wallets
          </button>
        </div>
        <nav aria-label="Primary" className="mt-4 flex flex-col gap-1 overflow-y-auto px-3 [&_a]:h-11 [&_a]:text-[15px]">
          {[...WORKSPACE, ...INTEGRATIONS].map((item) => (
            <NavItem
              key={item.href}
              href={item.href}
              label={item.label}
              icon={item.icon}
              active={item.match(pathname)}
              onClick={onClose}
            />
          ))}
          <NavItem href="https://t.me/cruxii_bot" label="Telegram bot" icon={Send} external onClick={onClose} />
          <NavItem href="https://github.com/JUICEWRLD998/crux" label="Source" icon={Github} external onClick={onClose} />
        </nav>
        <div className="mt-auto p-3">
          <div className="flex items-center gap-2.5 rounded-[8px] border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-[12px] text-[#97a2bc]">
            <span className="inline-flex h-2 w-2 rounded-full bg-[#34d399]" />
            Centaur API v2 · live
          </div>
        </div>
      </div>
    </div>
  );
}

function MenuButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Open menu"
      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-md text-[#e6eaf5] hover:bg-white/[0.05]"
    >
      <Menu className="h-5 w-5" />
    </button>
  );
}

/* ----------------------------- App layout ----------------------------- */

function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [cmdOpen, setCmdOpen] = useCmdK();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  return (
    <div className="min-h-screen bg-[#070a12] text-[#e6eaf5]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[240px] flex-col border-r border-white/[0.06] bg-[linear-gradient(180deg,#0a0f1d_0%,#080c16_100%)] lg:flex">
        <div className="flex h-16 items-center px-4">
          <Link href="/" className="flex items-center gap-2.5">
            <CruxMark size={26} />
            <span className="leading-tight">
              <span className="block text-[15px] font-semibold tracking-[-0.02em] text-white">CRUX</span>
              <span className="block text-[11px] text-[#7a86a3]">Conviction, verified</span>
            </span>
          </Link>
        </div>

        <div className="px-3">
          <SidebarSearch onOpen={() => setCmdOpen(true)} />
        </div>

        <nav aria-label="Primary" className="mt-5 flex flex-col gap-0.5 px-3">
          <div className="px-3 pb-2 text-[10.5px] font-medium tracking-[0.12em] text-[#56617c] uppercase">
            Workspace
          </div>
          {WORKSPACE.map((item) => (
            <NavItem
              key={item.href}
              href={item.href}
              label={item.label}
              icon={item.icon}
              active={item.match(pathname)}
            />
          ))}

          <div className="px-3 pt-6 pb-2 text-[10.5px] font-medium tracking-[0.12em] text-[#56617c] uppercase">
            Integrations
          </div>
          {INTEGRATIONS.map((item) => (
            <NavItem
              key={item.href}
              href={item.href}
              label={item.label}
              icon={item.icon}
              active={item.match(pathname)}
            />
          ))}
          <NavItem href="https://t.me/cruxii_bot" label="Telegram bot" icon={Send} external />
        </nav>

        <div className="mt-auto p-3">
          <div className="flex items-center gap-2.5 rounded-[8px] border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-[12px] text-[#97a2bc]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#34d399] opacity-50" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#34d399]" />
            </span>
            Centaur API v2 · live
          </div>
          <a
            href="https://github.com/JUICEWRLD998/crux"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex items-center gap-2 px-3 text-[12px] text-[#7a86a3] transition-colors hover:text-[#e6eaf5]"
          >
            <Github className="h-3.5 w-3.5" />
            Source
          </a>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#070a12]/95 backdrop-blur lg:hidden">
        <div className="flex h-14 items-center justify-between pr-2 pl-4">
          <Link href="/" className="flex items-center gap-2">
            <CruxMark size={22} />
            <span className="text-[15px] font-semibold tracking-[-0.02em]">CRUX</span>
          </Link>
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              aria-label="Search"
              className="flex h-10 w-10 items-center justify-center rounded-md text-[#97a2bc] hover:bg-white/[0.05]"
            >
              <Search className="h-4 w-4" />
            </button>
            <MenuButton onClick={() => setMenuOpen(true)} />
          </div>
        </div>
      </header>
      <MobileMenu open={menuOpen} onClose={closeMenu} onSearch={() => setCmdOpen(true)} pathname={pathname} />

      <div className="lg:pl-[240px]">
        <main className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
          {children}
        </main>
      </div>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
  );
}

/* --------------------------- Landing layout --------------------------- */

function LandingLayout({ children }: { children: React.ReactNode }) {
  const [cmdOpen, setCmdOpen] = useCmdK();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  return (
    <div className="flex min-h-screen flex-col bg-[#070a12] text-[#e6eaf5]">
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#070a12]/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-4 px-5 md:px-8">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2.5">
              <CruxMark size={22} />
              <span className="text-[15px] font-semibold tracking-[-0.02em]">CRUX</span>
            </Link>
            <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
              {[...WORKSPACE, ...INTEGRATIONS].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-md px-2.5 py-1.5 text-[13px] text-[#97a2bc] transition-colors hover:text-[#e6eaf5]"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              aria-label="Search"
              className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#97a2bc] transition-colors hover:bg-white/[0.05] hover:text-[#e6eaf5] sm:flex"
            >
              <Search className="h-4 w-4" />
            </button>
            <Link
              href="/radar"
              className={cn(buttonVariants({ variant: "default", size: "sm" }), "h-8")}
            >
              Open app
            </Link>
            <div className="md:hidden">
              <MenuButton onClick={() => setMenuOpen(true)} />
            </div>
          </div>
        </div>
      </header>
      <MobileMenu open={menuOpen} onClose={closeMenu} onSearch={() => setCmdOpen(true)} pathname="/" />

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-5 md:px-8">{children}</main>

      <footer className="border-t border-white/[0.06]">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-3 px-5 py-8 text-[12.5px] text-[#7a86a3] sm:flex-row sm:items-center sm:justify-between md:px-8">
          <div className="flex items-center gap-2.5">
            <CruxMark size={16} />
            <span>CRUX · evidence-weighted thesis intelligence on Centaur API v2</span>
          </div>
          <div className="flex items-center gap-5">
            <a href="https://t.me/cruxii_bot" target="_blank" rel="noopener noreferrer" className="hover:text-[#e6eaf5]">
              Telegram
            </a>
            <a href="https://docs.centaur.io" target="_blank" rel="noopener noreferrer" className="hover:text-[#e6eaf5]">
              Centaur docs
            </a>
            <a href="https://github.com/JUICEWRLD998/crux" target="_blank" rel="noopener noreferrer" className="hover:text-[#e6eaf5]">
              GitHub
            </a>
          </div>
        </div>
      </footer>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/") return <LandingLayout>{children}</LandingLayout>;
  return <AppLayout>{children}</AppLayout>;
}
