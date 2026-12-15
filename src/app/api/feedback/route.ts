import { NextResponse } from "next/server";
import { z } from "zod";
import { getCentaurClient } from "@/lib/centaur/client";

const FeedbackSchema = z
  .object({
    thesisId: z.number().int().positive().optional(),
    assetId: z.number().int().positive().optional(),
    rating: z.enum(["up", "down"]),
    category: z
      .enum([
        "wrong_side",
        "wrong_merge",
        "off_topic",
        "stale",
        "missing_thesis",
        "other",
      ])
      .optional(),
    comment: z.string().max(1000).optional(),
  })
  .refine(
    (d) => (d.thesisId != null) !== (d.assetId != null),
    "Supply exactly one of thesisId or assetId"
  );

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const parsed = FeedbackSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid feedback payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const res = await getCentaurClient().giveThesisFeedback(parsed.data);
    return NextResponse.json(res, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to record feedback" },
      { status: 500 }
    );
  }
}
