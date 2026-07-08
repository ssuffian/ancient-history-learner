import type { ProfileStory } from "@/lib/projections/types";
import { StoryCard } from "@/components/StoryCard";

/**
 * "In the stories" — the narrative appearances of this entity. Each card names
 * the story (Fraunces), its hook (italic Spectral), and this entity's role IN
 * THIS STORY, and links to `/stories/<id>`. Renders nothing when the entity
 * appears in no stories (the section is omitted entirely).
 */
export function ProfileStories({ stories }: { stories: ProfileStory[] }) {
  if (stories.length === 0) return null;
  return (
    <section aria-labelledby="in-the-stories">
      <h2
        id="in-the-stories"
        className="mb-4 font-display text-xl font-semibold tracking-tight text-foreground"
      >
        In the stories
      </h2>
      <ul className="space-y-4">
        {stories.map((s) => (
          <li key={s.id}>
            <StoryCard
              id={s.id}
              title={s.title}
              hook={s.hook}
              meta={
                <span className="font-prose text-sm text-foreground/60">
                  in this story: {s.role}
                </span>
              }
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
