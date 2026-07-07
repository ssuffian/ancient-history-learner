import type { KnowledgeBase, LoadedEntity } from "./content";
import type { Relationship, EntityType } from "./schema";

export interface Neighbor { rel: Relationship; entity: LoadedEntity; direction: "out" | "in"; }
export interface Graph {
  get(id: string): LoadedEntity | undefined;
  byType(type: EntityType): LoadedEntity[];
  neighbors(id: string): Neighbor[];
  lanes(): LoadedEntity[];
  eventsInLane(peopleId: string): LoadedEntity[];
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

  return {
    get: (id) => kb.entities.get(id),
    byType: (type) => all.filter((le) => le.entity.type === type),
    neighbors(id) {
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
    },
    lanes: () =>
      all.filter((le) => le.entity.type === "people")
         .sort((a, b) => a.entity.name.localeCompare(b.entity.name)),
    eventsInLane: (peopleId) =>
      all.filter((le) => le.entity.type === "event" && le.entity.lane === peopleId)
         .sort((a, b) => eventFrom(a) - eventFrom(b)),
  };
}
