import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { buildProjections, buildStory } from "@/lib/projections/build";
import { PageHeader } from "@/components/PageHeader";
import { SceneCard } from "@/components/SceneCard";
import { CastCard } from "@/components/CastCard";

export async function generateStaticParams() {
  const kb = await loadKnowledgeBase(process.cwd());
  return [...kb.stories.keys()].map((slug) => ({ slug }));
}

export default async function StoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const kb = await loadKnowledgeBase(process.cwd());
  if (!kb.stories.has(slug)) notFound();

  const g = buildGraph(kb);
  const story = buildStory(kb, g, slug);

  // "More stories" — up to three OTHER stories that share at least one cast
  // member with this one. Ranked by shared-cast count (desc), then title, for a
  // deterministic order.
  const allStories = Object.values(buildProjections(kb, g).stories);
  const castIds = new Set(story.cast.map((c) => c.entityId));
  const related = allStories
    .filter((s) => s.id !== story.id)
    .map((s) => ({ story: s, shared: s.cast.filter((c) => castIds.has(c.entityId)).length }))
    .filter((r) => r.shared > 0)
    .sort((a, b) => b.shared - a.shared || a.story.title.localeCompare(b.story.title))
    .slice(0, 3)
    .map((r) => r.story);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:py-14 space-y-12">
      <PageHeader eyebrow="Story" title={story.title} tagline={story.hook} />

      {story.cast.length > 0 && (
        <section aria-labelledby="cast">
          <h2 id="cast" className="eyebrow mb-4">
            The cast
          </h2>
          <div className="flex flex-wrap gap-3">
            {story.cast.map((c) => (
              <CastCard
                key={c.entityId}
                entityId={c.entityId}
                name={c.name}
                type={c.type}
                role={c.role}
                tagline={c.tagline}
              />
            ))}
          </div>
        </section>
      )}

      {story.body && (
        <div className="prose-editorial max-w-[65ch]">
          <MDXRemote source={story.body} />
        </div>
      )}

      {story.scenes.length > 0 && (
        <section aria-labelledby="scenes" className="space-y-5">
          <h2
            id="scenes"
            className="font-display text-2xl font-semibold tracking-tight text-foreground"
          >
            Scene by scene
          </h2>
          <ol className="space-y-4">
            {story.scenes.map((scene, i) => (
              <li key={scene.eventId}>
                <SceneCard scene={scene} number={i + 1} />
              </li>
            ))}
          </ol>
        </section>
      )}

      {related.length > 0 && (
        <section aria-labelledby="more-stories" className="space-y-5">
          <h2
            id="more-stories"
            className="font-display text-2xl font-semibold tracking-tight text-foreground"
          >
            More stories
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/stories/${s.id}`}
                  className="group flex h-full flex-col gap-2 rounded-sm border border-[var(--limestone-line)] bg-background/40 p-5 transition-colors hover:border-bronze/50 hover:bg-bronze/5"
                >
                  <span className="font-display text-lg font-medium leading-tight text-foreground group-hover:text-bronze">
                    {s.title}
                  </span>
                  <span className="font-prose text-sm italic leading-relaxed text-foreground/70">
                    {s.hook}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
