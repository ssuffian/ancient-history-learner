import Link from "next/link";
import type { EntityRef } from "@/lib/projections/types";
import { formatYear } from "@/lib/format";
import { DATING_HATCH, datingLabel, datingIsUncertain } from "@/lib/dating";
import { cn } from "@/lib/utils";

const TYPE_ROUTE: Record<string, string> = {
  person: "people",
  people: "peoples",
  place: "places",
  event: "events",
};

/** One row of the eras index — the spine, expanded vertically. */
export interface EraIndexEntry {
  id: string;
  title: string;
  hook: string;
  from: number;
  to: number;
  dating: string;
  order: number;
  /** Top cast (already ranked by importance upstream), the era's marquee names. */
  cast: EntityRef[];
  storyCount: number;
}

/** A compact linked cast chip — a marquee name on an index row. */
function CastChip({ member }: { member: EntityRef }) {
  const route = TYPE_ROUTE[member.type] ?? member.type;
  return (
    <Link
      href={`/${route}/${member.id}`}
      className="inline-flex items-center rounded-sm border border-[var(--limestone-line)] px-2 py-0.5 text-xs text-foreground/80 transition-colors hover:border-lapis/50 hover:text-lapis"
    >
      {member.name}
    </Link>
  );
}

/**
 * The eras index — the spine as the site's "level 1" zoom surface. Every era,
 * in `order`, as a full-width row: its dating badge, title, hook, date band,
 * marquee cast, and story count. Pure/presentational: the route computes the
 * ranked cast and passes finished rows in.
 */
export function EraIndex({ entries, total = entries.length }: {
  entries: EraIndexEntry[];
  /** All eras, when only some are listed. */
  total?: number;
}) {
  if (entries.length === 0) return null;
  const ordered = [...entries].sort((a, b) => a.order - b.order);
  return (
    <ol className="space-y-4">
      {ordered.map((era) => {
        const uncertain = datingIsUncertain(era.dating);
        return (
          <li
            key={era.id}
            data-dating={era.dating}
            className={cn(
              "rounded-sm border p-5 sm:p-6",
              uncertain ? "border-bronze/40" : "border-[var(--limestone-line)]",
            )}
            style={uncertain ? DATING_HATCH : undefined}
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-2">
                <span className="eyebrow block text-foreground/55">
                  {datingLabel(era.dating)} · Era {era.order} of {total}
                </span>
                <Link
                  href={`/eras/${era.id}`}
                  className="group inline-block font-display text-2xl font-semibold tracking-tight text-foreground transition-colors hover:text-lapis"
                >
                  {era.title}
                </Link>
                <p className="max-w-2xl font-prose text-sm italic leading-relaxed text-foreground/70">
                  {era.hook}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5 font-mono text-[0.6875rem] tabular-nums text-foreground/60">
                <span>{formatYear(era.from)}</span>
                <span aria-hidden>–</span>
                <span>{formatYear(era.to)}</span>
              </div>
            </div>

            {(era.cast.length > 0 || era.storyCount > 0) && (
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-[var(--limestone-line)] pt-4">
                {era.cast.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {era.cast.map((ref) => (
                      <CastChip key={ref.id} member={ref} />
                    ))}
                  </div>
                )}
                {era.storyCount > 0 && (
                  <span className="eyebrow ml-auto text-foreground/55">
                    {era.storyCount} {era.storyCount === 1 ? "story" : "stories"}
                  </span>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
