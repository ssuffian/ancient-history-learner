import Link from "next/link";
import type { EraSpineSegment } from "@/lib/projections/types";
import { EraSpine } from "@/components/EraSpine";

/** A single clickable example question/story inside a lens card. */
export interface LensExample {
  label: string;
  href: string;
  /** Optional muted second line (e.g. a story's hook). */
  hint?: string;
}

/** One "lens" — a way into the material — with 2–3 real example links. */
export interface Lens {
  eyebrow: string;
  href: string;
  description: string;
  examples: LensExample[];
}

/** Real breadth counts, computed from the knowledge base at build time. */
export interface HomeCounts {
  people: number;
  places: number;
  events: number;
  stories: number;
}

/**
 * The site's thesis, as a heading. NOT a single question — the site is a place
 * to ask any question. Exported so tests can assert the headline changed.
 */
export const HOME_TITLE = "Ask the Iron Age.";

/**
 * Home hero + the three lens cards. Pure/presentational (no hooks, no I/O), so
 * it renders in the static server component and is trivially testable. All data
 * — counts and every example link — is computed by the page from real content.
 */
export function HomeHero({
  counts,
  lenses,
  spine = [],
}: {
  counts: HomeCounts;
  lenses: Lens[];
  spine?: EraSpineSegment[];
}) {
  return (
    <>
      {/* Hero — what the site IS, in display type, plus a real breadth line. */}
      <section className="max-w-4xl space-y-6">
        <p className="eyebrow">Israel · from the patriarchs to Rome</p>
        <h1 className="font-display text-4xl font-semibold leading-[1.03] tracking-tight text-balance sm:text-6xl">
          {HOME_TITLE}
        </h1>
        <p className="prose-editorial text-foreground/80">
          Every person, place, and moment across two thousand years — start anywhere
          in time and follow the thread, cross-examined by archaeology, rival
          chronologies, and four traditions.
        </p>
        <p className="font-prose text-sm text-foreground/60">
          {counts.people} people · {counts.places} places · {counts.events} events ·{" "}
          {counts.stories} stories
        </p>
      </section>

      {/* The spine leads: every era as a doorway, before the lens cards. */}
      <EraSpine spine={spine} />

      {/* Three lens cards — the primary entry. Each lists real example links. */}
      <section aria-label="Three ways in" className="grid gap-4 sm:grid-cols-3">
        {lenses.map((lens) => (
          <div
            key={lens.eyebrow}
            className="flex flex-col gap-3 rounded-sm border border-[var(--limestone-line)] bg-background/40 p-5"
          >
            <Link href={lens.href} className="group flex flex-col gap-1.5">
              <span className="eyebrow group-hover:text-lapis">{lens.eyebrow}</span>
              <span className="font-prose text-sm italic leading-relaxed text-foreground/70">
                {lens.description}
              </span>
            </Link>
            {lens.examples.length > 0 && (
              <ul className="flex flex-col gap-3 border-t border-[var(--limestone-line)] pt-3">
                {lens.examples.map((ex) => (
                  <li key={ex.href}>
                    <Link
                      href={ex.href}
                      className="font-display text-sm font-medium leading-snug text-foreground transition-colors hover:text-lapis"
                    >
                      {ex.label} →
                    </Link>
                    {ex.hint && (
                      <span className="mt-0.5 block font-prose text-xs italic leading-relaxed text-foreground/55">
                        {ex.hint}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </section>
    </>
  );
}
