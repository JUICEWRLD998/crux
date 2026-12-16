import { buildConvictionRadar } from "@/lib/crux/conviction";
import { buildThesisGraveyard } from "@/lib/crux/debate";
import { ConvictionRadarClient } from "@/components/ConvictionRadarClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Conviction Radar — Crux",
  description:
    "Live Reach vs. Verified 30D Skill divergence across Crypto, Equities, Commodities, Indices, and FX powered by Centaur API v2.",
};

export default async function RadarPage() {
  const [radar, graveyard] = await Promise.all([
    buildConvictionRadar({ limit: 18 }),
    buildThesisGraveyard(6),
  ]);

  return (
    <ConvictionRadarClient initialRadar={radar} initialGraveyard={graveyard} />
  );
}
