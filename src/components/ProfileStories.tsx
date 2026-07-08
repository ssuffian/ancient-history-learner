import Link from "next/link";
import type { ProfileStory } from "@/lib/projections/types";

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
            <Link
              href={`/stories/${s.id}`}
              className="group block rounded-sm border border-[var(--limestone-line)] bg-background/40 p-4 transition-colors hover:border-bronze/50 hover:bg-bronze/5"
            >
              <span className="block font-display text-lg font-medium leading-tight text-foreground group-hover:text-bronze">
                {s.title}
              </span>
              <span className="mt-1 block font-prose text-sm italic leading-relaxed text-foreground/70">
                {s.hook}
              </span>
              <span className="mt-2 block font-prose text-sm text-foreground/60">
                in this story: {s.role}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
