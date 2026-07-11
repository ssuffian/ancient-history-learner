import type { Metadata } from "next";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { buildProjections } from "@/lib/projections/build";
import type { EntityRef } from "@/lib/projections/types";
import { PageHeader } from "@/components/PageHeader";
import { EraIndex, type EraIndexEntry } from "@/components/EraIndex";

export const metadata: Metadata = {
  title: "Eras",
  description:
    "The spine of Israel's history — every era from the patriarchs to Rome, as a doorway into its people, places, and stories.",
};

/** Top-N cast across all types, ranked by editorial importance. */
const MARQUEE_CAST = 4;

export default async function ErasIndexPage() {
  const kb = await loadKnowledgeBase(process.cwd());
  const g = buildGraph(kb);
  const projections = buildProjections(kb, g);

  const entries: EraIndexEntry[] = projections.spine.map((seg) => {
    const era = projections.eras[seg.id];
    // Merge every cast type into one pool and rank by importance — the marquee
    // names for the era, whatever their kind.
    const cast: EntityRef[] = [...era.cast.people, ...era.cast.peoples, ...era.cast.places]
      .sort((a, b) => g.importanceOf(b.id) - g.importanceOf(a.id) || a.name.localeCompare(b.name))
      .slice(0, MARQUEE_CAST);
    return {
      id: seg.id,
      title: seg.title,
      hook: seg.hook,
      from: seg.from,
      to: seg.to,
      dating: seg.dating,
      order: seg.order,
      cast,
      storyCount: era.stories.length,
    };
  });

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:py-14 space-y-10">
      <PageHeader
        eyebrow="Start anywhere in time"
        title="The eras"
        tagline="Two thousand years, told as ten chapters. Each opens onto its cast, its events, and the stories set there."
      />
      <EraIndex entries={entries} />
    </main>
  );
}
