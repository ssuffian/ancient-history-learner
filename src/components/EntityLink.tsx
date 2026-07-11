import type { Graph } from "@/lib/graph";
import { ROUTE, hrefFor } from "@/lib/routes";
import { PeekLink } from "./PeekLink";

// Re-exported for the many callers that still import ROUTE from here.
export { ROUTE };

/**
 * Link to an entity's profile. Resolves the target's route and label on the
 * server (so it stays a plain, crawlable `<a href>`), then hands off to the
 * client {@link PeekLink}, which intercepts a plain left-click to open the
 * peek drawer while leaving modified/middle-click and keyboard activation to
 * navigate normally. With no JS it is just the anchor.
 *
 * `name`, when given (e.g. a `ProfileRelationship.toName`), is used as the
 * label so callers don't need a second graph lookup; the route is still
 * resolved via `graph` since the target's type determines its section.
 */
export function EntityLink({ id, name, graph }: { id: string; name?: string; graph: Graph }) {
  const le = graph.get(id);
  const label = name ?? le?.entity.name ?? id;
  if (!le) return <span className="text-muted-foreground">{label}</span>;
  return <PeekLink id={id} href={hrefFor(le.entity.type, id)} label={label} />;
}
