import Link from "next/link";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import type { EntityType } from "@/lib/schema";
import { YearChip } from "@/components/YearChip";
import { EntityCard } from "@/components/EntityCard";

const SECTIONS: { type: EntityType; title: string }[] = [
  { type: "person", title: "People" },
  { type: "people", title: "Peoples" },
  { type: "place", title: "Places" },
  { type: "event", title: "Events" },
];

const QUESTIONS: {
  eyebrow: string;
  question: string;
  promise: string;
  href: string;
}[] = [
  {
    eyebrow: "Meanwhile",
    question: "What else was happening?",
    promise:
      "Scrub a single year and watch every people's story line up side by side.",
    href: "/timeline",
  },
  {
    eyebrow: "The web",
    question: "How do these people connect?",
    promise:
      "Descent, marriage, conflict, covenant — one entity at the center, its ties fanned out.",
    href: "/web",
  },
  {
    eyebrow: "The stories",
    question: "Walk through the famous stories.",
    promise: "The narratives you know, scene by scene, pinned to place and time.",
    href: "/stories",
  },
];

export default async function Home() {
  const kb = await loadKnowledgeBase(process.cwd());
  const g = buildGraph(kb);
  const stories = [...kb.stories.values()].slice(0, 6);

  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:py-16 space-y-20">
      {/* Hero — the thesis, as display type. */}
      <section className="max-w-4xl space-y-6">
        <p className="eyebrow">Israel, ~1200–930 BCE</p>
        <h1 className="font-display text-4xl font-semibold leading-[1.03] tracking-tight text-balance sm:text-6xl">
          While Saul was being crowned, what were the Philistines doing?
        </h1>
        <p className="prose-editorial text-foreground/80">
          Famous stories, cross-examined by archaeology, rival chronologies, and
          four traditions.
        </p>
        <div className="flex flex-wrap items-center gap-4 pt-2">
          <Link
            href="/timeline?at=-1030"
            className="inline-flex items-center gap-2 rounded-sm bg-lapis px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-lapis/90"
          >
            Open the timeline →
          </Link>
          <span className="flex items-center gap-2 text-sm text-foreground/60">
            starting at <YearChip year={-1030} href />
          </span>
        </div>
      </section>

      {/* Three question cards. */}
      <section aria-label="Ways in" className="grid gap-4 sm:grid-cols-3">
        {QUESTIONS.map((q) => (
          <Link
            key={q.href}
            href={q.href}
            className="group flex flex-col gap-2 rounded-sm border border-[var(--limestone-line)] bg-background/40 p-5 transition-colors hover:border-lapis/50 hover:bg-lapis/5"
          >
            <span className="eyebrow">{q.eyebrow}</span>
            <span className="font-display text-xl font-medium leading-snug text-foreground group-hover:text-lapis">
              {q.question}
            </span>
            <span className="font-prose text-sm italic leading-relaxed text-foreground/65">
              {q.promise}
            </span>
          </Link>
        ))}
      </section>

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
