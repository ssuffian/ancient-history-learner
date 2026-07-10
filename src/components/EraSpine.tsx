import Link from "next/link";
import type { EraSpineSegment } from "@/lib/projections/types";
import { formatYear } from "@/lib/format";
import { DATING_HATCH, datingLabel, datingIsUncertain } from "@/lib/dating";
import { cn } from "@/lib/utils";

/** Total resolved entries in an era — the spine's "how much is here" signal. */
function entryCount(c: EraSpineSegment["counts"]): number {
  return c.people + c.peoples + c.places + c.events + c.stories;
}

/**
 * The era spine: an ordered horizontal band of every era, leading the home
 * page above the lens cards.
 *
 * DESIGN NOTE — segments are EQUAL width, deliberately. The real spans are
 * wildly unequal (the Patriarchs cover ~400 years, the Exile barely 50), so a
 * proportional band over ~2000 years would render the Exile a slivered,
 * unclickable line. Equal width makes every era a first-class doorway; the
 * proportional truth lives on the /timeline era band instead.
 */
export function EraSpine({ spine }: { spine: EraSpineSegment[] }) {
  if (spine.length === 0) return null;
  return (
    <nav aria-label="Eras" className="space-y-3">
      <p className="eyebrow">The spine — start anywhere in time</p>
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {spine.map((era) => {
          const uncertain = datingIsUncertain(era.dating);
          const n = entryCount(era.counts);
          return (
            <li key={era.id}>
              <Link
                href={`/eras/${era.id}`}
                data-dating={era.dating}
                className={cn(
                  "group flex h-full flex-col gap-1.5 rounded-sm border p-3 transition-colors",
                  "hover:border-lapis/50 hover:bg-lapis/5",
                  uncertain ? "border-bronze/40" : "border-[var(--limestone-line)]",
                )}
                style={uncertain ? DATING_HATCH : undefined}
              >
                <span className="eyebrow text-[0.5625rem] leading-tight text-foreground/50">
                  {datingLabel(era.dating)}
                </span>
                <span className="font-display text-base font-medium leading-tight text-foreground group-hover:text-lapis">
                  {era.title}
                </span>
                <span className="font-mono text-[0.6875rem] tabular-nums text-foreground/60">
                  {formatYear(era.from)} – {formatYear(era.to)}
                </span>
                <span className="eyebrow mt-auto pt-1 text-foreground/55">
                  {n} {n === 1 ? "entry" : "entries"}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
