import { NextResponse } from "next/server";
import { z } from "zod";
import { parsePlainEnglishTake } from "@/lib/crux/ai";
import { evaluateTradeGate } from "@/lib/crux/gate";

const GateRequestSchema = z
  .object({
    asset: z.string().min(1).max(30).optional(),
    direction: z.enum(["long", "short"]).optional(),
    take: z.string().min(3).max(500).optional(),
    walletAddress: z.string().optional(),
    existingPositions: z
      .array(
        z.object({
          symbol: z.string().min(1).max(20),
          direction: z.enum(["long", "short"]),
        })
      )
      .optional(),
  })
  .refine(
    (d) => Boolean((d.asset && d.direction) || d.take),
    "Provide either { asset, direction } or a plain-English { take }"
  );

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const parsed = GateRequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid Pre-Trade Gate request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const body = parsed.data;
    let asset = body.asset;
    let direction = body.direction;
    let parsedIntent = null;

    if ((!asset || !direction) && body.take) {
      parsedIntent = await parsePlainEnglishTake(body.take);
      asset = parsedIntent.asset;
      direction = parsedIntent.direction;
    }

    const gate = await evaluateTradeGate({
      asset: asset!,
      direction: direction!,
      walletAddress: body.walletAddress,
      existingPositions: body.existingPositions,
      thesisTake: body.take,
    });

    return NextResponse.json({ gate, parsedIntent });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to evaluate trade gate" },
      { status: 500 }
    );
  }
}
