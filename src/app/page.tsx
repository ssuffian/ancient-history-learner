import Link from "next/link";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { buildTimeline, buildSpine, computeEraMembership } from "@/lib/projections/build";
import type { EntityType } from "@/lib/schema";
import { EntityCard } from "@/components/EntityCard";
import { HomeHero, type Lens, type LensExample } from "@/components/HomeHero";

const SECTIONS: { type: EntityType; title: string }[] = [
  { type: "person", title: "People" },
  { type: "people", title: "Peoples" },
  { type: "place", title: "Places" },
  { type: "event", title: "Events" },
];

// Candidate example links, authored against real content ids. Each is grounded
// against the loaded KB at build time; any whose id is absent is dropped rather
// than emitted as a dead link. Meanwhile years are NEVER hardcoded — they are
// looked up from the timeline projection so they stay correct.
const MEANWHILE_CANDIDATES: { eventId: string; label: string }[] = [
  { eventId: "saul-made-king", label: "While Saul was made king, what were the Philistines doing?" },
  { eventId: "capture-of-the-ark", label: "When the Ark was captured, what else was in motion?" },
];
const CONNECTION_CANDIDATES: { entityId: string; label: string }[] = [
  { entityId: "michal", label: "How does Michal connect to David?" },
  { entityId: "saul", label: "Who surrounds Saul?" },
];
const STORY_CANDIDATES: string[] = [
  "david-and-goliath",
  "the-night-at-endor",
  "the-bride-price",
];

export default async function Home() {
  const kb = await loadKnowledgeBase(process.cwd());
  const g = buildGraph(kb);
  const timeline = buildTimeline(kb, g);
  const spine = buildSpine(kb, computeEraMembership(kb, g));
  const stories = [...kb.stories.values()].slice(0, 6);

  // Meanwhile: resolve each event's start year from the projection (not the KB
  // front-matter, so the displayed link always matches the timeline's math).
  const meanwhileExamples: LensExample[] = MEANWHILE_CANDIDATES.flatMap(
    ({ eventId, label }) => {
      const ev = timeline.events.find((e) => e.id === eventId);
      return ev ? [{ label, href: `/timeline?at=${ev.from}` }] : [];
    },
  );

  // Connections: only for entities that actually exist as graph nodes.
  const connectionExamples: LensExample[] = CONNECTION_CANDIDATES.flatMap(
    ({ entityId, label }) =>
      g.get(entityId) ? [{ label, href: `/web?focus=${entityId}` }] : [],
  );

  // Stories: title + hook, only for stories present in the KB.
  const storyExamples: LensExample[] = STORY_CANDIDATES.flatMap((id) => {
    const ls = kb.stories.get(id);
    return ls
      ? [{ label: ls.story.title, href: `/stories/${ls.story.id}`, hint: ls.story.hook }]
      : [];
  });

  const lenses: Lens[] = [
    {
      eyebrow: "Meanwhile",
      href: "/timeline",
      description:
        "Drop a year on the tablet and every people answers at once: what was happening then.",
      examples: meanwhileExamples,
    },
    {
      eyebrow: "Connections",
      href: "/web",
      description:
        "Pick anyone and see who stands around them — descent, marriage, conflict, covenant.",
      examples: connectionExamples,
    },
    {
      eyebrow: "Stories",
      href: "/stories",
      description: "Walk the famous narratives scene by scene, pinned to place and time.",
      examples: storyExamples,
    },
  ];

  const counts = {
    people: g.byType("person").length,
    places: g.byType("place").length,
    events: g.byType("event").length,
    stories: kb.stories.size,
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:py-16 space-y-20">
      <HomeHero counts={counts} lenses={lenses} spine={spine} />

      {/* Featured stories — only when there are any. */}
      {stories.length > 0 && (
        <section aria-label="Featured stories" className="space-y-5">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-2xl font-semibold tracking-tight">
              Famous stories
            </h2>
            <Link
              href="/stories"
              className="text-sm text-lapis underline underline-offset-2"
            >
              All stories →
            </Link>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {stories.map(({ story }) => (
              <li key={story.id}>
                <Link
                  href={`/stories/${story.id}`}
                  className="group flex h-full flex-col gap-2 rounded-sm border border-[var(--limestone-line)] bg-background/40 p-5 transition-colors hover:border-bronze/50 hover:bg-bronze/5"
                >
                  <span className="font-display text-lg font-medium leading-tight text-foreground group-hover:text-bronze">
                    {story.title}
                  </span>
                  <span className="font-prose text-sm italic leading-relaxed text-foreground/70">
                    {story.hook}
                  </span>
                  <span className="eyebrow mt-auto pt-2">
                    {story.cast.length} in the cast
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Browse — entity indexes by type. */}
      <section id="browse" aria-label="Browse the people, peoples, places, and events" className="space-y-10 scroll-mt-20">
        <div className="flex items-baseline gap-3">
          <h2 className="font-display text-2xl font-semibold tracking-tight">Browse</h2>
          <p className="eyebrow">Everyone and everywhere in the record</p>
        </div>
        {SECTIONS.map((s) => {
          const items = g.byType(s.type);
          if (items.length === 0) return null;
          return (
            <div key={s.type} className="space-y-3">
              <h3 className="eyebrow">
                {s.title} · {items.length}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((le) => (
                  <EntityCard
                    key={le.entity.id}
                    id={le.entity.id}
                    name={le.entity.name}
                    type={le.entity.type}
                    tagline={le.entity.tagline}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </section>
    </main>
  );
}
