import type { Graph } from "@/lib/graph";
import type { Profile } from "@/lib/projections/types";
import { EntityLink } from "./EntityLink";
import { YearChip } from "./YearChip";

/**
 * Mini-timeline: the events this entity participates in (or, for a place,
 * hosts), ascending by start year. Each row pairs a meanwhile-portal
 * {@link YearChip} (linking `/timeline?at=<from>`) with the event name link.
 */
export function MiniTimeline({
  items,
  graph,
}: {
  items: Profile["miniTimeline"];
  graph: Graph;
}) {
  if (items.length === 0) return null;
  return (
    <ol className="space-y-2.5">
      {items.map((it) => (
        <li key={it.id} className="flex items-baseline gap-2.5">
          <YearChip year={it.from} href className="shrink-0" />
          <span className="font-prose text-sm leading-snug">
            <EntityLink id={it.id} name={it.name} graph={graph} />
          </span>
        </li>
      ))}
    </ol>
  );
}
