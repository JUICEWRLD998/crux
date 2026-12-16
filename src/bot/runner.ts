import dotenv from "dotenv";
dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ path: ".env", quiet: true });

import { pollAllWatchSubscriptions } from "../lib/crux/watch";
import { createCruxBot } from "./bot";
import { formatWatchAlertHtml } from "./formatters";

const token = process.env.TELEGRAM_BOT_TOKEN?.trim();

if (!token) {
  console.error(
    "[crux-bot] Missing TELEGRAM_BOT_TOKEN in .env or .env.local.\n" +
      "Create a bot via @BotFather on Telegram, add TELEGRAM_BOT_TOKEN=... to .env, then run: npm run bot:dev"
  );
  process.exit(1);
}

const bot = createCruxBot(token);

const pollIntervalMs = Number(process.env.WATCH_POLL_INTERVAL_MS ?? 300_000);

async function runWatchCycle() {
  try {
    const triggered = await pollAllWatchSubscriptions();
    for (const item of triggered) {
      await bot.api.sendMessage(
        item.subscription.chatId,
        formatWatchAlertHtml(item.subscription, item.alerts),
        {
          parse_mode: "HTML",
          link_preview_options: { is_disabled: true },
        }
      );
    }
    if (triggered.length > 0) {
      console.log(
        `[crux-bot] Dispatched ${triggered.length} Thesis Stop-Loss alert(s).`
      );
    }
  } catch (err) {
    console.error("[crux-bot] Watch poll cycle error:", err);
  }
}

let timer: NodeJS.Timeout | null = null;

async function start() {
  await bot.api.setMyCommands([
    { command: "start", description: "Launch Crux menu & quick-try buttons" },
    { command: "xray", description: "X-Ray a Hyperliquid 0x wallet or multi-asset book" },
    { command: "check", description: "Run 6-point Pre-Trade Gate on a ticker or take" },
    { command: "debate", description: "Bull vs. Bear Crux Debate (Reach vs. Evidence)" },
    { command: "ask", description: "Ask the grounded AI Red-Team Analyst" },
    { command: "watch", description: "Subscribe to live Thesis Stop-Loss alerts" },
    { command: "watchlist", description: "List active watches in this chat" },
    { command: "unwatch", description: "Remove watch subscriptions" },
    { command: "testalert", description: "Preview a live Thesis Stop-Loss alert" },
  ]);

  if (Number.isFinite(pollIntervalMs) && pollIntervalMs >= 30_000) {
    timer = setInterval(() => void runWatchCycle(), pollIntervalMs);
    console.log(
      `[crux-bot] Thesis Stop-Loss watch poller active (every ${Math.round(pollIntervalMs / 1000)}s).`
    );
  }

  console.log("[crux-bot] Starting Telegram long polling...");
  await bot.start({
    onStart: (botInfo) => {
      console.log(`[crux-bot] Online as @${botInfo.username} (id=${botInfo.id})`);
    },
  });
}

process.once("SIGINT", () => {
  if (timer) clearInterval(timer);
  bot.stop();
});
process.once("SIGTERM", () => {
  if (timer) clearInterval(timer);
  bot.stop();
});

start().catch((err) => {
  console.error("[crux-bot] Fatal startup error:", err);
  process.exit(1);
});
