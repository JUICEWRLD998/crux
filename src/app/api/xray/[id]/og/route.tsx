import { ImageResponse } from "next/og";
import { renderXrayOgCard } from "@/lib/cards/xray-card";
import type { BookXrayPayload } from "@/lib/crux/xray";
import { getXraySnapshot } from "@/lib/store";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const record = await getXraySnapshot<BookXrayPayload>(id);

  if (!record) {
    return new Response("X-Ray snapshot not found", { status: 404 });
  }

  const image = new ImageResponse(
    renderXrayOgCard(record.payload, record.id),
    {
      width: 1200,
      height: 630,
    }
  );

  image.headers.set("Cache-Control", "public, max-age=3600, s-maxage=3600");
  return image;
}
