import { NextResponse } from "next/server";
import { buildCallReceipt, buildCallerBoard } from "@/lib/crux/receipt";

// Public read-only endpoint: the CRUX for X extension calls it from x.com.
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, OPTIONS",
  "access-control-allow-headers": "content-type",
};

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const asset = searchParams.get("asset");
  const handle = searchParams.get("handle");
  if (!asset) {
    return NextResponse.json({ error: "Missing ?asset=" }, { status: 400, headers: CORS });
  }
  try {
    const body =
      searchParams.get("board") === "1"
        ? await buildCallerBoard(asset, handle)
        : await buildCallReceipt({ asset, handle });
    return NextResponse.json(body, {
      headers: { ...CORS, "cache-control": "public, s-maxage=120, stale-while-revalidate=300" },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Proof check failed" },
      { status: 404, headers: CORS }
    );
  }
}
