import { NextResponse } from "next/server";
import { z } from "zod";
import { runBookXray } from "@/lib/crux/xray";
import {
  getPortfolioPresets,
  isValidEthAddress,
} from "@/lib/external/hyperliquid";
import { saveXraySnapshot } from "@/lib/store";

const XrayRequestSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("hyperliquid"),
    address: z.string().refine(isValidEthAddress, "Invalid 0x Hyperliquid address"),
    maxPositions: z.number().int().min(1).max(20).optional(),
    save: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal("multi-asset"),
    label: z.string().max(80).optional(),
    positions: z
      .array(
        z.object({
          symbol: z.string().min(1).max(20),
          direction: z.enum(["long", "short"]),
          weightUsd: z.number().positive().optional(),
        })
      )
      .min(1)
      .max(20),
    save: z.boolean().optional(),
  }),
]);

export async function GET() {
  try {
    const presets = await getPortfolioPresets();
    return NextResponse.json({ presets });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load presets" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const parsed = XrayRequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid X-Ray request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const body = parsed.data;
    const xray =
      body.kind === "hyperliquid"
        ? await runBookXray({
            kind: "hyperliquid",
            address: body.address,
            maxPositions: body.maxPositions,
          })
        : await runBookXray({
            kind: "multi-asset",
            label: body.label,
            positions: body.positions,
          });

    let shareId: string | null = null;
    if (body.save) {
      const saved = await saveXraySnapshot(xray);
      shareId = saved.id;
    }

    return NextResponse.json({ xray, shareId });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to run Book X-Ray" },
      { status: 500 }
    );
  }
}
