import type { KnowledgeBase, LoadedEntity } from "./content";
import type { Relationship, EntityType, Kinship } from "./schema";

export interface Neighbor { rel: Relationship; entity: LoadedEntity; direction: "out" | "in"; }

/**
 * The source that justifies a DERIVED (computed, non-authored) connection:
 * an event both entities participate in, a story they share a cast in, or the
 * lane (people) an event belongs to. `title` is the human name of that source.
 */
export interface DerivedVia { kind: "event" | "story" | "lane"; id: string; title: string; }

/**
 * A computed co-occurrence neighbor — NOT an authored relationship. Second-class
 * by design: it carries no claims and is always explained by its {@link
 * DerivedVia} ("appears together in …"). Never exported to RDF.
 */
export interface DerivedNeighbor { entity: LoadedEntity; via: DerivedVia; }

/** Immediate family split of an entity's descent kinship edges. */
export interface Kin { parents: LoadedEntity[]; children: LoadedEntity[]; siblings: LoadedEntity[]; }

export interface Graph {
  get(id: string): LoadedEntity | undefined;
  byType(type: EntityType): LoadedEntity[];
  neighbors(id: string): Neighbor[];
  lanes(): LoadedEntity[];
  eventsInLane(peopleId: string): LoadedEntity[];
  /**
   * Computed editorial importance:
   * `(prominence ?? 0) * 100 + degree * 2 + storyCastCount`, where `degree`
   * counts unique neighbor ids in both directions and `storyCastCount` counts
   * stories whose cast includes the id. Deterministic, cheap, memoized.
   */
  importanceOf(id: string): number;
  /** `byType(type)` sorted by `importanceOf` desc, then name asc. */
  byTypeRanked(type: EntityType): LoadedEntity[];
  /**
   * Immediate family from `descent` edges carrying `kinship`, in both
   * directions (incoming edges inverted via {@link INVERT_KINSHIP}).
   * `ancestor`/`descendant` are excluded (not immediate family).
   */
  kin(id: string): Kin;
  /**
   * Computed co-occurrence neighbors — the "connection floor" that keeps
   * sparsely-authored entities from being islands. Three sources:
   *  (a) EVENT  — co-participants of the same event;
   *  (b) STORY  — co-cast of the same story;
   *  (c) LANE   — a person ↔ the people whose lane an event belongs to
   *               (symmetric: the people gains its lane's participant persons).
   * Each carries a {@link DerivedVia}. Pairs already joined by an AUTHORED
   * relationship are excluded (authored always wins). Deterministic order:
   * target importance desc, then target name, then via kind, then via id. One
   * entry per (target, via) — the same target reached two ways keeps both vias.
   */
  derivedNeighbors(id: string): DerivedNeighbor[];
}

/**
 * Rendered inverse of a kinship qualifier — the role of the DECLARING entity as
 * seen from the `to` entity. father/mother invert to the ungendered "child";
 * son/daughter invert to "parent"; sibling is symmetric; ancestor/descendant
 * invert to each other (and are excluded from the immediate-family strip).
 */
export const INVERT_KINSHIP: Record<Kinship, Kinship | "child" | "parent"> = {
  father: "child",
  mother: "child",
  son: "parent",
  daughter: "parent",
  sibling: "sibling",
  ancestor: "descendant",
  descendant: "ancestor",
};

/**
 * Bucket a role (a `Kinship` value or an inverted "child"/"parent") into the
 * immediate-family slot it belongs to, or `null` when it is not immediate
 * family (ancestor/descendant).
 */
function familyBucket(role: Kinship | "child" | "parent"): keyof Kin | null {
  if (role === "father" || role === "mother" || role === "parent") return "parents";
  if (role === "son" || role === "daughter" || role === "child") return "children";
  if (role === "sibling") return "siblings";
  return null; // ancestor / descendant
}

function eventFrom(e: LoadedEntity): number {
  return e.entity.type === "event" ? e.entity.date.default.from : 0;
}

export function buildGraph(kb: KnowledgeBase): Graph {
  const all = [...kb.entities.values()];

  // Precompute incoming edges: target id -> {rel, from-entity}[]
  const incoming = new Map<string, { rel: Relationship; source: LoadedEntity }[]>();
  for (const le of all) {
    for (const rel of le.entity.relationships) {
      const list = incoming.get(rel.to) ?? [];
      list.push({ rel, source: le });
      incoming.set(rel.to, list);
    }
  }

  // Precompute how many stories cast each entity id.
  const storyCastCount = new Map<string, number>();
  for (const ls of kb.stories.values()) {
    for (const member of ls.story.cast) {
      storyCastCount.set(member.entity, (storyCastCount.get(member.entity) ?? 0) + 1);
    }
  }

  const neighbors = (id: string): Neighbor[] => {
    const self = kb.entities.get(id);
    const out: Neighbor[] = [];
    if (self) {
      for (const rel of self.entity.relationships) {
        const target = kb.entities.get(rel.to);
        if (target) out.push({ rel, entity: target, direction: "out" });
      }
    }
    for (const { rel, source } of incoming.get(id) ?? []) {
      out.push({ rel, entity: source, direction: "in" });
    }
    return out;
  };

  const importanceMemo = new Map<string, number>();
  const importanceOf = (id: string): number => {
    const cached = importanceMemo.get(id);
    if (cached !== undefined) return cached;
    const entity = kb.entities.get(id)?.entity;
    const prominence = entity?.prominence ?? 0;
    const degree = new Set(neighbors(id).map((n) => n.entity.entity.id)).size;
    const score = prominence * 100 + degree * 2 + (storyCastCount.get(id) ?? 0);
    importanceMemo.set(id, score);
    return score;
  };

  const nameOf = (id: string): string => kb.entities.get(id)?.entity.name ?? id;

  const derivedNeighbors = (id: string): DerivedNeighbor[] => {
    const self = kb.entities.get(id);
    if (!self) return [];

    // Authored neighbors always win: never derive a pair already authored.
    const authored = new Set(neighbors(id).map((n) => n.entity.entity.id));

    // Collect one (targetId, via) per distinct co-occurrence, deduped by the
    // triple target+kind+viaId so a repeated participant list can't double-count.
    const seen = new Set<string>();
    const raw: { targetId: string; via: DerivedVia }[] = [];
    const add = (targetId: string, via: DerivedVia) => {
      if (targetId === id || authored.has(targetId)) return;
      if (!kb.entities.get(targetId)) return;
      const key = `${targetId}|${via.kind}|${via.id}`;
      if (seen.has(key)) return;
      seen.add(key);
      raw.push({ targetId, via });
    };

    for (const le of all) {
      const ev = le.entity;
      if (ev.type !== "event") continue;
      const laneVia: DerivedVia = { kind: "lane", id: ev.lane, title: nameOf(ev.lane) };
      if (ev.participants.includes(id)) {
        // (a) co-participants of this event.
        const eventVia: DerivedVia = { kind: "event", id: ev.id, title: ev.name };
        for (const pid of ev.participants) add(pid, eventVia);
        // (c) the lane (people) this event belongs to.
        add(ev.lane, laneVia);
      }
      // (c) symmetric: a people gains the persons in its lane's events.
      if (ev.lane === id) {
        for (const pid of ev.participants) {
          if (kb.entities.get(pid)?.entity.type === "person") add(pid, laneVia);
        }
      }
    }

    // (b) co-cast of a shared story.
    for (const ls of kb.stories.values()) {
      const cast = ls.story.cast.map((c) => c.entity);
      if (!cast.includes(id)) continue;
      const storyVia: DerivedVia = { kind: "story", id: ls.story.id, title: ls.story.title };
      for (const cid of cast) add(cid, storyVia);
    }

    const kindRank: Record<DerivedVia["kind"], number> = { event: 0, story: 1, lane: 2 };
    return raw
      .map((r) => ({ entity: kb.entities.get(r.targetId)!, via: r.via }))
      .sort(
        (a, b) =>
          importanceOf(b.entity.entity.id) - importanceOf(a.entity.entity.id) ||
          a.entity.entity.name.localeCompare(b.entity.entity.name) ||
          kindRank[a.via.kind] - kindRank[b.via.kind] ||
          a.via.id.localeCompare(b.via.id),
      );
  };

  return {
    get: (id) => kb.entities.get(id),
    byType: (type) => all.filter((le) => le.entity.type === type),
    neighbors,
    importanceOf,
    derivedNeighbors,
    byTypeRanked(type) {
      return all
        .filter((le) => le.entity.type === type)
        .sort(
          (a, b) =>
            importanceOf(b.entity.id) - importanceOf(a.entity.id) ||
            a.entity.name.localeCompare(b.entity.name),
        );
    },
    kin(id) {
      const result: Kin = { parents: [], children: [], siblings: [] };
      const seen = new Set<string>();
      const push = (bucket: keyof Kin, le: LoadedEntity) => {
        const key = `${bucket}:${le.entity.id}`;
        if (seen.has(key)) return;
        seen.add(key);
        result[bucket].push(le);
      };
      for (const n of neighbors(id)) {
        if (n.rel.type !== "descent" || !n.rel.kinship) continue;
        // Outgoing: `to` (the neighbor) is the declaring entity's <kinship>.
        // Incoming: invert — the neighbor's role relative to `id` is the
        // inverse of the kinship it declared toward `id`.
        const role =
          n.direction === "out" ? n.rel.kinship : INVERT_KINSHIP[n.rel.kinship];
        const bucket = familyBucket(role);
        if (bucket) push(bucket, n.entity);
      }
      return result;
    },
    lanes: () =>
      all.filter((le) => le.entity.type === "people")
         .sort((a, b) => a.entity.name.localeCompare(b.entity.name)),
    eventsInLane: (peopleId) =>
      all.filter((le) => le.entity.type === "event" && le.entity.lane === peopleId)
         .sort((a, b) => eventFrom(a) - eventFrom(b)),
  };
}
