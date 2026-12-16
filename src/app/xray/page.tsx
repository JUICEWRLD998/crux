import { BookXrayClient } from "@/components/BookXrayClient";
import { runBookXray } from "@/lib/crux/xray";
import {
  DEFAULT_PRESETS,
  isValidEthAddress,
} from "@/lib/external/hyperliquid";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Live Book X-Ray — Crux",
  description:
    "Paste any Hyperliquid wallet or multi-asset book to expose Effective Independent Bets, hidden trader overlap, Crowd Fade traps, and active wrong-if tripwires.",
};

export default async function XrayPage({
  searchParams,
}: {
  searchParams: Promise<{ address?: string }>;
}) {
  const params = await searchParams;
  const presets = DEFAULT_PRESETS;

  const requestedAddr = params.address?.trim();
  const defaultWhale =
    presets.find((p) => p.kind === "hyperliquid" && p.address)?.address ??
    "0xf5d81a135f756ca16544e53c20fc20643ec3ad53";

  const targetAddress =
    requestedAddr && isValidEthAddress(requestedAddr)
      ? requestedAddr
      : defaultWhale;

  let initialXray = null;
  let initialError: string | null = null;

  try {
    initialXray = await runBookXray({
      kind: "hyperliquid",
      address: targetAddress,
      maxPositions: 10,
    });
  } catch (err) {
    initialError =
      err instanceof Error ? err.message : "Failed to run live Book X-Ray";
  }

  return (
    <BookXrayClient
      initialXray={initialXray}
      initialError={initialError}
      presets={presets}
    />
  );
}
