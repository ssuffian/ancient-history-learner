import type { Graph } from "@/lib/graph";
import type { EntityType } from "@/lib/schema";

export const ROUTE: Record<EntityType, string> = {
  person: "people", people: "peoples", place: "places", event: "events", deity: "deities",
};

/**
 * Link to an entity's profile route. `name`, when given (e.g. from a
 * `ProfileRelationship.toName`), is used as the label so callers don't need
 * a second graph lookup; the route is still resolved via `graph` since the
 * target's entity type determines which section it lives under.
 */
export function EntityLink({ id, name, graph }: { id: string; name?: string; graph: Graph }) {
  const le = graph.get(id);
  const label = name ?? le?.entity.name ?? id;
  if (!le) return <span className="text-muted-foreground">{label}</span>;
  return (
    <a className="underline underline-offset-2" href={`/${ROUTE[le.entity.type]}/${id}`}>
      {label}
    </a>
  );
}
