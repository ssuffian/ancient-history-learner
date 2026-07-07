import type { Metadata } from "next";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { buildTimeline } from "@/lib/projections/build";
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
    <main className="mx-auto max-w-6xl px-4 py-10 space-y-6">
      <header className="space-y-2">
        <h1 className="font-serif text-4xl">Timeline</h1>
        <p className="max-w-3xl text-zinc-600 dark:text-zinc-400">
          Each lane is an actor; each bar is an event, drawn across its date range so a wider
          bar means more uncertainty about <em>when</em>. Certainty of <em>whether</em> is
          encoded in the bar&apos;s fill (see the legend). Switch chronology frameworks to see
          competing datings, filter by provenance or certainty, and click any event for details.
        </p>
      </header>
      <TimelineBoard projection={projection} />
    </main>
  );
}
