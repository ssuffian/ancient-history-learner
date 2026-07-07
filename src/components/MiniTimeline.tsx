import type { Graph } from "@/lib/graph";
import type { Profile } from "@/lib/projections/types";
import { formatYear } from "@/lib/format";
import { EntityLink } from "./EntityLink";

/** Compact strip of events this entity participates in (or, for a place, hosts), ascending by start year. */
export function MiniTimeline({
  items,
  graph,
}: {
  items: Profile["miniTimeline"];
  graph: Graph;
}) {
  if (items.length === 0) return null;
  return (
    <ol className="flex flex-wrap gap-2 text-sm">
      {items.map((it) => (
        <li
          key={it.id}
          className="rounded-full border border-zinc-200 dark:border-zinc-700 px-3 py-1"
        >
          <EntityLink id={it.id} name={it.name} graph={graph} />
          <span className="ml-1 text-xs text-muted-foreground">
            ({formatYear(it.from)}–{formatYear(it.to)})
          </span>
        </li>
      ))}
    </ol>
  );
}
