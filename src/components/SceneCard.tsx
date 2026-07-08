import Link from "next/link";
import type { StoryScene } from "@/lib/projections/types";
import { YearChip } from "@/components/YearChip";

/**
 * One numbered scene of a story. The number is real information — scene order
 * IS the story — so it is rendered prominently as a sequence marker. Carries
 * the event name (Fraunces), its YearChip range, an optional place link, the
 * event summary, and two portals: "Read the evidence" into the event profile,
 * and "Meanwhile" into the timeline at the scene's rounded midpoint year.
 */
export function SceneCard({ scene, number }: { scene: StoryScene; number: number }) {
  const { eventId, name, from, to, placeId, placeName, summary } = scene;
  const midpoint = Math.round((from + to) / 2);

  return (
    <article className="relative rounded-sm border border-[var(--limestone-line)] bg-background/40 p-5 sm:p-6">
      <div className="flex items-baseline gap-4">
        <span
          aria-hidden
          className="font-mono text-sm tabular-nums leading-none text-bronze/70"
        >
          {number}
        </span>
        <div className="min-w-0 flex-1 space-y-3">
          <div className="space-y-2">
            <h3 className="font-display text-xl font-medium leading-tight tracking-tight text-foreground">
              <span className="sr-only">Scene {number}: </span>
              {name}
            </h3>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <YearChip year={from} href />
                {to !== from && (
                  <>
                    <span className="text-foreground/40" aria-hidden>
                      –
                    </span>
                    <YearChip year={to} href />
                  </>
                )}
              </span>
              {placeId && placeName && (
                <>
                  <span className="text-foreground/30" aria-hidden>
                    ·
                  </span>
                  <a
                    href={`/places/${placeId}`}
                    className="text-sm text-lapis underline underline-offset-2"
                  >
                    {placeName}
                  </a>
                </>
              )}
            </div>
          </div>

          {summary && (
            <p className="font-prose leading-relaxed text-foreground/80">{summary}</p>
          )}

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-1 text-sm">
            <Link
              href={`/events/${eventId}`}
              className="text-lapis underline underline-offset-2"
            >
              Read the evidence →
            </Link>
            <Link
              href={`/timeline?at=${midpoint}`}
              className="text-foreground/70 underline underline-offset-2 hover:text-lapis"
            >
              Meanwhile →
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
