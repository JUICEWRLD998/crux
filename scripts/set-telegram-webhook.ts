import dns from "node:dns";
dns.setDefaultResultOrder("ipv4first");

import dotenv from "dotenv";
dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ path: ".env", quiet: true });

import { BOT_COMMANDS, createCruxBot } from "../src/bot/bot";

async function main() {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    console.error("Missing TELEGRAM_BOT_TOKEN in .env or .env.local.");
    process.exit(1);
  }

  const bot = createCruxBot(token);
  const me = await bot.api.getMe();
  const arg = process.argv[2]?.trim();

  if (arg === "--delete" || arg === "--polling") {
    await bot.api.deleteWebhook({ drop_pending_updates: false });
    await bot.api.setMyCommands(BOT_COMMANDS);
    console.log(
      `Webhook removed for @${me.username}. Ready for local polling via: npm run bot:dev`
    );
    return;
  }

  const baseUrl = (arg || process.env.NEXT_PUBLIC_APP_URL || "").replace(
    /\/+$/,
    ""
  );
  if (!/^https:\/\//i.test(baseUrl)) {
    console.error(
      "Provide a public HTTPS deployment URL via NEXT_PUBLIC_APP_URL or CLI argument:\n" +
        "  npm run bot:webhook -- https://your-crux-app.vercel.app\n" +
        "Or remove the webhook to return to local polling:\n" +
        "  npm run bot:webhook -- --delete"
    );
    process.exit(1);
  }

  const webhookUrl = `${baseUrl}/api/telegram/webhook`;
  const secretToken = process.env.TELEGRAM_WEBHOOK_SECRET?.trim() || undefined;

  await bot.api.setWebhook(webhookUrl, {
    secret_token: secretToken,
    drop_pending_updates: false,
  });
  await bot.api.setMyCommands(BOT_COMMANDS);

  const info = await bot.api.getWebhookInfo();
  console.log(`=== Telegram Webhook Configured for @${me.username} ===`);
  console.log(`Webhook URL: ${info.url}`);
  console.log(`Secret header enforced: ${Boolean(secretToken)}`);
  console.log(`Slash commands synced: ${BOT_COMMANDS.length}`);
  console.log(`Pending updates: ${info.pending_update_count}`);
}

main().catch((err) => {
  console.error("Failed to configure Telegram webhook:", err);
  process.exit(1);
});
