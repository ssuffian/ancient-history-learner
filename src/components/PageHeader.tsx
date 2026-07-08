import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A view/section masthead: a lapidary eyebrow, a Fraunces display title, an
 * optional italic-Spectral tagline, and a meta slot (chips, counts, controls).
 */
export function PageHeader({
  eyebrow,
  title,
  tagline,
  meta,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  tagline?: ReactNode;
  meta?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("space-y-3", className)}>
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight text-balance sm:text-5xl">
        {title}
      </h1>
      {tagline ? (
        <p className="font-prose text-lg italic text-foreground/75 max-w-2xl">
          {tagline}
        </p>
      ) : null}
      {meta ? <div className="flex flex-wrap items-center gap-2 pt-1">{meta}</div> : null}
    </header>
  );
}
