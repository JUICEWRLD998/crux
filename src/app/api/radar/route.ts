import { NextResponse } from "next/server";
import { buildConvictionRadar } from "@/lib/crux/conviction";
import type { AssetClass } from "@/lib/centaur/types";

const VALID_CLASSES = new Set<AssetClass>([
  "crypto",
  "stocks",
  "indices",
  "commodities",
  "fx",
]);

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const rawClass = searchParams.get("assetClass")?.toLowerCase() as
      | AssetClass
      | undefined;
    const assetClass =
      rawClass && VALID_CLASSES.has(rawClass) ? rawClass : undefined;
    const rawLimit = Number(searchParams.get("limit") || "18");
    const limit = Number.isFinite(rawLimit)
      ? Math.max(5, Math.min(rawLimit, 30))
      : 18;

    const payload = await buildConvictionRadar({ assetClass, limit });
    return NextResponse.json(payload, {
      headers: { "cache-control": "public, s-maxage=60, stale-while-revalidate=180" },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load Conviction Radar" },
      { status: 500 }
    );
  }
}
