import type { ReactNode } from "react";
import Link from "next/link";
import type { EntityRef, EraProjection } from "@/lib/projections/types";
import { formatYear } from "@/lib/format";
import { DATING_HATCH, datingLabel } from "@/lib/dating";
import { PageHeader } from "@/components/PageHeader";
import { YearChip } from "@/components/YearChip";
import { EntityCard } from "@/components/EntityCard";
import { EraEventStrip } from "@/components/EraEventStrip";
import { StoryCard } from "@/components/StoryCard";
import { Breadcrumbs, eraCrumbs } from "@/components/Breadcrumbs";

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

/** How many top-ranked People get the enlarged "featured" card treatment. */
const FEATURED_CAST = 3;

/**
 * Rank a cast list by computed editorial importance (desc), then name (asc) —
 * the same order `Graph.byTypeRanked` uses. Without an `importanceOf` every
 * score ties at 0 and the list falls back to name order, which matches the
 * old alphabetical rendering.
 */
function rankCast(items: EntityRef[], importanceOf: (id: string) => number): EntityRef[] {
  return [...items].sort(
    (a, b) => importanceOf(b.id) - importanceOf(a.id) || a.name.localeCompare(b.name),
  );
}

function CastGrid({
  title,
  items,
  importanceOf,
  featuredCount = 0,
}: {
  title: string;
  items: EntityRef[];
  importanceOf: (id: string) => number;
  /** Lift the top-N ranked members into an enlarged featured band. */
  featuredCount?: number;
}) {
  if (items.length === 0) return null;
  const ranked = rankCast(items, importanceOf);
  const featured = ranked.slice(0, featuredCount);
  const rest = ranked.slice(featured.length);
  return (
    <div className="space-y-3">
      <h3 className="eyebrow">
        {title} · {items.length}
      </h3>
      {featured.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((ref) => (
            <EntityCard
              key={ref.id}
              id={ref.id}
              name={ref.name}
              type={ref.type}
              tagline={ref.tagline}
              featured
            />
          ))}
        </div>
      )}
      {rest.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((ref) => (
            <EntityCard
              key={ref.id}
              id={ref.id}
              name={ref.name}
              type={ref.type}
              tagline={ref.tagline}
            />
          ))}
        </div>
      )}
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
  importanceOf = () => 0,
}: {
  era: EraProjection;
  total: number;
  frameworks?: { id: string; label: string }[];
  essay?: ReactNode;
  /** Editorial importance lookup (Graph.importanceOf) — ranks the cast. */
  importanceOf?: (id: string) => number;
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
      <Breadcrumbs items={eraCrumbs(era.title)} className="mb-0" />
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
          <CastGrid
            title="People"
            items={era.cast.people}
            importanceOf={importanceOf}
            featuredCount={FEATURED_CAST}
          />
          <CastGrid
            title="Peoples &amp; nations"
            items={era.cast.peoples}
            importanceOf={importanceOf}
          />
          <CastGrid title="Places" items={era.cast.places} importanceOf={importanceOf} />
        </section>
      )}

      {/* Events, chronological — a horizontal date-ordered strip. */}
      {era.events.length > 0 && (
        <section aria-labelledby="events" className="space-y-5">
          <h2
            id="events"
            className="font-display text-2xl font-semibold tracking-tight text-foreground"
          >
            Events
          </h2>
          <EraEventStrip events={era.events} />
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
