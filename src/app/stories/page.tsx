import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { buildProjections } from "@/lib/projections/build";
import { PageHeader } from "@/components/PageHeader";
import { StoryCard } from "@/components/StoryCard";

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
              <StoryCard
                id={story.id}
                title={story.title}
                hook={story.hook}
                meta={
                  <span className="eyebrow mt-auto pt-2">
                    {story.scenes.length} {story.scenes.length === 1 ? "scene" : "scenes"} ·{" "}
                    {story.cast.length} {story.cast.length === 1 ? "character" : "characters"}
                  </span>
                }
              />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
