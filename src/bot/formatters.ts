import type { ConvictionRadarPayload, ScoredThesis } from "../lib/crux/conviction";
import type { CruxDebatePayload } from "../lib/crux/debate";
import type { TradeGatePayload } from "../lib/crux/gate";
import type { WatchAlertItem } from "../lib/crux/watch";
import type { BookXrayPayload } from "../lib/crux/xray";
import type { WatchSubscription } from "../lib/store";

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function getAppBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") ||
    "http://localhost:3000"
  );
}

/**
 * Telegram rejects non-HTTPS or localhost URLs in InlineKeyboard .url() buttons.
 */
export function isPublicHttpsUrl(url: string): boolean {
  return /^https:\/\/(?!localhost\b|127\.0\.0\.1\b)/i.test(url);
}

function formatUsdCompact(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "N/A";
  const abs = Math.abs(val);
  const sign = val < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`;
  return `${sign}$${abs.toFixed(0)}`;
}

export function formatWelcomeHtml(): string {
  return [
    `<b>CRUX — Evidence-Weighted Thesis Terminal</b>`,
    `<i>Powered by Centaur API v2, Hyperliquid &amp; OpenRouter AI</i>`,
    ``,
    `Re-scores live market narratives by verified 30D skill and active holdings instead of social reach.`,
    ``,
    `<b>Commands:</b>`,
    `• <code>/radar</code> or <code>/radar quiet</code> — Live Conviction Radar (Hype Traps vs. Quiet Conviction)`,
    `• <code>/xray 0x...</code> or paste any <code>0x</code> address — Live Hyperliquid Book X-Ray + PNG Card`,
    `• <code>/xray BTC long, NVDA long</code> — Stress-test a multi-asset book`,
    `• <code>/check BTC long</code> or plain-English take — 6-point Pre-Trade Gate (PASS / CAUTION / BLOCK)`,
    `• <code>/debate NVDA</code> — Bull vs. Bear Crux Scorecard (Reach vs. Verified Evidence)`,
    `• <code>/ask Why is BTC long a hype trap?</code> — Grounded AI Red-Team Analyst`,
    `• <code>/watch 0x...</code> or <code>/watch BTC</code> — Subscribe to live Thesis Stop-Loss alerts`,
    `• <code>/watchlist</code> / <code>/unwatch</code> — Manage active watch subscriptions`,
    `• <code>/graveyard</code> — Inspect live recently invalidated theses &amp; backer exit discipline`,
    ``,
    `Tap a quick action below to run live Centaur intelligence now:`,
  ].join("\n");
}

export function formatRadarHtml(
  radar: ConvictionRadarPayload,
  filter: "traps" | "quiet" | "debates" | "all"
): string {
  const base = getAppBaseUrl();

  let list: ScoredThesis[];
  let title: string;
  if (filter === "traps") {
    list = [...radar.hypeTraps].sort(
      (a, b) => a.divergenceDelta - b.divergenceDelta
    );
    title = "Top Live Hype Traps (High Reach, Weak Skill)";
  } else if (filter === "quiet") {
    list = [...radar.quietConviction].sort(
      (a, b) => b.evidenceScore - a.evidenceScore
    );
    title = "Quiet Conviction (High Skill, Low Hype)";
  } else if (filter === "debates") {
    list = radar.activeDebates;
    title = "Active Bull vs. Bear Crux Debates";
  } else {
    list = [...radar.scoredTheses].sort(
      (a, b) => Math.abs(b.divergenceDelta) - Math.abs(a.divergenceDelta)
    );
    title = "Widest Reach vs. Verified Evidence Gaps";
  }

  const rows = list.slice(0, 6).map((t, idx) => {
    const icon =
      t.quadrant === "hype_trap"
        ? "🔴"
        : t.quadrant === "quiet_conviction" ||
            t.quadrant === "validated_consensus"
          ? "🟢"
          : "⚪";
    const delta = `${t.divergenceDelta >= 0 ? "+" : ""}${t.divergenceDelta}`;
    return [
      `${idx + 1}. ${icon} <b>${escapeHtml(t.asset.symbol)} ${t.side.toUpperCase()}</b> — <code>${delta} pts</code> (Reach ${t.reachScore.toFixed(0)} → Evidence <b>${t.evidenceScore.toFixed(0)}</b>)`,
      `    ${escapeHtml(t.title)}`,
      `    <i>Holders: ${t.activeHolderCount}/${t.analyzedBackers} | Talk: ${t.talkOnlyRatioPct}% | /debate ${escapeHtml(t.asset.symbol)}</i>`,
    ].join("\n");
  });

  return [
    `<b>CRUX Conviction Radar — ${escapeHtml(title)}</b>`,
    `Live scan: <b>${radar.hypeTraps.length}</b> hype traps | <b>${radar.activeDebates.length}</b> debates | <b>${radar.signalHighlights.crowdFadeCount}</b> crowd fade | <b>${radar.signalHighlights.smartMoneyCount}</b> smart money`,
    ``,
    ...(rows.length > 0
      ? rows
      : ["<i>No theses matched this filter right now. Try Hype Traps or All.</i>"]),
    ``,
    `Full interactive terminal: ${escapeHtml(`${base}/radar`)}`,
  ].join("\n");
}

export function formatXrayCaptionHtml(
  xray: BookXrayPayload,
  shareId: string
): string {
  const base = getAppBaseUrl();
  const targetLabel = xray.address
    ? `${xray.address.slice(0, 6)}...${xray.address.slice(-4)}`
    : xray.label;
  const riskLines =
    xray.urgentRisks.length > 0
      ? xray.urgentRisks
          .slice(0, 3)
          .map((r, i) => `${i + 1}. ${escapeHtml(r)}`)
          .join("\n")
      : "No acute crowd-fade or invalidation risks flagged right now.";

  const lines = [
    `<b>CRUX Book X-Ray — Grade ${escapeHtml(xray.resilienceGrade)} (${xray.resilienceScore}/100)</b>`,
    `Target: <code>${escapeHtml(targetLabel)}</code>`,
    `• <b>Effective Independent Bets:</b> ${xray.effectiveIndependentBets} / ${xray.analyzedPositionsCount} (${xray.diversificationRatioPct}% independence)`,
    `• <b>Notional:</b> ${formatUsdCompact(xray.totalNotionalUsd)} | <b>Crowd Traps:</b> ${xray.crowdFadeTrapCount} | <b>Smart Money:</b> ${xray.smartMoneyAlignedCount}`,
    ``,
    `<b>Top Book Risks:</b>`,
    riskLines,
    ``,
    `Interactive report: ${escapeHtml(`${base}/xray/${shareId}`)}`,
  ];

  // Telegram photo captions have a 1024-char cap
  const joined = lines.join("\n");
  return joined.length > 1000 ? `${joined.slice(0, 995)}...` : joined;
}

export function formatGateHtml(
  gate: TradeGatePayload,
  parsedTake?: { asset: string; direction: string; coreClaim: string } | null
): string {
  const base = getAppBaseUrl();
  const sym = gate.resolvedAsset?.symbol ?? gate.input.assetQuery.toUpperCase();
  const dir = gate.input.direction.toUpperCase();
  const verdictBadge =
    gate.verdict === "BLOCK"
      ? "🔴 BLOCK"
      : gate.verdict === "CAUTION"
        ? "🟡 CAUTION"
        : "🟢 PASS";

  const checkLines = gate.checks.map((c) => {
    const icon = c.status === "PASS" ? "✅" : c.status === "WARN" ? "⚠️" : "❌";
    return `${icon} <b>${escapeHtml(c.label)}</b> (<code>${escapeHtml(c.metricValue)}</code>)\n    ${escapeHtml(c.summary)}`;
  });

  const stops = gate.dynamicThesisStops
    .slice(0, 3)
    .map((s, i) => `${i + 1}. ${escapeHtml(s)}`);

  const alts = gate.alternativeExpressions
    .slice(0, 2)
    .map(
      (a) =>
        `• <b>${escapeHtml(a.symbol)} ${a.direction.toUpperCase()}</b> — ${escapeHtml(a.rationale)}`
    );

  const sections = [
    `<b>CRUX Pre-Trade Gate — ${verdictBadge}</b>`,
    `Trade: <b>${escapeHtml(dir)} ${escapeHtml(sym)}</b> | Score: <b>${gate.score}/100</b> | Size Cap: <b>${gate.suggestedSizeMultiplier}x</b>`,
    parsedTake
      ? `<i>AI parsed take → ${escapeHtml(parsedTake.asset)} ${escapeHtml(parsedTake.direction.toUpperCase())} (${escapeHtml(parsedTake.coreClaim)})</i>`
      : "",
    ``,
    escapeHtml(gate.headline),
    ``,
    `<b>Audit Checks:</b>`,
    ...checkLines,
    gate.opposingCrux
      ? `\n<b>Opposing Crux (${gate.opposingCrux.backerCount} backers):</b>\n${escapeHtml(gate.opposingCrux.title)}${gate.opposingCrux.crux ? `\n<i>Crux: ${escapeHtml(gate.opposingCrux.crux)}</i>` : ""}`
      : "",
    stops.length > 0 ? `\n<b>Dynamic Thesis Stops:</b>\n${stops.join("\n")}` : "",
    alts.length > 0
      ? `\n<b>Uncrowded Specialist Alternatives:</b>\n${alts.join("\n")}`
      : "",
    ``,
    `Open in terminal: ${escapeHtml(`${base}/gate?asset=${encodeURIComponent(sym)}&direction=${gate.input.direction}`)}`,
  ].filter(Boolean);

  return sections.join("\n");
}

export function formatDebateHtml(debate: CruxDebatePayload): string {
  const base = getAppBaseUrl();
  const primary = debate.primarySide;
  const counter = debate.counterparts[0] ?? null;

  const lines = [
    `<b>CRUX Debate Courtroom — ${escapeHtml(debate.asset.symbol)} (${escapeHtml(debate.asset.name)})</b>`,
    debate.cruxQuestion
      ? `<b>Crux Question:</b> <i>${escapeHtml(debate.cruxQuestion)}</i>`
      : "",
    ``,
    `<b>Reach Verdict:</b> Bull ${debate.reachVerdict.bullPct}% vs. Bear ${debate.reachVerdict.bearPct}%`,
    `<b>Verified Evidence Verdict:</b> Bull ${debate.evidenceVerdict.bullPct}% vs. Bear ${debate.evidenceVerdict.bearPct}%${debate.verdictFlipped ? " ⚡ <b>VERDICT FLIPPED</b>" : ""}`,
    ``,
    `<b>Primary Side (${primary.side.toUpperCase()}):</b> ${escapeHtml(primary.title)}`,
    `• Reach: ${primary.reachScore} → Evidence: <b>${primary.evidenceScore}</b> (${primary.divergenceDelta >= 0 ? "+" : ""}${primary.divergenceDelta} pts)`,
    `• Skin-in-the-Game: ${primary.activeHolderCount}/${primary.analyzedBackers} active holders | ${primary.talkOnlyRatioPct}% talk-only`,
    primary.wrongIf
      ? `• <b>Wrong If:</b> ${escapeHtml(primary.wrongIf)}`
      : "",
    counter
      ? `\n<b>Counter-Thesis (${counter.side.toUpperCase()}):</b> ${escapeHtml(counter.title)}\n• Reach: ${counter.reachScore} → Evidence: <b>${counter.evidenceScore}</b> | Holders: ${counter.activeHolderCount}/${counter.analyzedBackers}`
      : "",
    debate.contextNote
      ? `\n<b>Web Verification Note:</b> ${escapeHtml(debate.contextNote.text.slice(0, 260))}${debate.contextNote.text.length > 260 ? "..." : ""}`
      : "",
    ``,
    `Full Courtroom &amp; Backer Roster: ${escapeHtml(`${base}/debates/${primary.id}`)}`,
  ].filter(Boolean);

  return lines.join("\n");
}

export function formatWatchAlertHtml(
  sub: WatchSubscription,
  alerts: WatchAlertItem[]
): string {
  const lines = [
    `🚨 <b>CRUX Thesis Stop-Loss Alert</b>`,
    `Watched Target: <b>${escapeHtml(sub.label)}</b> (<code>${escapeHtml(sub.target)}</code>)`,
    ``,
    ...alerts.map((a) => {
      const icon = a.severity === "high" ? "🔴" : "🟡";
      const cites =
        a.citations && a.citations.length > 0
          ? `\n   Sources: ${a.citations
              .slice(0, 2)
              .map(
                (c) =>
                  `<a href="${escapeHtml(c.url)}">${escapeHtml(c.title || "Citation")}</a>`
              )
              .join(" | ")}`
          : "";
      return `${icon} <b>${escapeHtml(a.title)}</b>\n   ${escapeHtml(a.detail)}${cites}`;
    }),
  ];
  return lines.join("\n");
}

export function formatLiveDemoAlertHtml(demo: {
  symbol: string;
  side: string;
  thesisId: number;
  title: string;
  wrongIf: string | null;
  endedAt: string | null;
  endReason: string | null;
  cutBeforeDeathCount: number;
  heldPastInvalidationCount: number;
  citations: Array<{ url: string; title?: string }>;
}): string {
  const base = getAppBaseUrl();
  const cites =
    demo.citations.length > 0
      ? `\n<b>Web Verification Citations:</b>\n${demo.citations
          .map(
            (c) =>
              `• <a href="${escapeHtml(c.url)}">${escapeHtml(c.title || c.url)}</a>`
          )
          .join("\n")}`
      : "";

  return [
    `🚨 <b>LIVE THESIS STOP-LOSS TRIGGERED (Centaur Graveyard)</b>`,
    `Asset: <b>${escapeHtml(demo.symbol)} ${escapeHtml(demo.side.toUpperCase())}</b> (Thesis #${demo.thesisId})`,
    ``,
    `<b>Invalidated Thesis:</b> ${escapeHtml(demo.title)}`,
    demo.wrongIf ? `<b>Triggered Wrong-If:</b> ${escapeHtml(demo.wrongIf)}` : "",
    demo.endedAt ? `<b>Invalidated At:</b> <code>${escapeHtml(demo.endedAt.slice(0, 10))}</code>` : "",
    ``,
    `<b>Backer Exit Discipline:</b>`,
    `• Cut before invalidation: <b>${demo.cutBeforeDeathCount}</b>`,
    `• Bagheld past invalidation: <b>${demo.heldPastInvalidationCount}</b>`,
    cites,
    ``,
    `Subscribe your own wallet/assets with <code>/watch 0x...</code> or <code>/watch BTC</code>`,
    `Inspect full Graveyard: ${escapeHtml(`${base}/radar#graveyard`)}`,
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * Converts basic Markdown (**bold**, bullets) from AI output into clean Telegram HTML.
 */
export function markdownToTelegramHtml(markdown: string): string {
  const escaped = escapeHtml(markdown);
  return escaped
    .replace(/^#{1,3}\s+(.+)$/gm, "<b>$1</b>")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}
