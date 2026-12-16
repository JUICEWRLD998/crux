import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "crux",
    version: "0.1.0",
    configured: {
      centaurApiKey: Boolean(process.env.CENTAUR_API_KEY),
      aiProvider: Boolean(process.env.OPENROUTER_API_KEY),
      aiModel: process.env.OPENROUTER_MODEL || "google/gemini-3.8-flash",
      telegramBot: Boolean(process.env.TELEGRAM_BOT_TOKEN),
      kvStore: Boolean(
        process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN
      ),
    },
    timestamp: new Date().toISOString(),
  });
}
