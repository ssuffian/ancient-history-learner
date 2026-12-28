/**
 * The "peek" projection: a compact mini-profile served as `/peek/<id>.json` and
 * rendered inside the PeekDrawer. Pure (KnowledgeBase + Graph in, plain JSON
 * out), deterministic, and works for every entity type — person, people,
 * place, event, and deity.
 */
import type { KnowledgeBase } from "../content";
import type { Graph } from "../graph";
import { hrefFor } from "../routes";
import { computeEraMembership, derivedGloss } from "./build";

export interface PeekConnection {
  id: string;
  name: string;
  gloss: string;
  /** True when this connection is a DERIVED co-occurrence, not an authored tie. */
  derived?: boolean;
}
export interface Peek {
  id: string;
  href: string;
  name: string;
  tagline?: string;
  type: string;
  eraChips: { id: string; title: string }[];
  /** Up to 3 neighbours, one per target entity, ranked by importance. */
  topConnections: PeekConnection[];
  /** Up to 3 stories this entity appears in. */
  stories: { id: string; title: string }[];
  summary: string;
}

/** A raw relationship enum ("tribal-membership") read as words. */
function humanize(type: string): string {
  return type.replace(/[-_]+/g, " ");
}

/**
 * Build the peek mini-profile for `id`, or `null` when no such entity exists.
 * `topConnections` dedupes multi-edges by target and ranks by
 * `graph.importanceOf` of the target (ties broken by name); `stories` are the
 * entity's narrative appearances, both capped at 3.
 */
export function buildPeek(kb: KnowledgeBase, graph: Graph, id: string): Peek | null {
  const le = graph.get(id);
  if (!le) return null;
  const entity = le.entity;

  // Top connections: one entry per neighbour target (first edge wins the gloss),
  // ranked by the target's importance, then name.
  const byTarget = new Map<string, PeekConnection>();
  for (const n of graph.neighbors(id)) {
    const tid = n.entity.entity.id;
    if (byTarget.has(tid)) continue;
    byTarget.set(tid, {
      id: tid,
      name: n.entity.entity.name,
      gloss: n.rel.label ?? humanize(n.rel.type),
    });
  }
  const topConnections = [...byTarget.values()]
    .sort(
      (a, b) =>
        graph.importanceOf(b.id) - graph.importanceOf(a.id) || a.name.localeCompare(b.name),
    )
    .slice(0, 3);

  // Backfill from derived co-occurrences when authored ties are thin (< 3), so
  // no peek looks like a dead end. Derived rows are flagged and glossed by where
  // the two entities appear together — never dressed up as authored ties.
  if (topConnections.length < 3) {
    const present = new Set(topConnections.map((c) => c.id));
    for (const d of graph.derivedNeighbors(id)) {
      const tid = d.entity.entity.id;
      if (present.has(tid)) continue;
      present.add(tid);
      topConnections.push({
        id: tid,
        name: d.entity.entity.name,
        gloss: derivedGloss(d.via),
        derived: true,
      });
      if (topConnections.length >= 3) break;
    }
  }

  // Stories whose cast includes this entity, sorted by title, capped at 3.
  const stories = [...kb.stories.values()]
    .filter((ls) => ls.story.cast.some((c) => c.entity === id))
    .map((ls) => ({ id: ls.story.id, title: ls.story.title }))
    .sort((a, b) => a.title.localeCompare(b.title))
    .slice(0, 3);

  // Eras this entity belongs to (computed membership), sorted by era `order`.
  const membership = computeEraMembership(kb, graph);
  const eraChips = [...kb.eras.values()]
    .map((l) => l.era)
    .filter((era) => {
      const sets = membership.get(era.id);
      if (!sets) return false;
      return (
        sets.events.has(id) ||
        sets.people.has(id) ||
        sets.peoples.has(id) ||
        sets.places.has(id) ||
        sets.stories.has(id)
      );
    })
    .sort((a, b) => a.order - b.order)
    .map((era) => ({ id: era.id, title: era.title }));

  return {
    id: entity.id,
    href: hrefFor(entity.type, entity.id),
    name: entity.name,
    tagline: entity.tagline,
    type: entity.type,
    eraChips,
    topConnections,
    stories,
    summary: entity.summary,
  };
}
