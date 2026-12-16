import Link from "next/link";
import { ArrowRight, ArrowUpRight, CircleCheck, CircleDashed, CircleHelp, CircleX } from "lucide-react";
import type { CallReceipt, CallerStatus } from "@/lib/crux/receipt";
import { cn } from "@/lib/utils";
import { GapBar, gapTone } from "./GapBar";
import { SideTag } from "./TerminalPrimitives";
import { VerdictChip } from "./ui/badge";

export const PROOF_STATUS: Record<CallerStatus, { label: string; short: string; tone: string; bar: string; icon: typeof CircleCheck }> = {
  holds: { label: "In the trade", short: "In the trade", tone: "text-[#34d399]", bar: "bg-[#34d399]", icon: CircleCheck },
  talk_only: { label: "Talk only", short: "Talk only", tone: "text-[#fb7185]", bar: "bg-[#fb7185]", icon: CircleX },
  flipped: { label: "Flipped to the other side", short: "Flipped", tone: "text-[#fb7185]", bar: "bg-[#fb7185]", icon: CircleX },
  posted_only: { label: "No scored position", short: "No position", tone: "text-[#fbbf24]", bar: "bg-[#fbbf24]", icon: CircleDashed },
  not_found: { label: "Not tracked by Centaur", short: "Not tracked", tone: "text-[#7a86a3]", bar: "bg-[#56617c]", icon: CircleHelp },
};

function fmtTime(iso: string) {
  const d = new Date(iso);
  return `${d.toISOString().slice(11, 16)} UTC`;
}

export function PositionProofCard({ proof, className }: { proof: CallReceipt; className?: string }) {
  const { asset, thesis, gate, caller, handle } = proof;
  const st = PROOF_STATUS[caller?.status ?? "not_found"];
  const Icon = st.icon;
  const side = gate?.direction ?? (thesis?.side === "short" ? "short" : "long");

  return (
    <article className={cn("crux-rise relative overflow-hidden rounded-[14px] border border-white/[0.08] bg-[#0d1220]", className)}>
      <span className={cn("absolute inset-x-0 top-0 h-[2px]", st.bar)} />
      <div className="flex items-start justify-between gap-4 p-6 pb-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/[0.1] bg-[#131a2b] text-[15px] font-semibold text-[#e6eaf5] uppercase">
            {(handle ?? asset.symbol).slice(0, 1)}
          </div>
          <div className="min-w-0">
            <div className="truncate text-[16px] font-semibold text-[#e6eaf5]">{handle ? `@${handle}` : `$${asset.symbol}`}</div>
            <div className="truncate text-[12.5px] text-[#7a86a3]">
              {caller?.traderName ? `${caller.traderName} · ` : ""}called ${asset.symbol}
            </div>
          </div>
        </div>
        {caller?.postUrl && (
          <a
            href={caller.postUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 text-[12.5px] text-[#7a86a3] hover:text-[#e6eaf5]"
          >
            View post
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      {handle && (
        <div className="border-y border-white/[0.06] bg-[#0a0e19] px-6 py-5">
          <div className={cn("flex items-center gap-2.5 text-[26px] font-semibold tracking-[-0.02em]", st.tone)}>
            <Icon className="h-7 w-7" strokeWidth={2} />
            {st.label}
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-4 text-[12px]">
            <div>
              <dt className="text-[#7a86a3]">Win rate 30D</dt>
              <dd className="num mt-1 text-[15px] text-[#e6eaf5]">
                {caller?.winRatePct != null ? `${caller.winRatePct.toFixed(0)}%` : "—"}
                {caller?.scored ? <span className="text-[12px] text-[#7a86a3]"> ({caller.scored})</span> : null}
              </dd>
            </div>
            <div>
              <dt className="text-[#7a86a3]">Side</dt>
              <dd className="mt-1 text-[15px] text-[#e6eaf5]">
                {caller?.withCrowd == null ? "—" : caller.withCrowd ? "With crowd" : "Against crowd"}
              </dd>
            </div>
            <div>
              <dt className="text-[#7a86a3]">Evidence weight</dt>
              <dd className="num mt-1 text-[15px] text-[#e6eaf5]">{caller?.weight != null ? caller.weight.toFixed(2) : "—"}</dd>
            </div>
          </dl>
        </div>
      )}

      <div className="space-y-4 p-6">
        {thesis && (
          <div>
            <div className="flex items-center justify-between gap-3 text-[12.5px]">
              <span className="flex min-w-0 items-center gap-2">
                <span className="num font-semibold text-[#e6eaf5]">${asset.symbol}</span>
                <SideTag side={side} />
                <span className="truncate text-[#7a86a3]">{thesis.title}</span>
              </span>
              <span className={cn("num shrink-0 font-medium", gapTone(thesis.gap))}>
                {thesis.gap > 0 ? "+" : ""}
                {thesis.gap.toFixed(1)}
              </span>
            </div>
            <GapBar reach={thesis.reach} evidence={thesis.evidence} size="md" className="mt-3" />
            <div className="num mt-2 flex justify-between text-[11.5px] text-[#7a86a3]">
              <span>evidence {thesis.evidence.toFixed(0)}</span>
              <span>
                {thesis.holders}/{thesis.backers} backers hold
              </span>
              <span>reach {thesis.reach.toFixed(0)}</span>
            </div>
          </div>
        )}
        {gate && (
          <div className="flex items-center justify-between gap-3 rounded-[10px] border border-white/[0.06] bg-[#0a0e19] px-4 py-3">
            <div className="flex items-center gap-3 text-[13px]">
              <span className="text-[#7a86a3]">Gate</span>
              <VerdictChip verdict={gate.verdict} />
              <span className="num text-[#bcc4d8]">{gate.size}× size</span>
            </div>
            <Link
              href={`/gate?asset=${asset.symbol}&direction=${side}`}
              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#e6eaf5] hover:text-[#8fa8ff]"
            >
              Open gate
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
        <div className="text-[11.5px] text-[#56617c]">Checked against live Centaur positions · {fmtTime(proof.generatedAt)}</div>
      </div>
    </article>
  );
}
