import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "crux",
    phase: 0,
    configured: {
      centaurApiKey: Boolean(process.env.CENTAUR_API_KEY),
      aiProvider: Boolean(
        process.env.GEMINI_API_KEY ||
          process.env.OPENAI_API_KEY ||
          process.env.ANTHROPIC_API_KEY
      ),
      telegramBot: Boolean(process.env.TELEGRAM_BOT_TOKEN),
      kvStore: Boolean(
        process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN
      ),
    },
    timestamp: new Date().toISOString(),
  });
}
