import type { Graph } from "@/lib/graph";
import type { ProfileRelationship } from "@/lib/projections/types";
import { ClaimBadge } from "./ClaimBadge";
import { EntityLink } from "./EntityLink";

export function RelationshipList({
  relationships,
  graph,
}: {
  relationships: ProfileRelationship[];
  graph: Graph;
}) {
  if (relationships.length === 0) return null;
  const byType = new Map<string, ProfileRelationship[]>();
  for (const r of relationships) {
    const list = byType.get(r.type) ?? [];
    list.push(r);
    byType.set(r.type, list);
  }
  return (
    <div className="space-y-3">
      {[...byType.entries()].map(([type, rs]) => (
        <div key={type}>
          <span className="text-xs font-semibold uppercase text-muted-foreground">{type}</span>
          <ul className="ml-2 list-disc pl-4 space-y-1">
            {rs.map((r, i) => (
              <li key={`${r.direction}-${r.to}-${i}`}>
                <span className="mr-1 text-muted-foreground" aria-hidden>
                  {r.direction === "out" ? "→" : "←"}
                </span>
                <EntityLink id={r.to} name={r.toName} graph={graph} />
                {r.label && <span className="text-muted-foreground"> — {r.label}</span>}
                {r.claims.length > 0 && (
                  <span className="ml-2 inline-flex flex-wrap gap-1">
                    {r.claims.map((c, j) => (
                      <ClaimBadge
                        key={c.id ?? j}
                        provenance={c.provenance}
                        certainty={c.certainty}
                        assertedBy={c.assertedBy}
                        assertedByName={c.assertedByName}
                      />
                    ))}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
