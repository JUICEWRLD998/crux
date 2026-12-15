import { NextResponse } from "next/server";
import { buildThesisGraveyard } from "@/lib/crux/debate";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const rawLimit = Number(searchParams.get("limit") || "10");
    const limit = Number.isFinite(rawLimit)
      ? Math.max(3, Math.min(rawLimit, 20))
      : 10;

    const items = await buildThesisGraveyard(limit);
    return NextResponse.json(
      { generatedAt: new Date().toISOString(), items },
      {
        headers: {
          "cache-control": "public, s-maxage=120, stale-while-revalidate=300",
        },
      }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load Thesis Graveyard" },
      { status: 500 }
    );
  }
}
