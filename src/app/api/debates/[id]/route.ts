import { NextResponse } from "next/server";
import { buildCruxDebate } from "@/lib/crux/debate";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const thesisId = Number(id);
    if (!Number.isInteger(thesisId) || thesisId <= 0) {
      return NextResponse.json({ error: "Invalid thesis ID" }, { status: 400 });
    }

    const debate = await buildCruxDebate(thesisId);
    return NextResponse.json(debate, {
      headers: { "cache-control": "public, s-maxage=60, stale-while-revalidate=180" },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load Crux Debate" },
      { status: 500 }
    );
  }
}
