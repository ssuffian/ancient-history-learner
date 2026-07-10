import type { ReactNode } from "react";
import Link from "next/link";
import type { EraProjection } from "@/lib/projections/types";
import { formatYear } from "@/lib/format";
import { DATING_HATCH, datingLabel } from "@/lib/dating";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/PageHeader";
import { YearChip } from "@/components/YearChip";
import { EntityCard } from "@/components/EntityCard";
import { StoryCard } from "@/components/StoryCard";

/** An era is "thin" when almost nothing has been written into it yet. */
export function eraEntryCount(era: EraProjection): number {
  return (
    era.cast.people.length +
    era.cast.peoples.length +
    era.cast.places.length +
    era.events.length +
    era.stories.length
  );
}
const THIN_THRESHOLD = 3;

const CERT_CLASS: Record<string, string> = {
  attested: "bg-ink text-limestone dark:bg-limestone dark:text-ink",
  textual: "border border-current/60 text-foreground/80",
  traditional: "bg-bronze/15 text-bronze border border-bronze/30",
  debated: "border border-current/40 text-foreground/70",
  unattested: "border border-dashed border-current/50 text-foreground/60",
};

/** A minimal certainty pill — the event-list echo of ClaimBadge's ink scale. */
function CertaintyPill({ certainty }: { certainty: string }) {
  return (
    <span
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

function CastGrid({
  title,
  items,
}: {
  title: string;
  items: EraProjection["cast"]["people"];
}) {
  if (items.length === 0) return null;
  return (
    <div className="space-y-3">
      <h3 className="eyebrow">
        {title} · {items.length}
      </h3>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((ref) => (
          <EntityCard
            key={ref.id}
            id={ref.id}
            name={ref.name}
            type={ref.type}
            tagline={ref.tagline}
          />
        ))}
      </div>
    </div>
  );
}

function EraNeighbor({
  era,
  direction,
}: {
  era: { id: string; title: string };
  direction: "prev" | "next";
}) {
  return (
    <Link
      href={`/eras/${era.id}`}
      className="group flex flex-col gap-1 rounded-sm border border-[var(--limestone-line)] p-4 transition-colors hover:border-lapis/50 hover:bg-lapis/5"
    >
      <span className="eyebrow text-foreground/55">
        {direction === "prev" ? "← Previous era" : "Next era →"}
      </span>
      <span className="font-display text-lg font-medium text-foreground group-hover:text-lapis">
        {era.title}
      </span>
    </Link>
  );
}

/**
 * The full era page, presentational so it renders (and tests) without I/O. The
 * long-form essay is passed in as `essay` (the route supplies an <MDXRemote/>)
 * so this component itself stays free of the server-only MDX runtime.
 */
export function EraView({
  era,
  total,
  frameworks = [],
  essay,
}: {
  era: EraProjection;
  total: number;
  frameworks?: { id: string; label: string }[];
  essay?: ReactNode;
}) {
  const entries = eraEntryCount(era);
  const thin = entries <= THIN_THRESHOLD;
  const fwLabel = (id: string) => frameworks.find((f) => f.id === id)?.label ?? id;

  const meta = (
    <>
      <YearChip year={era.from} />
      <span aria-hidden className="text-foreground/50">
        –
      </span>
      <YearChip year={era.to} />
      {/* Per-framework dating variants — each zooms the timeline to this era
          under that chronology (the timeline reads both ?era= and ?fw=). */}
      {era.byFramework &&
        Object.entries(era.byFramework).map(([fwId, range]) => (
          <Link
            key={fwId}
            href={`/timeline?era=${era.id}&fw=${fwId}`}
            className="inline-flex items-center gap-1.5 rounded-sm border border-bronze/40 px-2 py-0.5 text-xs text-bronze transition-colors hover:bg-bronze/5"
            style={DATING_HATCH}
          >
            <span className="eyebrow text-[0.5625rem] text-bronze/80">{fwLabel(fwId)}</span>
            <span className="font-mono tabular-nums">
              {formatYear(range.from)} – {formatYear(range.to)}
            </span>
          </Link>
        ))}
    </>
  );

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:py-14 space-y-12">
      <PageHeader
        eyebrow={`Era ${era.order} of ${total} · ${datingLabel(era.dating)}`}
        title={era.title}
        tagline={era.hook}
        meta={meta}
      />

      {essay && <div className="prose-editorial max-w-[65ch]">{essay}</div>}

      {thin && (
        <section
          aria-label="Thin era"
          className="rounded-sm border border-dashed border-bronze/40 bg-bronze/5 p-5"
        >
          <p className="font-prose text-sm italic leading-relaxed text-foreground/75">
            The knowledge base is thin here — {entries}{" "}
            {entries === 1 ? "entry" : "entries"} so far. Ask a question about this
            era in a Claude Code session (<code className="font-mono not-italic">/ask</code>)
            and the answer becomes part of the record.
          </p>
        </section>
      )}

      {/* The cast. */}
      {(era.cast.people.length > 0 ||
        era.cast.peoples.length > 0 ||
        era.cast.places.length > 0) && (
        <section aria-labelledby="cast" className="space-y-6">
          <h2
            id="cast"
            className="font-display text-2xl font-semibold tracking-tight text-foreground"
          >
            The cast
          </h2>
          <CastGrid title="People" items={era.cast.people} />
          <CastGrid title="Peoples &amp; nations" items={era.cast.peoples} />
          <CastGrid title="Places" items={era.cast.places} />
        </section>
      )}

      {/* Events, chronological. */}
      {era.events.length > 0 && (
        <section aria-labelledby="events" className="space-y-5">
          <h2
            id="events"
            className="font-display text-2xl font-semibold tracking-tight text-foreground"
          >
            Events
          </h2>
          <ul className="space-y-2.5">
            {era.events.map((ev) => (
              <li key={ev.id} className="flex items-baseline gap-2.5">
                <YearChip year={ev.from} href className="shrink-0" />
                <Link
                  href={`/events/${ev.id}`}
                  className="font-prose text-sm leading-snug text-lapis underline-offset-2 hover:underline"
                >
                  {ev.name}
                </Link>
                <CertaintyPill certainty={ev.certainty} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Stories set here. */}
      {era.stories.length > 0 && (
        <section aria-labelledby="stories" className="space-y-5">
          <h2
            id="stories"
            className="font-display text-2xl font-semibold tracking-tight text-foreground"
          >
            Stories set here
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {era.stories.map((s) => (
              <li key={s.id}>
                <StoryCard id={s.id} title={s.title} hook={s.hook} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Who's on the board — the active powers (lanes) in this era. */}
      {era.lanes.length > 0 && (
        <section aria-labelledby="board" className="space-y-4">
          <h2
            id="board"
            className="font-display text-2xl font-semibold tracking-tight text-foreground"
          >
            Who&rsquo;s on the board
          </h2>
          <p className="font-prose text-sm italic text-foreground/60">
            The active powers with events on the tablet during this era.
          </p>
          <ul className="flex flex-wrap gap-2">
            {era.lanes.map((lane) => (
              <li key={lane.id}>
                <Link
                  href={`/peoples/${lane.id}`}
                  className="inline-flex items-center rounded-sm border border-[var(--limestone-line)] px-3 py-1 text-sm text-foreground/80 transition-colors hover:border-lapis/50 hover:text-lapis"
                >
                  {lane.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Prev / next along the spine. */}
      {(era.prev || era.next) && (
        <nav
          aria-label="Adjacent eras"
          className="grid gap-3 border-t border-[var(--limestone-line)] pt-8 sm:grid-cols-2"
        >
          {era.prev ? <EraNeighbor era={era.prev} direction="prev" /> : <span />}
          {era.next ? <EraNeighbor era={era.next} direction="next" /> : <span />}
        </nav>
      )}
    </main>
  );
}
