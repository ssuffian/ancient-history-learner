import type { Graph } from "@/lib/graph";
import type { ProfileRelationship } from "@/lib/projections/types";
import { ClaimBadge } from "./ClaimBadge";
import { EntityLink } from "./EntityLink";

/** A raw relationship enum ("successor-of") read as words ("successor of"). */
function humanize(type: string): string {
  return type.replace(/[-_]+/g, " ");
}

/** Direction glyph: outbound "→", inbound "←" (mutual/unknown falls back to "↔"). */
function arrow(direction: ProfileRelationship["direction"]): string {
  if (direction === "out") return "→";
  if (direction === "in") return "←";
  return "↔";
}

/**
 * Connections rendered as readable sentences rather than tag rows: a direction
 * glyph, the linked target name, and the edge's label (or the humanized type),
 * with the raw relation kept as a quiet lapidary kicker. Each edge's claim
 * statements sit beneath in small Spectral, their provenance/certainty badges
 * compact after the text.
 */
export function RelationshipList({
  relationships,
  graph,
}: {
  relationships: ProfileRelationship[];
  graph: Graph;
}) {
  if (relationships.length === 0) return null;
  return (
    <ul className="space-y-5">
      {relationships.map((r, i) => (
        <li key={`${r.direction}-${r.to}-${r.type}-${i}`}>
          <p className="font-prose text-[1.0625rem] leading-relaxed text-foreground">
            <span className="mr-1.5 text-foreground/40" aria-hidden>
              {arrow(r.direction)}
            </span>
            <EntityLink id={r.to} name={r.toName} graph={graph} />
            <span className="text-foreground/70"> — {r.label ?? humanize(r.type)}</span>
            <span className="eyebrow ml-2 align-middle text-foreground/45">{r.type}</span>
          </p>
          {r.claims.length > 0 && (
            <ul className="mt-2 space-y-2 border-l border-[var(--limestone-line)] pl-3">
              {r.claims.map((c, j) => (
                <li key={c.id ?? j} className="font-prose text-sm leading-relaxed text-foreground/75">
                  <span>{c.statement}</span>{" "}
                  <ClaimBadge
                    provenance={c.provenance}
                    certainty={c.certainty}
                    assertedBy={c.assertedBy}
                    assertedByName={c.assertedByName}
                  />
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}
