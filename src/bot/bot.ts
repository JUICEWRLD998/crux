import { Bot, InlineKeyboard, InputFile, type Context } from "grammy";
import { getCentaurClient } from "../lib/centaur/client";
import { assetDirectory } from "../lib/centaur/directory";
import type { Direction } from "../lib/centaur/types";
import {
  buildDebatePromptAndFallback,
  buildGatePromptAndFallback,
  generateGroundedBrief,
  parsePlainEnglishTake,
} from "../lib/crux/ai";
import { buildCruxDebate } from "../lib/crux/debate";
import { evaluateTradeGate } from "../lib/crux/gate";
import {
  buildLiveDemoStopLossAlert,
  registerWatchSubscription,
} from "../lib/crux/watch";
import { runBookXray, type BookXrayPayload } from "../lib/crux/xray";
import {
  DEFAULT_PRESETS,
  isValidEthAddress,
} from "../lib/external/hyperliquid";
import {
  listAllWatches,
  removeWatchesForChat,
  saveXraySnapshot,
} from "../lib/store";
import {
  escapeHtml,
  formatDebateHtml,
  formatGateHtml,
  formatLiveDemoAlertHtml,
  formatWelcomeHtml,
  formatXrayCaptionHtml,
  getAppBaseUrl,
  markdownToTelegramHtml,
} from "./formatters";

const DEFAULT_WHALE_ADDRESS =
  DEFAULT_PRESETS.find((p) => p.kind === "hyperliquid" && p.address)?.address ??
  "0xf5d81a135f756ca16544e53c20fc20643ec3ad53";

function buildQuickMenuKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text("🔍 X-Ray Live Whale", "quick:whale")
    .text("🛡️ Gate BTC Long", "quick:gate_btc")
    .row()
    .text("⚖️ NVDA Debate", "quick:debate_nvda")
    .text("🚨 Live Stop-Loss Alert", "quick:testalert");
}

function parseManualPositions(
  raw: string
): Array<{ symbol: string; direction: Direction; weightUsd?: number }> {
  return raw
    .split(/[,;\n]+/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => {
      const parts = chunk.split(/\s+/);
      const symbol = (parts[0] ?? "").toUpperCase().replace(/[^A-Z0-9.-]/g, "");
      const dirWord = (parts[1] ?? "long").toLowerCase();
      const direction: Direction =
        dirWord === "short" || dirWord === "s" ? "short" : "long";
      return { symbol, direction, weightUsd: 10_000 };
    })
    .filter((p) => p.symbol.length > 0);
}

/**
 * Attempts to fetch the 1200x630 PNG X-Ray Card from the running web app
 * so Telegram chats receive native photo cards. Returns null if unreachable
 * (gracefully falls back to rich HTML message).
 */
async function tryFetchXrayPng(shareId: string): Promise<Uint8Array | null> {
  const base = getAppBaseUrl();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(`${base}/api/xray/${shareId}/og`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const ct = res.headers.get("content-type") ?? "";
    if (!ct.includes("image/png")) return null;
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

async function resolveTopThesisIdForAsset(symbolOrId: string): Promise<number> {
  const trimmed = symbolOrId.trim();
  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed);
  }
  const client = getCentaurClient();
  const norm = await assetDirectory.resolveSymbol(trimmed, undefined, client);
  if (!norm) {
    throw new Error(`Could not resolve Centaur asset "${trimmed}".`);
  }
  const assetTheses = await client.getAssetTheses(norm.id);
  const live = (assetTheses.theses ?? []).filter(
    (t) => t.status !== "invalidated" && t.status !== "expired"
  );
  live.sort((a, b) => (b.importance ?? 0) - (a.importance ?? 0));
  const top =
    live.find((t) => Boolean(t.debate && t.debate.counterpartIds.length > 0)) ??
    live[0];
  if (!top) {
    throw new Error(`No live Centaur theses found for ${norm.symbol}.`);
  }
  return top.id;
}

async function executeXrayCommand(ctx: Context, rawArg: string) {
  const arg = rawArg.trim() || DEFAULT_WHALE_ADDRESS;
  const statusMsg = await ctx.reply(
    `⏳ Running live Centaur Book X-Ray on <code>${escapeHtml(arg.slice(0, 48))}</code>...`,
    { parse_mode: "HTML" }
  );

  try {
    let xray: BookXrayPayload;
    if (isValidEthAddress(arg)) {
      xray = await runBookXray({
        kind: "hyperliquid",
        address: arg,
        maxPositions: 10,
      });
    } else {
      const positions = parseManualPositions(arg);
      if (positions.length === 0) {
        await ctx.reply(
          "Usage: <code>/xray 0xAddress</code> or <code>/xray BTC long, NVDA long, GOLD long</code>",
          { parse_mode: "HTML" }
        );
        return;
      }
      xray = await runBookXray({
        kind: "multi-asset",
        label: "Telegram Book X-Ray",
        positions,
      });
    }

    const saved = await saveXraySnapshot(xray);
    const caption = formatXrayCaptionHtml(xray, saved.id);
    const png = await tryFetchXrayPng(saved.id);

    const kb = new InlineKeyboard().url(
      "Open Interactive Report ↗",
      `${getAppBaseUrl()}/xray/${saved.id}`
    );

    if (png) {
      await ctx.replyWithPhoto(new InputFile(png, `crux-xray-${saved.id}.png`), {
        caption,
        parse_mode: "HTML",
        reply_markup: kb,
      });
    } else {
      await ctx.reply(caption, {
        parse_mode: "HTML",
        reply_markup: kb,
      });
    }
  } catch (err) {
    await ctx.reply(
      `❌ X-Ray failed: ${escapeHtml(err instanceof Error ? err.message : "Unknown error")}`,
      { parse_mode: "HTML" }
    );
  } finally {
    if (ctx.chat && statusMsg) {
      await ctx.api
        .deleteMessage(ctx.chat.id, statusMsg.message_id)
        .catch(() => undefined);
    }
  }
}

async function executeGateCommand(ctx: Context, rawArg: string) {
  const arg = rawArg.trim();
  if (!arg) {
    await ctx.reply(
      "Usage: <code>/check BTC long</code> or <code>/check Hyperscaler AI capex pushes GPU names higher</code>",
      { parse_mode: "HTML" }
    );
    return;
  }

  const statusMsg = await ctx.reply("⏳ Evaluating 6-check Centaur Pre-Trade Gate...");

  try {
    const tokens = arg.split(/\s+/);
    const looksLikeTickerAndDir =
      tokens.length <= 2 &&
      /^[A-Za-z0-9.-]{1,12}$/.test(tokens[0] ?? "") &&
      (!tokens[1] || /^(long|short|l|s)$/i.test(tokens[1]));

    let asset: string;
    let direction: Direction;
    let parsedTake: { asset: string; direction: string; coreClaim: string } | null =
      null;

    if (looksLikeTickerAndDir) {
      asset = tokens[0]!.toUpperCase();
      const d = (tokens[1] ?? "long").toLowerCase();
      direction = d === "short" || d === "s" ? "short" : "long";
    } else {
      const parsed = await parsePlainEnglishTake(arg);
      asset = parsed.asset;
      direction = parsed.direction;
      parsedTake = {
        asset: parsed.asset,
        direction: parsed.direction,
        coreClaim: parsed.coreClaim,
      };
    }

    const gate = await evaluateTradeGate({
      asset,
      direction,
      thesisTake: looksLikeTickerAndDir ? undefined : arg,
    });

    await ctx.reply(formatGateHtml(gate, parsedTake), {
      parse_mode: "HTML",
      link_preview_options: { is_disabled: true },
    });
  } catch (err) {
    await ctx.reply(
      `❌ Gate evaluation failed: ${escapeHtml(err instanceof Error ? err.message : "Unknown error")}`,
      { parse_mode: "HTML" }
    );
  } finally {
    if (ctx.chat && statusMsg) {
      await ctx.api
        .deleteMessage(ctx.chat.id, statusMsg.message_id)
        .catch(() => undefined);
    }
  }
}

async function executeDebateCommand(ctx: Context, rawArg: string) {
  const arg = rawArg.trim() || "NVDA";
  const statusMsg = await ctx.reply(
    `⏳ Loading Bull vs. Bear Crux Debate for <code>${escapeHtml(arg)}</code>...`,
    { parse_mode: "HTML" }
  );

  try {
    const thesisId = await resolveTopThesisIdForAsset(arg);
    const debate = await buildCruxDebate(thesisId);
    await ctx.reply(formatDebateHtml(debate), {
      parse_mode: "HTML",
      link_preview_options: { is_disabled: true },
    });
  } catch (err) {
    await ctx.reply(
      `❌ Could not load debate: ${escapeHtml(err instanceof Error ? err.message : "Unknown error")}`,
      { parse_mode: "HTML" }
    );
  } finally {
    if (ctx.chat && statusMsg) {
      await ctx.api
        .deleteMessage(ctx.chat.id, statusMsg.message_id)
        .catch(() => undefined);
    }
  }
}

async function executeAskCommand(ctx: Context, rawQuestion: string) {
  const question = rawQuestion.trim();
  if (!question) {
    await ctx.reply(
      "Usage: <code>/ask Why is BTC long flagged as a hype trap?</code> or <code>/ask Should I chase NVDA longs right now?</code>",
      { parse_mode: "HTML" }
    );
    return;
  }

  const statusMsg = await ctx.reply(
    "⏳ Grounding AI Red-Team Analyst against live Centaur v2 evidence..."
  );

  try {
    const parsed = await parsePlainEnglishTake(question);
    let briefResult;

    try {
      const thesisId = await resolveTopThesisIdForAsset(parsed.asset);
      const debate = await buildCruxDebate(thesisId);
      const { prompt, fallback } = buildDebatePromptAndFallback(debate, question);
      briefResult = await generateGroundedBrief({ prompt, fallback });
    } catch {
      const gate = await evaluateTradeGate({
        asset: parsed.asset,
        direction: parsed.direction,
        thesisTake: question,
      });
      const { prompt, fallback } = buildGatePromptAndFallback(gate, question);
      briefResult = await generateGroundedBrief({ prompt, fallback });
    }

    const header = `<b>CRUX AI Red-Team (${escapeHtml(parsed.asset)} ${parsed.direction.toUpperCase()})</b>\n<i>Model: ${escapeHtml(briefResult.model)}</i>\n\n`;
    const body = markdownToTelegramHtml(briefResult.markdown);
    const full = `${header}${body}`;

    await ctx.reply(full.length > 3950 ? `${full.slice(0, 3945)}...` : full, {
      parse_mode: "HTML",
      link_preview_options: { is_disabled: true },
    });
  } catch (err) {
    await ctx.reply(
      `❌ AI Red-Team error: ${escapeHtml(err instanceof Error ? err.message : "Unknown error")}`,
      { parse_mode: "HTML" }
    );
  } finally {
    if (ctx.chat && statusMsg) {
      await ctx.api
        .deleteMessage(ctx.chat.id, statusMsg.message_id)
        .catch(() => undefined);
    }
  }
}

async function executeTestAlertCommand(ctx: Context) {
  const statusMsg = await ctx.reply(
    "⏳ Fetching live invalidated thesis from Centaur Thesis Graveyard..."
  );
  try {
    const demo = await buildLiveDemoStopLossAlert();
    await ctx.reply(formatLiveDemoAlertHtml(demo), {
      parse_mode: "HTML",
      link_preview_options: { is_disabled: true },
    });
  } catch (err) {
    await ctx.reply(
      `❌ Failed to build live alert preview: ${escapeHtml(err instanceof Error ? err.message : "Unknown error")}`,
      { parse_mode: "HTML" }
    );
  } finally {
    if (ctx.chat && statusMsg) {
      await ctx.api
        .deleteMessage(ctx.chat.id, statusMsg.message_id)
        .catch(() => undefined);
    }
  }
}

export function createCruxBot(token: string): Bot {
  const bot = new Bot(token);

  bot.command(["start", "help"], async (ctx) => {
    await ctx.reply(formatWelcomeHtml(), {
      parse_mode: "HTML",
      reply_markup: buildQuickMenuKeyboard(),
      link_preview_options: { is_disabled: true },
    });
  });

  bot.command("xray", async (ctx) => {
    await executeXrayCommand(ctx, ctx.match ?? "");
  });

  bot.command(["check", "gate"], async (ctx) => {
    await executeGateCommand(ctx, ctx.match ?? "");
  });

  bot.command("debate", async (ctx) => {
    await executeDebateCommand(ctx, ctx.match ?? "");
  });

  bot.command("ask", async (ctx) => {
    await executeAskCommand(ctx, ctx.match ?? "");
  });

  bot.command("watch", async (ctx) => {
    const target = (ctx.match ?? "").trim();
    if (!target || !ctx.chat) {
      await ctx.reply(
        "Usage: <code>/watch 0xHyperliquidAddress</code> or <code>/watch BTC</code>",
        { parse_mode: "HTML" }
      );
      return;
    }

    const statusMsg = await ctx.reply(
      `⏳ Setting up Thesis Stop-Loss Watch for <code>${escapeHtml(target)}</code>...`,
      { parse_mode: "HTML" }
    );

    try {
      const { subscription, summaryLine } = await registerWatchSubscription({
        chatId: String(ctx.chat.id),
        rawTarget: target,
      });

      await ctx.reply(
        [
          `✅ <b>Thesis Stop-Loss Watch Active</b>`,
          `Target: <b>${escapeHtml(subscription.label)}</b>`,
          `Baseline: ${escapeHtml(summaryLine)}`,
          ``,
          `You will be alerted automatically when a backing thesis invalidates, turns stale, or triggers Centaur Crowd Fade.`,
          `Manage with <code>/watchlist</code> or <code>/unwatch ${escapeHtml(subscription.target)}</code>.`,
        ].join("\n"),
        { parse_mode: "HTML" }
      );
    } catch (err) {
      await ctx.reply(
        `❌ Could not register watch: ${escapeHtml(err instanceof Error ? err.message : "Unknown error")}`,
        { parse_mode: "HTML" }
      );
    } finally {
      if (ctx.chat && statusMsg) {
        await ctx.api
          .deleteMessage(ctx.chat.id, statusMsg.message_id)
          .catch(() => undefined);
      }
    }
  });

  bot.command("watchlist", async (ctx) => {
    if (!ctx.chat) return;
    const mine = (await listAllWatches()).filter(
      (w) => w.chatId === String(ctx.chat!.id)
    );
    if (mine.length === 0) {
      await ctx.reply(
        "No active Thesis Stop-Loss watches in this chat. Add one with <code>/watch BTC</code> or <code>/watch 0x...</code>.",
        { parse_mode: "HTML" }
      );
      return;
    }

    const lines = [
      `<b>Active CRUX Watches (${mine.length})</b>`,
      ``,
      ...mine.map(
        (w, i) =>
          `${i + 1}. <b>${escapeHtml(w.label)}</b> (<code>${escapeHtml(w.target)}</code>)\n    Last checked: ${escapeHtml(w.lastCheckedAt?.slice(0, 16).replace("T", " ") ?? "Pending")}`
      ),
      ``,
      `Remove with <code>/unwatch &lt;target&gt;</code> or <code>/unwatch all</code>.`,
    ];
    await ctx.reply(lines.join("\n"), { parse_mode: "HTML" });
  });

  bot.command("unwatch", async (ctx) => {
    if (!ctx.chat) return;
    const filter = (ctx.match ?? "").trim();
    const removed = await removeWatchesForChat(
      String(ctx.chat.id),
      !filter || filter.toLowerCase() === "all" ? undefined : filter
    );
    await ctx.reply(
      removed > 0
        ? `🛑 Removed <b>${removed}</b> watch subscription(s).`
        : "No matching watch subscriptions found in this chat.",
      { parse_mode: "HTML" }
    );
  });

  bot.command("testalert", async (ctx) => {
    await executeTestAlertCommand(ctx);
  });

  // Inline Quick-Try Callback Buttons
  bot.callbackQuery("quick:whale", async (ctx) => {
    await ctx.answerCallbackQuery("Running live Hyperliquid whale X-Ray...");
    await executeXrayCommand(ctx, DEFAULT_WHALE_ADDRESS);
  });

  bot.callbackQuery("quick:gate_btc", async (ctx) => {
    await ctx.answerCallbackQuery("Evaluating BTC Long Pre-Trade Gate...");
    await executeGateCommand(ctx, "BTC long");
  });

  bot.callbackQuery("quick:debate_nvda", async (ctx) => {
    await ctx.answerCallbackQuery("Loading NVDA Crux Debate...");
    await executeDebateCommand(ctx, "NVDA");
  });

  bot.callbackQuery("quick:testalert", async (ctx) => {
    await ctx.answerCallbackQuery("Fetching live Thesis Stop-Loss Alert...");
    await executeTestAlertCommand(ctx);
  });

  bot.catch((err) => {
    console.error("[crux-bot] Unhandled update error:", err.error);
  });

  return bot;
}
