"use client";

import { useMemo, useState } from "react";
import { Chrome, Download, Loader2, Search } from "lucide-react";
import type { CallReceipt } from "@/lib/crux/receipt";
import { cn } from "@/lib/utils";
import { PositionProofCard, PROOF_STATUS } from "./PositionProofCard";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { PageHeader } from "./ui/page";

export function ProofClient({
  initialBase,
  initialCallers,
  initialHandle,
  initialAsset,
  initialError,
}: {
  initialBase: CallReceipt | null;
  initialCallers: CallReceipt[];
  initialHandle: string | null;
  initialAsset: string;
  initialError: string | null;
}) {
  const [callers, setCallers] = useState(initialCallers);
  const [base, setBase] = useState(initialBase);
  const [asset, setAsset] = useState(initialAsset);
  const [handleInput, setHandleInput] = useState(initialHandle ?? "");
  const [selected, setSelected] = useState<string | null>(
    initialHandle ?? initialCallers.find((c) => c.caller?.status === "holds")?.handle ?? initialCallers[0]?.handle ?? null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);

  const current = useMemo(
    () => callers.find((c) => c.handle?.toLowerCase() === selected?.toLowerCase()) ?? base,
    [callers, selected, base]
  );
  const inTrade = callers.filter((c) => c.caller?.status === "holds").length;

  async function check(e?: React.FormEvent) {
    e?.preventDefault();
    const sym = asset.trim().replace(/^\$/, "").toUpperCase();
    const h = handleInput.trim().replace(/^@/, "");
    if (!sym) return;
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ asset: sym, board: "1" });
      if (h) qs.set("handle", h);
      const res = await fetch(`/api/proof?${qs}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Check failed");
      setBase(json.base);
      setCallers(json.callers);
      setAsset(sym);
      const pick = h || json.callers.find((c: CallReceipt) => c.caller?.status === "holds")?.handle || json.callers[0]?.handle || null;
      setSelected(pick);
      const url = new URLSearchParams({ asset: sym });
      if (h) url.set("handle", h);
      window.history.replaceState(null, "", `/proof?${url}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Check failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Proof of Position" description="Did the caller on X actually take the trade?" />

      <form onSubmit={check} className="flex flex-col gap-2 rounded-[12px] border border-white/[0.07] bg-[#0d1220] p-3 sm:flex-row">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[13px] text-[#7a86a3]">@</span>
          <Input value={handleInput} onChange={(e) => setHandleInput(e.target.value)} placeholder="any X handle (optional)" aria-label="X handle" className="num pl-7" />
        </div>
        <div className="relative sm:w-36">
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[13px] text-[#7a86a3]">$</span>
          <Input value={asset} onChange={(e) => setAsset(e.target.value)} placeholder="NVDA" aria-label="Ticker" className="num pl-7 uppercase" />
        </div>
        <Button type="submit" disabled={loading} className="shrink-0">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          Check
        </Button>
      </form>

      {error && <div className="rounded-[10px] border border-[#fb7185]/25 bg-[#fb7185]/[0.06] px-4 py-3 text-[13px] text-[#fda4af]">{error}</div>}

      <div className={cn("grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]", loading && "opacity-60")}>
        <div>{current && <PositionProofCard key={`${current.handle}-${current.asset.symbol}-${current.generatedAt}`} proof={current} />}</div>

        <aside className="space-y-5">
          <section className="overflow-hidden rounded-[12px] border border-white/[0.07] bg-[#0d1220]">
            <header className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
              <h2 className="text-[13.5px] font-medium text-[#e6eaf5]">Callers on ${base?.asset.symbol ?? asset}</h2>
              <span className="num text-[12px] text-[#7a86a3]">
                {inTrade}/{callers.length} in the trade
              </span>
            </header>
            {callers.length === 0 ? (
              <div className="px-4 py-8 text-center text-[12.5px] text-[#7a86a3]">No tracked callers for this ticker yet.</div>
            ) : (
              <ul className="divide-y divide-white/[0.05]">
                {callers.map((c) => {
                  const st = PROOF_STATUS[c.caller?.status ?? "not_found"];
                  const Icon = st.icon;
                  const on = c.handle?.toLowerCase() === selected?.toLowerCase();
                  return (
                    <li key={c.handle}>
                      <button
                        type="button"
                        onClick={() => setSelected(c.handle)}
                        className={cn(
                          "flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors",
                          on ? "bg-[#6e8eff]/[0.1]" : "hover:bg-white/[0.025]"
                        )}
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-medium text-[#e6eaf5]">@{c.handle}</span>
                          <span className="block truncate text-[11.5px] text-[#7a86a3]">
                            {c.caller?.winRatePct != null ? `${c.caller.winRatePct.toFixed(0)}% win · ` : ""}
                            {c.caller?.traderName ?? ""}
                          </span>
                        </span>
                        <span className={cn("inline-flex shrink-0 items-center gap-1.5 text-[12px] font-medium", st.tone)}>
                          <Icon className="h-3.5 w-3.5" />
                          {st.short}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="rounded-[12px] border border-white/[0.07] bg-[#0d1220] p-4">
            <div className="flex items-center gap-2 text-[13.5px] font-medium text-[#e6eaf5]">
              <Chrome className="h-4 w-4 text-[#7a86a3]" />
              CRUX for X
            </div>
            <p className="mt-1 text-[12.5px] text-[#97a2bc]">The same check under every tweet with a $ticker.</p>
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#fb7185]/30 bg-[#fb7185]/[0.08] px-2.5 py-0.5 font-mono text-[11.5px] text-[#fda4af]">
              <b>CRUX</b> $NVDA · BLOCK · gap −73 <span className="border-l border-white/15 pl-1.5 text-[#6ee7b7]">in trade</span>
            </div>
            <a
              href="/crux-for-x.zip"
              download
              className="mt-4 inline-flex h-9 w-full items-center justify-center gap-2 rounded-[8px] bg-[#e6eaf5] text-[13px] font-medium text-[#070a12] transition-colors hover:bg-white"
            >
              <Download className="h-4 w-4" />
              Download extension
            </a>
            <p className="mt-2 text-center text-[11.5px] text-[#7a86a3]">Unzip → chrome://extensions → Load unpacked</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
