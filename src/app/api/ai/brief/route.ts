import { NextResponse } from "next/server";
import { z } from "zod";
import {
  buildDebatePromptAndFallback,
  buildGatePromptAndFallback,
  buildXrayPromptAndFallback,
  parsePlainEnglishTake,
  streamOpenRouterOrFallback,
} from "@/lib/crux/ai";
import { buildCruxDebate } from "@/lib/crux/debate";
import { evaluateTradeGate } from "@/lib/crux/gate";
import { runBookXray } from "@/lib/crux/xray";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const BriefRequestSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("debate"),
    thesisId: z.number().int().positive(),
    question: z.string().max(400).optional(),
  }),
  z.object({
    mode: z.literal("xray"),
    address: z.string().optional(),
    label: z.string().optional(),
    positions: z
      .array(
        z.object({
          symbol: z.string().min(1).max(20),
          direction: z.enum(["long", "short"]),
          weightUsd: z.number().positive().optional(),
        })
      )
      .optional(),
    question: z.string().max(400).optional(),
  }),
  z.object({
    mode: z.literal("gate"),
    asset: z.string().min(1).max(30),
    direction: z.enum(["long", "short"]),
    walletAddress: z.string().optional(),
    thesisTake: z.string().max(400).optional(),
    question: z.string().max(400).optional(),
  }),
  z.object({
    mode: z.literal("take"),
    take: z.string().min(3).max(500),
    walletAddress: z.string().optional(),
  }),
]);

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const parsed = BriefRequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid AI brief request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const body = parsed.data;
    let prompt = "";
    let fallback = "";

    if (body.mode === "debate") {
      const debate = await buildCruxDebate(body.thesisId);
      const built = buildDebatePromptAndFallback(debate, body.question);
      prompt = built.prompt;
      fallback = built.fallback;
    } else if (body.mode === "xray") {
      const xray = body.address
        ? await runBookXray({ kind: "hyperliquid", address: body.address })
        : await runBookXray({
            kind: "multi-asset",
            label: body.label,
            positions: body.positions ?? [],
          });
      const built = buildXrayPromptAndFallback(xray, body.question);
      prompt = built.prompt;
      fallback = built.fallback;
    } else if (body.mode === "gate") {
      const gate = await evaluateTradeGate({
        asset: body.asset,
        direction: body.direction,
        walletAddress: body.walletAddress,
        thesisTake: body.thesisTake,
      });
      const built = buildGatePromptAndFallback(gate, body.question);
      prompt = built.prompt;
      fallback = built.fallback;
    } else {
      const intent = await parsePlainEnglishTake(body.take);
      const gate = await evaluateTradeGate({
        asset: intent.asset,
        direction: intent.direction,
        walletAddress: body.walletAddress,
        thesisTake: intent.coreClaim,
      });
      const built = buildGatePromptAndFallback(gate);
      prompt = built.prompt;
      fallback = built.fallback;
    }

    const { stream, provider, model } = await streamOpenRouterOrFallback({
      userPrompt: prompt,
      fallbackMarkdown: fallback,
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "no-store",
        "x-crux-ai-provider": provider,
        "x-crux-ai-model": model,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to generate AI brief",
      },
      { status: 500 }
    );
  }
}
