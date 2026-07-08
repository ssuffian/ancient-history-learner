import { Suspense } from "react";
import type { Metadata } from "next";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { buildTimeline } from "@/lib/projections/build";
import { PageHeader } from "@/components/PageHeader";
import { TimelineBoard } from "@/components/TimelineBoard";

export const metadata: Metadata = {
  title: "Timeline",
  description:
    "A multi-lane chronology of the events, sized by date-range uncertainty and honest about how strongly each is established.",
};

export default async function TimelinePage() {
  const kb = await loadKnowledgeBase(process.cwd());
  const projection = buildTimeline(kb, buildGraph(kb));

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-10">
      <PageHeader
        eyebrow="Every lane at once"
        title="Timeline"
        tagline="Drop a moment cursor anywhere on the tablet and every lane answers at once: what was happening then, and how surely we know it."
      />
      {/* The board reads ?at= via useSearchParams, so it must sit inside a
          Suspense boundary — this keeps the page itself statically prerendered. */}
      <Suspense>
        <TimelineBoard projection={projection} />
      </Suspense>
    </main>
  );
}
