import { NextResponse } from "next/server";
import type { BookXrayPayload } from "@/lib/crux/xray";
import { getXraySnapshot } from "@/lib/store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const record = await getXraySnapshot<BookXrayPayload>(id);
    if (!record) {
      return NextResponse.json(
        { error: "X-Ray snapshot not found" },
        { status: 404 }
      );
    }
    return NextResponse.json(record);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch snapshot" },
      { status: 500 }
    );
  }
}
