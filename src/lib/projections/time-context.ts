/**
 * PURE. Time-context resolution for a single entity: its active span, primary
 * era, deltas to a handful of FIXED historical anchors, and its most important
 * contemporaries. This is the engine behind the profile "time strip" — the one
 * quiet line that answers questions like "how long before Jesus was Judah
 * Maccabee?" that the raw profile never spelled out.
 *
 * No I/O, no RDF: KnowledgeBase + Graph in, plain JSON out. Deterministic.
 * `computeEraMembership` is imported READ-ONLY from ./build.
 */
import type { KnowledgeBase } from "../content";
import type { Graph } from "../graph";
import { computeEraMembership, type EraMembership, type EraMembershipSets } from "./build";
import type { EraRef } from "./types";

export interface TimeSpan {
  from: number;
  to: number;
}

/** One resolved delta from an entity's midpoint to a fixed anchor. */
export interface AnchorDelta {
  /** The anchor entity/era id (e.g. "crucifixion-of-jesus"). */
  id: string;
  /** Short human label used in prose (e.g. "Jesus", "the fall of Jerusalem"). */
  label: string;
  /** Which side of the anchor the entity sits on. */
  direction: "before" | "after" | "around";
  /** Absolute distance, rounded to the nearest decade (0 when contemporaneous). */
  years: number;
  /** Ready-to-render phrase, e.g. "~160 years before Jesus". */
  deltaText: string;
}

/** A contemporary entity — a person whose span overlaps and who is not family. */
export interface ContemporaryRef {
  id: string;
  name: string;
}

export interface TimeContext {
  span: TimeSpan;
  /** Representative single year (span midpoint); the timeline CTA links here. */
  midpoint: number;
  /** Primary era membership (lowest `order`), when the entity belongs to one. */
  era?: EraRef;
  /** The 2 nearest non-self anchors, nearest first. */
  anchors: AnchorDelta[];
  /** Up to 3 contemporaries, most important first. */
  contemporaries: ContemporaryRef[];
}

/**
 * Fixed reference points, in the order the review named them. Resolved against
 * the REAL KB at build time; a spec whose id is absent is skipped gracefully.
 * `label` is the short noun phrase used in the delta prose.
 */
interface AnchorSpec {
  kind: "era" | "event";
  id: string;
  label: string;
  /**
   * Overrides the resolved span midpoint as the reference year. The id must
   * still resolve in the KB (so a trimmed corpus skips the anchor cleanly).
   */
  referenceYear?: number;
}
const ANCHOR_SPECS: AnchorSpec[] = [
  { kind: "era", id: "egypt-and-exodus", label: "the Exodus" },
  { kind: "event", id: "fall-of-jerusalem-586", label: "the fall of Jerusalem" },
  { kind: "event", id: "maccabean-revolt", label: "the Maccabean revolt" },
  // "N years before Jesus" must read as before his LIFETIME, not before the
  // crucifixion — so the reference year is the traditional birth (under Herod,
  // who died 4 BCE), not the crucifixion event's own midpoint.
  { kind: "event", id: "crucifixion-of-jesus", label: "Jesus", referenceYear: -4 },
];

function midpointOf(span: TimeSpan): number {
  return Math.round((span.from + span.to) / 2);
}

/**
 * The active span of an entity taken from EVENT participation: the union of the
 * default date ranges of every event the entity takes part in (as participant,
 * lane, or place) — and, for an event itself, its own range. Null when no such
 * event exists.
 */
function spanFromEvents(graph: Graph, id: string): TimeSpan | null {
  let from = Infinity;
  let to = -Infinity;
  for (const le of graph.byType("event")) {
    const ev = le.entity;
    if (ev.type !== "event") continue;
    const involved =
      ev.id === id ||
      ev.participants.includes(id) ||
      ev.lane === id ||
      ev.place === id;
    if (!involved) continue;
    if (ev.date.default.from < from) from = ev.date.default.from;
    if (ev.date.default.to > to) to = ev.date.default.to;
  }
  if (from === Infinity) return null;
  return { from, to };
}

/** Whether an id appears in any of an era's membership sets. */
function belongsTo(sets: EraMembershipSets, id: string): boolean {
  return (
    sets.events.has(id) ||
    sets.people.has(id) ||
    sets.peoples.has(id) ||
    sets.places.has(id) ||
    sets.stories.has(id)
  );
}

/**
 * Fallback span from ERA membership: the union of the from/to of every era the
 * entity is a member of. Used for dateless-but-era-tagged entities. Null when
 * the entity belongs to no era.
 */
function spanFromEras(kb: KnowledgeBase, membership: EraMembership, id: string): TimeSpan | null {
  let from = Infinity;
  let to = -Infinity;
  for (const le of kb.eras.values()) {
    const sets = membership.get(le.era.id);
    if (!sets || !belongsTo(sets, id)) continue;
    if (le.era.from < from) from = le.era.from;
    if (le.era.to > to) to = le.era.to;
  }
  if (from === Infinity) return null;
  return { from, to };
}

/** Prefer event-participation dates; fall back to era membership. */
function spanOf(
  kb: KnowledgeBase,
  graph: Graph,
  membership: EraMembership,
  id: string,
): TimeSpan | null {
  return spanFromEvents(graph, id) ?? spanFromEras(kb, membership, id);
}

/** The representative year of an anchor spec (span midpoint), or null if absent. */
function anchorYear(kb: KnowledgeBase, graph: Graph, spec: AnchorSpec): number | null {
  if (spec.kind === "era") {
    const le = kb.eras.get(spec.id);
    if (!le) return null;
    return spec.referenceYear ?? midpointOf({ from: le.era.from, to: le.era.to });
  }
  const le = graph.get(spec.id);
  if (!le || le.entity.type !== "event") return null;
  return spec.referenceYear ?? midpointOf(le.entity.date.default);
}

/** Build the delta phrase from an entity midpoint to an anchor year. */
function anchorDelta(spec: AnchorSpec, anchorYr: number, midpoint: number): AnchorDelta {
  const diff = midpoint - anchorYr;
  const years = Math.round(Math.abs(diff) / 10) * 10;
  if (years === 0) {
    return {
      id: spec.id,
      label: spec.label,
      direction: "around",
      years: 0,
      deltaText: `around the time of ${spec.label}`,
    };
  }
  const direction: "before" | "after" = diff < 0 ? "before" : "after";
  return {
    id: spec.id,
    label: spec.label,
    direction,
    years,
    deltaText: `~${years} years ${direction} ${spec.label}`,
  };
}

/**
 * PURE. Resolve the full time-context for `id`, or null when the entity has no
 * resolvable dates (no event participation and no era membership) — TimeStrip
 * renders nothing in that case, so we never invent precision.
 *
 * Anchors: for each FIXED reference point present in the KB (and not the entity
 * itself), compute the year-delta from the entity's span midpoint; keep the 2
 * nearest, nearest first (ties broken by the canonical spec order).
 *
 * Contemporaries: persons (excluding self and immediate family) whose spans
 * overlap this entity's span, ranked by editorial importance, top 3.
 */
export function timeContext(kb: KnowledgeBase, graph: Graph, id: string): TimeContext | null {
  const membership = computeEraMembership(kb, graph);
  const span = spanOf(kb, graph, membership, id);
  if (!span) return null;
  const midpoint = midpointOf(span);

  // Primary era: lowest-`order` era the entity belongs to.
  const era: EraRef | undefined = [...kb.eras.values()]
    .map((le) => le.era)
    .filter((e) => {
      const sets = membership.get(e.id);
      return sets ? belongsTo(sets, id) : false;
    })
    .sort((a, b) => a.order - b.order)
    .map((e) => ({ id: e.id, title: e.title, dating: e.dating }))[0];

  // Anchors: nearest 2 non-self reference points that resolve in this KB.
  const anchors: AnchorDelta[] = ANCHOR_SPECS.map((spec, order) => {
    if (spec.id === id) return null;
    const yr = anchorYear(kb, graph, spec);
    if (yr === null) return null;
    return { order, dist: Math.abs(midpoint - yr), delta: anchorDelta(spec, yr, midpoint) };
  })
    .filter((a): a is NonNullable<typeof a> => a !== null)
    .sort((a, b) => a.dist - b.dist || a.order - b.order)
    .slice(0, 2)
    .map((a) => a.delta);

  // Contemporaries: overlapping persons, minus self and immediate family.
  const kin = graph.kin(id);
  const family = new Set(
    [...kin.parents, ...kin.children, ...kin.siblings].map((le) => le.entity.id),
  );
  const contemporaries: ContemporaryRef[] = [...kb.entities.values()]
    .flatMap((le) => {
      const ent = le.entity;
      if (ent.type !== "person") return [];
      if (ent.id === id || family.has(ent.id)) return [];
      const s = spanOf(kb, graph, membership, ent.id);
      if (!s || s.from > span.to || s.to < span.from) return [];
      return [{ id: ent.id, name: ent.name, importance: graph.importanceOf(ent.id) }];
    })
    .sort((a, b) => b.importance - a.importance || a.id.localeCompare(b.id))
    .slice(0, 3)
    .map((c) => ({ id: c.id, name: c.name }));

  return { span, midpoint, era, anchors, contemporaries };
}
