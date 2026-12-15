import { Activity, ShieldAlert, Radar, Bot } from "lucide-react";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-16">
      <div className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium tracking-wide text-emerald-300">
        <Activity className="h-3.5 w-3.5" />
        PHASE 0 SCAFFOLD READY · CENTAUR API v2
      </div>

      <h1 className="text-4xl font-semibold tracking-tight text-slate-50 sm:text-5xl">
        CRUX
      </h1>
      <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-400">
        Evidence-Weighted Thesis Engine, Live Hyperliquid &amp; Multi-Asset Book
        X-Ray, Telegram Alert Bot, and AI Agent Pre-Trade Firewall — powered by
        verified Centaur trader data.
      </p>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-[#0e131b] p-5">
          <Radar className="h-5 w-5 text-emerald-400" />
          <h2 className="mt-3 text-sm font-semibold text-slate-100">
            Conviction Radar &amp; Crux Debates
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Reach-weighted popularity vs. skill-weighted evidence conviction
            across Crypto, Stocks, Commodities, and FX.
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0e131b] p-5">
          <ShieldAlert className="h-5 w-5 text-amber-400" />
          <h2 className="mt-3 text-sm font-semibold text-slate-100">
            Live Book X-Ray &amp; Overlap Graph
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Paste any Hyperliquid wallet or multi-asset book to uncover Crowd
            Fade traps, hidden thesis overlap, and active wrong-if triggers.
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0e131b] p-5">
          <Bot className="h-5 w-5 text-cyan-400" />
          <h2 className="mt-3 text-sm font-semibold text-slate-100">
            Pre-Trade Gate, Telegram Bot &amp; MCP
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Deterministic PASS / CAUTION / BLOCK firewall for humans, Telegram
            alpha chats, and autonomous AI trading agents.
          </p>
        </div>
      </div>
    </main>
  );
}
