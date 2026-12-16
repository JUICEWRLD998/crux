import { NextResponse } from "next/server";
import { createCruxBot } from "@/bot/bot";
import { formatWatchAlertHtml } from "@/bot/formatters";
import { pollAllWatchSubscriptions } from "@/lib/crux/watch";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAuthorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return true;
  const auth = req.headers.get("authorization");
  return auth === `Bearer ${secret}`;
}

async function handleWatchRun(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const triggered = await pollAllWatchSubscriptions();
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  let deliveredCount = 0;

  if (token && triggered.length > 0) {
    const bot = createCruxBot(token);
    for (const item of triggered) {
      try {
        await bot.api.sendMessage(
          item.subscription.chatId,
          formatWatchAlertHtml(item.subscription, item.alerts),
          {
            parse_mode: "HTML",
            link_preview_options: { is_disabled: true },
          }
        );
        deliveredCount++;
      } catch (err) {
        console.error(
          `[crux-cron] Failed sending Telegram alert to chat ${item.subscription.chatId}:`,
          err
        );
      }
    }
  }

  return NextResponse.json({
    ok: true,
    checkedAt: new Date().toISOString(),
    triggeredCount: triggered.length,
    deliveredCount,
    telegramConfigured: Boolean(token),
  });
}

export async function GET(req: Request) {
  return handleWatchRun(req);
}

export async function POST(req: Request) {
  return handleWatchRun(req);
}
