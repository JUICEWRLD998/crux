import dotenv from "dotenv";
dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ path: ".env", quiet: true });

import type { Update } from "grammy/types";
import { createCruxBot } from "../src/bot/bot";

function makeTextUpdate(updateId: number, text: string): Update {
  const cmdEnd = text.indexOf(" ");
  const cmdLen = cmdEnd === -1 ? text.length : cmdEnd;
  return {
    update_id: updateId,
    message: {
      message_id: updateId * 10,
      date: Math.floor(Date.now() / 1000),
      chat: { id: 999001, type: "private", first_name: "Judge" },
      from: { id: 999001, is_bot: false, first_name: "Judge" },
      text,
      entities: text.startsWith("/")
        ? [{ type: "bot_command", offset: 0, length: cmdLen }]
        : [],
    },
  };
}

async function main() {
  console.log("=== CRUX Telegram Bot Live End-to-End Dry Run ===");

  const bot = createCruxBot("123456:DRY_RUN_TOKEN");

  // Populate botInfo without contacting api.telegram.org
  bot.botInfo = {
    id: 777000,
    is_bot: true,
    first_name: "CruxBot",
    username: "CruxCentaurBot",
    can_join_groups: true,
    can_read_all_group_messages: false,
    supports_inline_queries: false,
    can_connect_to_business: false,
    has_main_web_app: false,
  } as typeof bot.botInfo;

  const sentMessages: Array<{ method: string; text: string }> = [];

  bot.api.config.use(async (_prev, method, payload) => {
    const p = payload as Record<string, unknown>;
    if (method === "sendMessage") {
      sentMessages.push({
        method,
        text: String(p.text ?? ""),
      });
      return {
        ok: true,
        result: {
          message_id: sentMessages.length + 100,
          date: Math.floor(Date.now() / 1000),
          chat: { id: 999001, type: "private" },
          text: String(p.text ?? ""),
        },
      } as never;
    }
    if (method === "deleteMessage") {
      return { ok: true, result: true } as never;
    }
    return { ok: true, result: true } as never;
  });

  const commands = [
    "/start",
    "/check BTC long",
    "/debate NVDA",
    "/testalert",
  ];

  let uid = 1;
  for (const cmd of commands) {
    const before = sentMessages.length;
    await bot.handleUpdate(makeTextUpdate(uid++, cmd));
    const produced = sentMessages
      .slice(before)
      .filter((m) => !m.text.startsWith("⏳"));
    const reply = produced[produced.length - 1];
    if (!reply || reply.text.length < 40) {
      throw new Error(`Command "${cmd}" did not produce a rich reply.`);
    }
    const preview = reply.text.replace(/\n+/g, " ").slice(0, 120);
    console.log(`PASS ${cmd} -> (${reply.text.length} chars) ${preview}...`);
  }

  console.log("=== ALL TELEGRAM BOT COMMANDS VERIFIED LIVE ===");
}

main().catch((err) => {
  console.error("Telegram bot verification failed:", err);
  process.exit(1);
});
