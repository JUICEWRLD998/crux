import { getCentaurClient } from "../centaur/client";
import { assetDirectory } from "../centaur/directory";
import type { CentaurCitation, CrowdFadeRow } from "../centaur/types";
import { isValidEthAddress } from "../external/hyperliquid";
import {
  generateShortId,
  listAllWatches,
  upsertWatch,
  type WatchSubscription,
} from "../store";
import { buildThesisGraveyard } from "./debate";
import { runBookXray } from "./xray";

export type WatchDigest = NonNullable<WatchSubscription["lastDigest"]>;

export interface WatchAlertItem {
  kind:
    | "thesis_invalidated"
    | "thesis_stale"
    | "crowd_fade_triggered"
    | "silent_specialist_exit";
  severity: "high" | "medium";
  title: string;
  detail: string;
  citations?: CentaurCitation[];
}

export interface WatchEvaluationSnapshot {
  digest: WatchDigest;
  summaryLine: string;
  thesisTitlesById: Record<number, string>;
  citationsById: Record<number, CentaurCitation[]>;
}

/**
 * Pure diff engine comparing two WatchDigest snapshots to emit actionable
 * Reason-Based Thesis Stop-Loss alerts.
 */
export function diffWatchDigests(
  previous: WatchDigest | null,
  current: WatchDigest,
  meta?: {
    thesisTitlesById?: Record<number, string>;
    citationsById?: Record<number, CentaurCitation[]>;
  }
): WatchAlertItem[] {
  if (!previous) return [];

  const alerts: WatchAlertItem[] = [];
  const prevInv = new Set(previous.invalidatedThesisIds);
  const prevStale = new Set(previous.staleThesisIds);
  const prevFade = new Set(previous.crowdFadeAssets.map((s) => s.toUpperCase()));

  for (const id of current.invalidatedThesisIds) {
    if (!prevInv.has(id)) {
      const title = meta?.thesisTitlesById?.[id] ?? `Centaur Thesis #${id}`;
      alerts.push({
        kind: "thesis_invalidated",
        severity: "high",
        title: `Backing Thesis Invalidated (#${id})`,
        detail: `"${title}" just moved to INVALIDATED on Centaur. Review your stop-loss immediately.`,
        citations: meta?.citationsById?.[id],
      });
    }
  }

  for (const id of current.staleThesisIds) {
    if (!prevStale.has(id)) {
      const title = meta?.thesisTitlesById?.[id] ?? `Centaur Thesis #${id}`;
      alerts.push({
        kind: "thesis_stale",
        severity: "medium",
        title: `Backing Thesis Turned Stale (#${id})`,
        detail: `"${title}" lost fresh trade support and decayed to STALE.`,
      });
    }
  }

  for (const symbol of current.crowdFadeAssets) {
    if (!prevFade.has(symbol.toUpperCase())) {
      alerts.push({
        kind: "crowd_fade_triggered",
        severity: "high",
        title: `Crowd Fade Trap Triggered on ${symbol.toUpperCase()}`,
        detail: `Centaur Position Intelligence now flags ${symbol.toUpperCase()} as overcrowded exit liquidity against your position.`,
      });
    }
  }

  if (current.silentExitCount > previous.silentExitCount) {
    const delta = current.silentExitCount - previous.silentExitCount;
    alerts.push({
      kind: "silent_specialist_exit",
      severity: "medium",
      title: `Silent Backer Exits / Smart Money Flip (+${delta})`,
      detail: `${delta} additional position(s) or top backers flipped/exited while the narrative remained loud.`,
    });
  }

  return alerts;
}

/**
 * Evaluates a watched Hyperliquid wallet or Centaur asset to capture a fresh digest.
 */
export async function evaluateWatchTarget(
  targetType: "hyperliquid" | "asset",
  target: string
): Promise<WatchEvaluationSnapshot> {
  const thesisTitlesById: Record<number, string> = {};
  const citationsById: Record<number, CentaurCitation[]> = {};

  if (targetType === "hyperliquid") {
    const xray = await runBookXray({
      kind: "hyperliquid",
      address: target,
      maxPositions: 10,
    });

    const invalidatedThesisIds: number[] = [];
    const staleThesisIds: number[] = [];
    const crowdFadeAssets: string[] = [];
    let silentExitCount = 0;

    for (const p of xray.positions) {
      if (p.recentInvalidatedThesis) {
        invalidatedThesisIds.push(p.recentInvalidatedThesis.id);
        thesisTitlesById[p.recentInvalidatedThesis.id] =
          `${p.symbol}: ${p.recentInvalidatedThesis.title}`;
      }
      if (p.supportingThesis && p.supportingThesis.status === "stale") {
        staleThesisIds.push(p.supportingThesis.id);
        thesisTitlesById[p.supportingThesis.id] =
          `${p.symbol}: ${p.supportingThesis.title}`;
      }
      if (p.crowdFadeAgainst) {
        crowdFadeAssets.push(p.symbol);
      }
      if (p.riskStatus === "smart_money_opposed") {
        silentExitCount++;
      }
    }

    return {
      digest: {
        invalidatedThesisIds: Array.from(new Set(invalidatedThesisIds)),
        staleThesisIds: Array.from(new Set(staleThesisIds)),
        crowdFadeAssets: Array.from(new Set(crowdFadeAssets)),
        silentExitCount,
      },
      summaryLine: `Grade ${xray.resilienceGrade} (${xray.resilienceScore}/100) | ${xray.effectiveIndependentBets}/${xray.analyzedPositionsCount} independent bets | ${crowdFadeAssets.length} crowd traps`,
      thesisTitlesById,
      citationsById,
    };
  }

  // Asset watch mode
  const client = getCentaurClient();
  const norm = await assetDirectory.resolveSymbol(target, undefined, client);
  if (!norm) {
    throw new Error(`Could not resolve Centaur asset "${target}".`);
  }

  const [assetThesesRes, endedRes, crowdFadeRes] = await Promise.all([
    client.getAssetTheses(norm.id).catch(() => ({ theses: [] })),
    client.listTheses({ state: "ended", limit: 25 }).catch(() => ({ theses: [] })),
    client.getCrowdFade(50).catch(() => ({ results: [] as CrowdFadeRow[] })),
  ]);

  const staleThesisIds: number[] = [];
  for (const t of assetThesesRes.theses ?? []) {
    if (t.status === "stale") {
      staleThesisIds.push(t.id);
      thesisTitlesById[t.id] = `${norm.symbol}: ${t.title}`;
    }
  }

  const invalidatedThesisIds: number[] = [];
  for (const t of endedRes.theses ?? []) {
    if (t.assetId === norm.id && t.status === "invalidated") {
      invalidatedThesisIds.push(t.id);
      thesisTitlesById[t.id] = `${norm.symbol}: ${t.title}`;
      if (t.end?.check?.citations?.length) {
        citationsById[t.id] = t.end.check.citations;
      }
    }
  }

  const fadeHit = (crowdFadeRes.results ?? []).find((r) => r.assetId === norm.id);
  const crowdFadeAssets = fadeHit ? [norm.symbol] : [];

  return {
    digest: {
      invalidatedThesisIds: Array.from(new Set(invalidatedThesisIds)),
      staleThesisIds: Array.from(new Set(staleThesisIds)),
      crowdFadeAssets,
      silentExitCount: 0,
    },
    summaryLine: `${norm.symbol} (${norm.name}) | ${(assetThesesRes.theses ?? []).length} active theses | ${invalidatedThesisIds.length} recent invalidations | Crowd fade: ${fadeHit ? "ACTIVE" : "Clear"}`,
    thesisTitlesById,
    citationsById,
  };
}

/**
 * Registers or updates a Telegram chat watch subscription with a live baseline snapshot.
 */
export async function registerWatchSubscription(params: {
  chatId: string;
  rawTarget: string;
}): Promise<{ subscription: WatchSubscription; summaryLine: string }> {
  const cleaned = params.rawTarget.trim();
  const isWallet = isValidEthAddress(cleaned);
  const targetType: "hyperliquid" | "asset" = isWallet ? "hyperliquid" : "asset";
  const target = isWallet ? cleaned.toLowerCase() : cleaned.toUpperCase();

  const evalSnap = await evaluateWatchTarget(targetType, target);
  const label = isWallet
    ? `Hyperliquid ${target.slice(0, 6)}...${target.slice(-4)}`
    : `Asset ${target}`;

  const existing = (await listAllWatches()).find(
    (w) => w.chatId === params.chatId && w.target.toLowerCase() === target.toLowerCase()
  );

  const now = new Date().toISOString();
  const sub: WatchSubscription = {
    id: existing?.id ?? generateShortId(),
    chatId: params.chatId,
    targetType,
    target,
    label,
    createdAt: existing?.createdAt ?? now,
    lastCheckedAt: now,
    lastDigest: evalSnap.digest,
  };

  await upsertWatch(sub);
  return { subscription: sub, summaryLine: evalSnap.summaryLine };
}

/**
 * Evaluates all stored watch subscriptions, updates stored digests, and returns
 * any triggered Reason-Based Thesis Stop-Loss alerts per subscription.
 */
export async function pollAllWatchSubscriptions(): Promise<
  Array<{ subscription: WatchSubscription; alerts: WatchAlertItem[] }>
> {
  const all = await listAllWatches();
  const triggered: Array<{
    subscription: WatchSubscription;
    alerts: WatchAlertItem[];
  }> = [];

  for (const sub of all) {
    try {
      const snap = await evaluateWatchTarget(sub.targetType, sub.target);
      const alerts = diffWatchDigests(sub.lastDigest, snap.digest, {
        thesisTitlesById: snap.thesisTitlesById,
        citationsById: snap.citationsById,
      });

      const updated: WatchSubscription = {
        ...sub,
        lastCheckedAt: new Date().toISOString(),
        lastDigest: snap.digest,
      };
      await upsertWatch(updated);

      if (alerts.length > 0) {
        triggered.push({ subscription: updated, alerts });
      }
    } catch (err) {
      console.error(
        `[crux-watch] Failed polling ${sub.targetType}:${sub.target}:`,
        err instanceof Error ? err.message : err
      );
    }
  }

  return triggered;
}

/**
 * Builds a real live Thesis Stop-Loss Alert preview using Centaur's Thesis Graveyard
 * (for /testalert in Telegram during judge testing and demo recordings).
 */
export async function buildLiveDemoStopLossAlert(): Promise<{
  symbol: string;
  side: string;
  thesisId: number;
  title: string;
  wrongIf: string | null;
  endedAt: string | null;
  endReason: string | null;
  cutBeforeDeathCount: number;
  heldPastInvalidationCount: number;
  citations: CentaurCitation[];
}> {
  const graveyard = await buildThesisGraveyard(6);
  const pick =
    graveyard.find((g) => g.status === "invalidated" && g.citations.length > 0) ??
    graveyard.find((g) => g.status === "invalidated") ??
    graveyard[0];

  if (!pick) {
    return {
      symbol: "BTC",
      side: "long",
      thesisId: 0,
      title: "No recently invalidated theses returned by Centaur right now",
      wrongIf: "Review active invalidation tripwires on Crux.",
      endedAt: new Date().toISOString(),
      endReason: "live_check",
      cutBeforeDeathCount: 0,
      heldPastInvalidationCount: 0,
      citations: [],
    };
  }

  return {
    symbol: pick.asset.symbol,
    side: pick.side,
    thesisId: pick.id,
    title: pick.title,
    wrongIf: pick.wrongIf,
    endedAt: pick.endedAt,
    endReason: pick.endReason,
    cutBeforeDeathCount: pick.cutBeforeDeathCount,
    heldPastInvalidationCount: pick.heldPastInvalidationCount,
    citations: pick.citations.slice(0, 2),
  };
}
