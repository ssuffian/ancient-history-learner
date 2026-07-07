import type { Metadata } from "next";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { buildWeb } from "@/lib/projections/build";
import { WebGraph } from "@/components/WebGraph";

export const metadata: Metadata = {
  title: "Network",
  description:
    "An ego-graph explorer: pick a focus entity, see its immediate typed connections, click a neighbor to re-center, and filter by relationship type.",
};

export default async function WebPage() {
  const kb = await loadKnowledgeBase(process.cwd());
  const projection = buildWeb(kb, buildGraph(kb));

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 space-y-6">
      <header className="space-y-2">
        <h1 className="font-serif text-4xl">Network</h1>
        <p className="max-w-3xl text-zinc-600 dark:text-zinc-400">
          Pick a focus entity below to see its immediate connections laid out around it. Click
          any neighbor to make it the new focus and expand outward, or filter by relationship
          type to isolate a single thread — descent only for the family tree, conflict only for
          the war map, and so on.
        </p>
      </header>
      <WebGraph projection={projection} />
    </main>
  );
}
