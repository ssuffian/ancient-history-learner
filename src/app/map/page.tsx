import type { Metadata } from "next";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { buildMap } from "@/lib/projections/build";
import { PageHeader } from "@/components/PageHeader";
import { MapView } from "@/components/MapView";

export const metadata: Metadata = {
  title: "Map",
  description:
    "Places plotted by coordinates on a schematic survey, with debated modern identifications flagged and each marker linking to its profile.",
};

export default async function MapPage() {
  const kb = await loadKnowledgeBase(process.cwd());
  const projection = buildMap(kb, buildGraph(kb));

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-10">
      <PageHeader
        eyebrow="The ground itself"
        title="Map"
        tagline="Where these lives were lived, plotted by coordinate onto a schematic survey tablet — many of these sites are only tentatively located, so debated identifications are marked."
      />
      <MapView projection={projection} />
    </main>
  );
}
