import Link from "next/link";
import type { ReactNode } from "react";

/**
 * The shared story-card markup used by the stories index, "More stories",
 * and "In the stories" (profiles) sections: the story title (Fraunces, bronze
 * on hover), its italic hook (Spectral), and an optional trailing `meta` line
 * (scene/character counts, this entity's role, etc). Always links to
 * `/stories/<id>`.
 */
export function StoryCard({
  id,
  title,
  hook,
  meta,
}: {
  id: string;
  title: string;
  hook: string;
  meta?: ReactNode;
}) {
  return (
    <Link
      href={`/stories/${id}`}
      className="group flex h-full flex-col gap-2 rounded-sm border border-[var(--limestone-line)] bg-background/40 p-5 transition-colors hover:border-bronze/50 hover:bg-bronze/5"
    >
      <span className="font-display text-lg font-medium leading-tight text-foreground group-hover:text-bronze">
        {title}
      </span>
      <span className="font-prose text-sm italic leading-relaxed text-foreground/70">{hook}</span>
      {meta}
    </Link>
  );
}
