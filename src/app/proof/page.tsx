import { ProofClient } from "@/components/ProofClient";
import { buildCallerBoard, type CallReceipt } from "@/lib/crux/receipt";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Proof of Position · CRUX",
  description: "Did the caller on X actually take the trade? Checked against live Centaur positions.",
};

export default async function ProofPage({
  searchParams,
}: {
  searchParams: Promise<{ asset?: string; handle?: string }>;
}) {
  const params = await searchParams;
  const asset = (params.asset?.trim().replace(/^\$/, "") || "NVDA").toUpperCase();
  let base: CallReceipt | null = null;
  let callers: CallReceipt[] = [];
  let error: string | null = null;
  try {
    const board = await buildCallerBoard(asset, params.handle);
    base = board.base;
    callers = board.callers;
  } catch (err) {
    error = err instanceof Error ? err.message : "Could not check this ticker";
  }
  return (
    <ProofClient
      initialBase={base}
      initialCallers={callers}
      initialHandle={params.handle ?? null}
      initialAsset={asset}
      initialError={error}
    />
  );
}
