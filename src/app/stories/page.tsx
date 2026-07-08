import Link from "next/link";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { buildProjections } from "@/lib/projections/build";
import { PageHeader } from "@/components/PageHeader";

export default async function StoriesIndexPage() {
  const kb = await loadKnowledgeBase(process.cwd());
  const g = buildGraph(kb);
  const stories = Object.values(buildProjections(kb, g).stories);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:py-14 space-y-10">
      <PageHeader
        eyebrow="The famous ones"
        title="Stories"
        tagline="The narratives everyone half-knows — each one walked scene by scene, with the evidence attached."
      />

      {stories.length === 0 ? (
        <p className="font-prose text-lg italic text-foreground/60">
          No stories yet — check back once the record grows.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stories.map((story) => (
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
                  {story.scenes.length} {story.scenes.length === 1 ? "scene" : "scenes"} ·{" "}
                  {story.cast.length} {story.cast.length === 1 ? "character" : "characters"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
