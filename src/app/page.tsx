import { buildConvictionRadar } from "@/lib/crux/conviction";
import { buildThesisGraveyard } from "@/lib/crux/debate";
import { ConvictionRadarClient } from "@/components/ConvictionRadarClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [radar, graveyard] = await Promise.all([
    buildConvictionRadar({ limit: 18 }),
    buildThesisGraveyard(6),
  ]);

  return (
    <ConvictionRadarClient initialRadar={radar} initialGraveyard={graveyard} />
  );
}
