import type { Graph } from "@/lib/graph";
import type { ProfileRelationship } from "@/lib/projections/types";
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
 * Connections rendered as grouped, readable threads. Relationships are bucketed
 * by thread (fixed order), and within each thread merged to one row per target
 * entity so a person cited by several edges appears once, with those edges (and
 * their claims) stacked beneath. Empty threads are omitted entirely.
 */
export function RelationshipList({
  relationships,
  graph,
}: {
  relationships: ProfileRelationship[];
  graph: Graph;
}) {
  if (relationships.length === 0) return null;

  const buckets: ProfileRelationship[][] = THREADS.map(() => []);
  const other: ProfileRelationship[] = [];
  for (const r of relationships) {
    const idx = TYPE_TO_THREAD.get(r.type);
    if (idx === undefined) other.push(r);
    else buckets[idx].push(r);
  }

  const sections = THREADS.map((t, i) => ({ header: t.header, rels: buckets[i] }))
    .concat(other.length > 0 ? [{ header: OTHER_HEADER, rels: other }] : [])
    .filter((s) => s.rels.length > 0);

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
    </div>
  );
}
