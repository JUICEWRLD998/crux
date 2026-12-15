import { notFound } from "next/navigation";
import { buildCruxDebate } from "@/lib/crux/debate";
import { DebateCourtroomClient } from "@/components/DebateCourtroomClient";

export const dynamic = "force-dynamic";

export default async function DebateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const thesisId = Number(id);
  if (!Number.isInteger(thesisId) || thesisId <= 0) {
    notFound();
  }

  try {
    const debate = await buildCruxDebate(thesisId);
    return <DebateCourtroomClient debate={debate} />;
  } catch {
    notFound();
  }
}
