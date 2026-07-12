import Link from "next/link";
import type { EraProjection } from "@/lib/projections/types";
import { DATING_HATCH } from "@/lib/dating";
import { certaintyDefinition } from "@/lib/provenance-copy";
import { cn } from "@/lib/utils";
import { YearChip } from "@/components/YearChip";

const CERT_CLASS: Record<string, string> = {
  attested: "bg-ink text-limestone dark:bg-limestone dark:text-ink",
  textual: "border border-current/60 text-foreground/80",
  traditional: "bg-bronze/15 text-bronze border border-bronze/30",
  debated: "border border-current/40 text-foreground/70",
  unattested: "border border-dashed border-current/50 text-foreground/60",
};

/**
 * A minimal certainty pill — the event-strip echo of ClaimBadge's ink scale.
 * The strip's overflow-x container clips absolute popovers, so the definition
 * rides on `title` here; the full disclosure lives on the event page's badges.
 */
function CertaintyPill({ certainty }: { certainty: string }) {
  return (
    <span
      title={certaintyDefinition(certainty)}
      className={cn(
        "inline-flex items-center rounded-[3px] px-1.5 py-0.5 text-[0.6875rem] font-medium leading-none capitalize",
        CERT_CLASS[certainty] ?? CERT_CLASS.textual,
      )}
      style={certainty === "debated" ? DATING_HATCH : undefined}
    >
      {certainty}
    </span>
  );
}

/**
 * The era event strip: a horizontal, date-ordered band of the era's events,
 * each a small tablet card with its year chip, name (linked to the event page),
 * and certainty pill. Pure server-rendered markup — the strip scrolls with the
 * browser's own overflow, so it needs zero client JS.
 *
 * The event NAME is the link (not the whole card) so its accessible name stays
 * exactly the event title, matching the timeline-moment idiom used elsewhere.
 */
export function EraEventStrip({ events }: { events: EraProjection["events"] }) {
  if (events.length === 0) return null;
  // Ascending by start year — the strip guarantees date order itself, so it is
  // correct even if handed an unsorted list.
  const ordered = [...events].sort((a, b) => a.from - b.from || a.id.localeCompare(b.id));
  return (
    <ol
      className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0"
      aria-label="Events in date order"
    >
      {ordered.map((ev) => (
        <li
          key={ev.id}
          className="flex w-56 shrink-0 snap-start flex-col gap-2 rounded-sm border border-[var(--limestone-line)] bg-background/40 p-3"
        >
          <div className="flex items-center justify-between gap-2">
            <YearChip year={ev.from} href className="shrink-0" />
            <CertaintyPill certainty={ev.certainty} />
          </div>
          <Link
            href={`/events/${ev.id}`}
            className="font-display text-sm font-medium leading-snug text-foreground transition-colors hover:text-lapis"
          >
            {ev.name}
          </Link>
        </li>
      ))}
    </ol>
  );
}
