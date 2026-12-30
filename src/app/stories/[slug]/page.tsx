import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Prose } from "@/components/torah/Prose";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { buildProjections, buildStory } from "@/lib/projections/build";
import { PageHeader } from "@/components/PageHeader";
import { SceneCard } from "@/components/SceneCard";
import { CastCard } from "@/components/CastCard";
import { StoryCard } from "@/components/StoryCard";
import { EraChips } from "@/components/EraChip";
import { Breadcrumbs, storyCrumbs } from "@/components/Breadcrumbs";
import { podcastsFor, today, yearItems } from "@/lib/torah/calendar";
import { StoryView } from "@/components/torah/StoryView";
import { StoryNeighbors } from "@/components/torah/StoryNeighbors";
import { storyLine } from "@/lib/torah/line";
import { loadTorah } from "@/lib/torah/load";
import { torahPageData } from "@/lib/torah/page-data";
import { storyRuns } from "@/lib/torah/passages";

export async function generateStaticParams() {
  const [kb, torah] = await Promise.all([loadKnowledgeBase(process.cwd()), loadTorah()]);
  const written = torah.stories.filter((s) => s.status === "ready").map((s) => s.id);
  return [...new Set([...kb.stories.keys(), ...written])].map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const [kb, torah] = await Promise.all([loadKnowledgeBase(process.cwd()), loadTorah()]);
  const told = torah.stories.find((s) => s.id === slug);
  if (told) return { title: told.title, description: told.line };
  const later = kb.stories.get(slug)?.story;
  return later ? { title: later.title, description: later.hook } : {};
}

async function neighbors(slug: string) {
  const { torah, kb } = await torahPageData();
  const line = storyLine(torah, kb).flatMap((g) => g.stories);
  const i = line.findIndex((s) => s.id === slug);
  return i < 0 ? {} : { before: line[i - 1], after: line[i + 1] };
}

/** A Torah story in the shared teaching format; undefined for later stories. */
async function torahStory(slug: string) {
  const { torah, kb, sources } = await torahPageData();
  const story = torah.stories.find((s) => s.id === slug);
  if (story?.status !== "ready") return undefined;
  const essay = story.essay ? kb.stories.get(story.essay)?.body : undefined;
  return (
    <StoryView
      year={{ built: today(), items: yearItems(torah, story.id, today()) }}
      podcasts={podcastsFor(torah, { story: story.id })}
      story={story}
      questions={torah.questions.filter((q) => q.stories.includes(story.id))}
      places={story.places.map((id) => torah.places.find((p) => p.id === id)!)}
      sources={sources}
      works={torah.works}
      {...(await neighbors(slug))}
      runs={await storyRuns(story)}
      essay={essay && <Prose source={essay} />}
    />
  );
}

export default async function StoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const told = await torahStory(slug);
  if (told) return told;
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
      <Breadcrumbs items={storyCrumbs(story.title)} className="mb-0" />
      <PageHeader
        eyebrow="Story"
        title={story.title}
        tagline={story.hook}
        meta={story.eras.length > 0 ? <EraChips eras={story.eras} /> : undefined}
      />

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
          <Prose source={story.body} />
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
                <StoryCard id={s.id} title={s.title} hook={s.hook} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <nav aria-label="Story path" className="border-t border-[var(--limestone-line)] pt-6">
        <StoryNeighbors {...(await neighbors(slug))} />
      </nav>
    </main>
  );
}
