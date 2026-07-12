import type { Metadata } from "next";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { buildMap, computeEraMembership } from "@/lib/projections/build";
import { PageHeader } from "@/components/PageHeader";
import { MapView, type MapEra } from "@/components/MapView";

export const metadata: Metadata = {
  title: "Map",
  description:
    "Places plotted by real coordinates on an equirectangular map of the Levant — the Great Sea, the Jordan rift, and debated identifications flagged, each marker linking to its profile.",
};

export default async function MapPage() {
  const kb = await loadKnowledgeBase(process.cwd());
  const graph = buildGraph(kb);
  const projection = buildMap(kb, graph);

  // Era filter data: eras in spine order, and the set of place ids each era
  // reaches through its member events (computed membership — see build.ts).
  const membership = computeEraMembership(kb, graph);
  const eras: MapEra[] = [...kb.eras.values()]
    .map((le) => le.era)
    .sort((a, b) => a.order - b.order)
    .map((e) => ({ id: e.id, title: e.title }));
  const placesByEra: Record<string, string[]> = {};
  for (const [id, sets] of membership) {
    placesByEra[id] = [...sets.places];
  }

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-10">
      <PageHeader
        eyebrow="The ground itself"
        title="Map"
        tagline="Where these lives were lived, plotted by real coordinate onto a map of the Levant — many of these sites are only tentatively located, so debated identifications are marked, and places beyond the frame are docked at the edge with their bearing."
      />
      <MapView projection={projection} eras={eras} placesByEra={placesByEra} />
    </main>
  );
}
