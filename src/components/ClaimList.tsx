import type { ProfileClaim } from "@/lib/projections/types";
import { ClaimBadge } from "./ClaimBadge";

export function ClaimList({ claims }: { claims: ProfileClaim[] }) {
  if (claims.length === 0) return null;
  return (
    <ul className="space-y-3">
      {claims.map((c, i) => (
        <li key={c.id ?? i} className="border-l-2 border-zinc-200 dark:border-zinc-700 pl-3">
          <div className="flex flex-wrap items-center gap-2">
            <span>{c.statement}</span>
            <ClaimBadge
              provenance={c.provenance}
              certainty={c.certainty}
              assertedBy={c.assertedBy}
              assertedByName={c.assertedByName}
            />
            {c.tradition && (
              <span className="text-xs text-muted-foreground">({c.tradition})</span>
            )}
          </div>
          {c.citations.length > 0 && (
            <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
              {c.citations.map((cite) => (
                <li key={cite.sourceId}>
                  {cite.url ? (
                    <a className="underline underline-offset-2" href={cite.url}>
                      {cite.reference ?? cite.sourceId}
                    </a>
                  ) : (
                    cite.reference ?? cite.sourceId
                  )}
                  {cite.locus ? ` ${cite.locus}` : ""}
                </li>
              ))}
            </ul>
          )}
          {c.relatedClaims.length > 0 && (
            <p className="mt-1 text-xs text-muted-foreground italic">
              {c.relatedClaims.map((r, j) => (
                <span key={`${r.relation}-${r.claim}`}>
                  {j > 0 && "; "}
                  {r.relation} {r.claim}
                </span>
              ))}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
