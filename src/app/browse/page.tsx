import type { Metadata } from "next";
import { getGraph } from "@/lib/kb";
import type { EntityType } from "@/lib/schema";
import { PageHeader } from "@/components/PageHeader";
import { BrowseView, type BrowseSection } from "@/components/BrowseView";

export const metadata: Metadata = {
  title: "Browse · Ancient Israel",
  description: "Every person, people, place, event, and deity in the record — ranked and filterable.",
};

// Entity types in browse order. Deities sit last and appear only once seeded.
const TYPES: EntityType[] = ["person", "people", "place", "event", "deity"];

export default async function BrowsePage() {
  const g = await getGraph();

  const sections: BrowseSection[] = TYPES.map((type) => ({
    type,
    items: g.byTypeRanked(type).map((le) => ({
      id: le.entity.id,
      name: le.entity.name,
      type: le.entity.type,
      tagline: le.entity.tagline,
    })),
  }));

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:py-14 space-y-10">
      <PageHeader
        eyebrow="Everyone and everywhere"
        title="Browse"
        tagline="The whole record, ranked by how much it carries — filter to one kind, or scan it all."
      />
      <BrowseView sections={sections} />
    </main>
  );
}
