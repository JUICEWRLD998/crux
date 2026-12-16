import { NextResponse } from "next/server";
import { webhookCallback } from "grammy";
import { createCruxBot } from "@/bot/bot";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

let cachedToken: string | null = null;
let cachedHandler: ((req: Request) => Promise<Response>) | null = null;

function getWebhookHandler(): ((req: Request) => Promise<Response>) | null {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) return null;
  if (cachedHandler && cachedToken === token) {
    return cachedHandler;
  }
  const bot = createCruxBot(token);
  cachedToken = token;
  cachedHandler = webhookCallback(bot, "std/http");
  return cachedHandler;
}

export async function GET() {
  const configured = Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim());
  return NextResponse.json({
    ok: true,
    configured,
    webhook: "crux-telegram-bot",
  });
}

export async function POST(req: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  if (secret) {
    const headerSecret = req.headers.get("x-telegram-bot-api-secret-token");
    if (headerSecret !== secret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const handler = getWebhookHandler();
  if (!handler) {
    return NextResponse.json(
      { error: "TELEGRAM_BOT_TOKEN is not configured" },
      { status: 503 }
    );
  }

  try {
    return await handler(req);
  } catch (err) {
    console.error("[crux-webhook] Telegram webhook error:", err);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
