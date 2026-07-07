import type { Graph } from "@/lib/graph";
import type { EntityType } from "@/lib/schema";

const ROUTE: Record<EntityType, string> = {
  person: "people", people: "peoples", place: "places", event: "events",
};

export function EntityLink({ id, graph }: { id: string; graph: Graph }) {
  const le = graph.get(id);
  if (!le) return <span className="text-red-600">{id}</span>;
  return <a className="underline underline-offset-2" href={`/${ROUTE[le.entity.type]}/${id}`}>{le.entity.name}</a>;
}
