import type { Neighbor } from "@/lib/graph";
import type { Graph } from "@/lib/graph";
import { EntityLink } from "./EntityLink";

export function RelationshipList({ neighbors, graph }: { neighbors: Neighbor[]; graph: Graph }) {
  if (neighbors.length === 0) return null;
  const byType = new Map<string, Neighbor[]>();
  for (const n of neighbors) {
    const list = byType.get(n.rel.type) ?? [];
    list.push(n);
    byType.set(n.rel.type, list);
  }
  return (
    <div className="space-y-2">
      {[...byType.entries()].map(([type, ns]) => (
        <div key={type}>
          <span className="text-xs font-semibold uppercase text-zinc-500">{type}</span>
          <ul className="ml-2 list-disc pl-4">
            {ns.map((n, i) => (
              <li key={i}>
                <EntityLink id={n.entity.entity.id} graph={graph} />
                {n.rel.label && <span className="text-zinc-500"> — {n.rel.label}</span>}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
