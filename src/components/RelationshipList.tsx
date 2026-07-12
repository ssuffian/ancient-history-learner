import type { Graph } from "@/lib/graph";
import type { DerivedConnection, ProfileRelationship } from "@/lib/projections/types";
import { ClaimBadge } from "./ClaimBadge";
import { EntityLink } from "./EntityLink";

/** A raw relationship enum ("tribal-membership") read as words. */
function humanize(type: string): string {
  return type.replace(/[-_]+/g, " ");
}

/** Direction glyph: outbound "→", inbound "←" (mutual/unknown falls back to "↔"). */
function arrow(direction: ProfileRelationship["direction"]): string {
  if (direction === "out") return "→";
  if (direction === "in") return "←";
  return "↔";
}

/**
 * Connections grouped into plain-English threads, in a fixed editorial order.
 * Each relationship type maps to exactly one thread; anything unrecognized
 * falls to a trailing "Other connections" bucket. Empty threads don't render.
 */
const THREADS: { header: string; types: readonly string[] }[] = [
  { header: "Family", types: ["descent", "marriage"] },
  { header: "Rivals & wars", types: ["conflict"] },
  { header: "Allies & covenants", types: ["alliance", "covenant"] },
  { header: "Succession", types: ["succession"] },
  { header: "Tribe & people", types: ["tribal-membership"] },
];
const OTHER_HEADER = "Other connections";

const TYPE_TO_THREAD = new Map<string, number>(
  THREADS.flatMap((t, i) => t.types.map((type) => [type, i] as const)),
);

// Worship-aware headers used when a deity stands at either end of the edge. On
// a collective (people) page, every deity tie collapses under one umbrella.
const PEOPLE_DEITY_HEADER = "Gods & cult";
const DEITY_HEADERS: Record<string, string> = {
  covenant: "Worship & cult",
  conflict: "Contested worship",
  descent: "Pantheon family",
};

// Full render order: the normal threads, then the worship-aware headers, then
// the catch-all. Fixed so the page order never depends on input order.
const HEADER_ORDER: string[] = [
  ...THREADS.map((t) => t.header),
  "Worship & cult",
  "Contested worship",
  "Pantheon family",
  PEOPLE_DEITY_HEADER,
  OTHER_HEADER,
];

/**
 * The thread header a relationship belongs to, aware of the node KINDS at each
 * end. When either endpoint is a deity the tie is a matter of cult, so it moves
 * to a worship-aware header: covenant → "Worship & cult", conflict → "Contested
 * worship", descent → "Pantheon family". On a collective (people) page every
 * deity tie collapses to "Gods & cult". Non-deity ties keep their normal
 * thread. Pure and exported so the mapping can be unit-tested.
 */
export function threadHeaderFor(
  relType: string,
  opts: { subjectType?: string; otherType?: string },
): string {
  const involvesDeity = opts.otherType === "deity" || opts.subjectType === "deity";
  if (involvesDeity) {
    if (opts.subjectType === "people") return PEOPLE_DEITY_HEADER;
    return DEITY_HEADERS[relType] ?? PEOPLE_DEITY_HEADER;
  }
  const idx = TYPE_TO_THREAD.get(relType);
  return idx === undefined ? OTHER_HEADER : THREADS[idx].header;
}

interface MergedTarget {
  to: string;
  toName: string;
  edges: ProfileRelationship[];
}

/** Merge a thread's relationships into one row per target entity, preserving
 *  first-seen order; multiple edges to the same target stack under that row. */
function mergeByTarget(rels: ProfileRelationship[]): MergedTarget[] {
  const byTarget = new Map<string, MergedTarget>();
  for (const r of rels) {
    const entry = byTarget.get(r.to) ?? { to: r.to, toName: r.toName, edges: [] };
    entry.edges.push(r);
    byTarget.set(r.to, entry);
  }
  return [...byTarget.values()];
}

/**
 * One thread: a lapidary header over a list of target rows. Each row names the
 * linked target once, then stacks its edges — each a direction glyph, the
 * edge's label (or humanized type), the raw relation as a quiet kicker, and the
 * edge's claim statements with their provenance/certainty badges.
 */
function ThreadSection({
  header,
  targets,
  graph,
}: {
  header: string;
  targets: MergedTarget[];
  graph: Graph;
}) {
  return (
    <section>
      <h3 className="eyebrow mb-3 text-foreground/55">{header}</h3>
      <ul className="space-y-5">
        {targets.map((t) => (
          <li key={t.to}>
            <div className="font-prose text-[1.0625rem] leading-relaxed text-foreground">
              <EntityLink id={t.to} name={t.toName} graph={graph} />
            </div>
            <ul className="mt-1 space-y-2">
              {t.edges.map((r, i) => (
                <li key={`${r.direction}-${r.type}-${i}`}>
                  <p className="font-prose text-sm leading-relaxed text-foreground/70">
                    <span className="mr-1.5 text-foreground/40" aria-hidden>
                      {arrow(r.direction)}
                    </span>
                    {r.label ?? humanize(r.type)}
                    <span className="eyebrow ml-2 align-middle text-foreground/45">{r.type}</span>
                  </p>
                  {r.claims.length > 0 && (
                    <ul className="mt-1 space-y-2 border-l border-[var(--limestone-line)] pl-3">
                      {r.claims.map((c, j) => (
                        <li
                          key={c.id ?? j}
                          className="font-prose text-sm leading-relaxed text-foreground/75"
                        >
                          <span>{c.statement}</span>{" "}
                          <ClaimBadge
                            provenance={c.provenance}
                            certainty={c.certainty}
                            assertedBy={c.assertedBy}
                            assertedByName={c.assertedByName}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * The DERIVED "Appears alongside" section — computed co-occurrences, held apart
 * from the authored threads. Second-class by design: quieter color, NO claim
 * badges, and every row carries the "in <where>" gloss that keeps it honest.
 */
function AppearsAlongside({ derived, graph }: { derived: DerivedConnection[]; graph: Graph }) {
  return (
    <section data-appears-alongside>
      <h3 className="eyebrow mb-3 text-foreground/45">Appears alongside</h3>
      <ul className="space-y-2">
        {derived.map((d) => (
          <li
            key={`${d.id}-${d.via.kind}-${d.via.id}`}
            data-derived-row
            className="font-prose text-sm leading-relaxed text-foreground/55"
          >
            <EntityLink id={d.id} name={d.name} graph={graph} />
            <span className="ml-1.5 text-foreground/40">{d.gloss}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Connections rendered as grouped, readable threads. Relationships are bucketed
 * by a node-kind-aware header (deity ties become worship-aware — see
 * {@link threadHeaderFor}), and within each thread merged to one row per target
 * entity so a person cited by several edges appears once, with those edges (and
 * their claims) stacked beneath. Derived co-occurrences follow in a muted,
 * badge-free "Appears alongside" section. Empty sections are omitted entirely.
 */
export function RelationshipList({
  relationships,
  graph,
  subjectType,
  derived = [],
}: {
  relationships: ProfileRelationship[];
  graph: Graph;
  /** The entity type of the profile these edges belong to (deity-label aware). */
  subjectType?: string;
  /** Derived "Appears alongside" co-occurrences (muted, no claim badges). */
  derived?: DerivedConnection[];
}) {
  if (relationships.length === 0 && derived.length === 0) return null;

  // Bucket every relationship under its node-kind-aware header.
  const byHeader = new Map<string, ProfileRelationship[]>();
  for (const r of relationships) {
    const otherType = graph.get(r.to)?.entity.type;
    const header = threadHeaderFor(r.type, { subjectType, otherType });
    const list = byHeader.get(header) ?? [];
    list.push(r);
    byHeader.set(header, list);
  }

  const sections = HEADER_ORDER.flatMap((header) => {
    const rels = byHeader.get(header);
    return rels && rels.length > 0 ? [{ header, rels }] : [];
  });

  return (
    <div className="space-y-8">
      {sections.map((s) => (
        <ThreadSection
          key={s.header}
          header={s.header}
          targets={mergeByTarget(s.rels)}
          graph={graph}
        />
      ))}
      {derived.length > 0 && <AppearsAlongside derived={derived} graph={graph} />}
    </div>
  );
}
