import type { KnowledgeBase, LoadedEntity } from "./content";
import type { Relationship, EntityType, Kinship } from "./schema";

export interface Neighbor { rel: Relationship; entity: LoadedEntity; direction: "out" | "in"; }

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

  return {
    get: (id) => kb.entities.get(id),
    byType: (type) => all.filter((le) => le.entity.type === type),
    neighbors,
    importanceOf,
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
