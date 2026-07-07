import type { Metadata } from "next";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { buildMap } from "@/lib/projections/build";
import { MapView } from "@/components/MapView";

export const metadata: Metadata = {
  title: "Map",
  description:
    "Places plotted by coordinates, with debated modern identifications flagged and each marker linking to its profile.",
};

export default async function MapPage() {
  const kb = await loadKnowledgeBase(process.cwd());
  const projection = buildMap(kb, buildGraph(kb));

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 space-y-6">
      <header className="space-y-2">
        <h1 className="font-serif text-4xl">Map</h1>
        <p className="max-w-3xl text-zinc-600 dark:text-zinc-400">
          Places with known coordinates, projected onto a simple grid — not a cartographically
          precise map. Places whose modern identification is debated are marked with a dashed
          ring and a &ldquo;?&rdquo;. Click any marker or name to open its profile.
        </p>
      </header>
      <MapView projection={projection} />
    </main>
  );
}
