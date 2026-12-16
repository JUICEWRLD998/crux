import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookXrayClient } from "@/components/BookXrayClient";
import type { BookXrayPayload } from "@/lib/crux/xray";
import { DEFAULT_PRESETS } from "@/lib/external/hyperliquid";
import { getXraySnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const record = await getXraySnapshot<BookXrayPayload>(id);

  if (!record) {
    return { title: "X-Ray Snapshot Not Found — Crux" };
  }

  const xray = record.payload;
  const title = `Grade ${xray.resilienceGrade} (${xray.resilienceScore}/100) · ${xray.effectiveIndependentBets} Independent Bets — Crux Book X-Ray`;
  const description = `${xray.analyzedPositionsCount} positions compressed into ${xray.effectiveIndependentBets} effective independent bets (${xray.crowdFadeTrapCount} crowd fade traps, ${xray.smartMoneyAlignedCount} smart money aligned). Powered by Centaur API v2.`;
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") ||
    "http://localhost:3000";
  const ogImageUrl = `${baseUrl}/api/xray/${record.id}/og`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function SavedXrayPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const record = await getXraySnapshot<BookXrayPayload>(id);

  if (!record) {
    notFound();
  }

  return (
    <BookXrayClient
      initialXray={record.payload}
      initialError={null}
      presets={DEFAULT_PRESETS}
      savedSnapshot={{ id: record.id, createdAt: record.createdAt }}
    />
  );
}
