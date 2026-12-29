import type { ProfileClaim } from "@/lib/projections/types";
import { ClaimBadge } from "./ClaimBadge";
import { cn } from "@/lib/utils";
import { Words } from "@/components/torah/Words";

const REL_LABEL: Record<string, string> = {
  contradicts: "contradicts",
  supports: "supports",
  refines: "refines",
};

/**
 * A claim shown statement-first: the reading itself in readable Spectral, THEN
 * its provenance/certainty/attribution as an ink-treatment badge row, THEN
 * compact citations and related-claim cross-links. (Replaces the legacy
 * badges-first row layout.)
 *
 * `knownIds` is the set of claim ids present on the CURRENT page (typically
 * supplied by {@link ClaimList} from its own claims array). A related claim
 * whose id is in that set resolves to an in-page `#id` anchor; one that
 * isn't (the common case — the target lives on another entity's page, which
 * this component has no route for) renders as plain text instead of a dead
 * link.
 */
export function ClaimCard({
  claim,
  className,
  knownIds,
}: {
  claim: ProfileClaim;
  className?: string;
  knownIds?: Set<string>;
}) {
  const c = claim;
  return (
    <article
      className={cn(
        "border-l-2 border-[var(--limestone-line)] pl-4 py-1",
        className,
      )}
    >
      <p className="font-prose text-[1.0625rem] leading-relaxed text-foreground">
        <Words text={c.statement} />
      </p>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <ClaimBadge
          provenance={c.provenance}
          certainty={c.certainty}
          assertedBy={c.assertedBy}
          assertedByName={c.assertedByName}
        />
        {c.tradition && (
          <span className="text-xs text-foreground/55 italic">({c.tradition})</span>
        )}
      </div>

      {c.citations.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-foreground/60">
          {c.citations.map((cite) => (
            <li key={`${cite.sourceId}-${cite.locus ?? ""}`}>
              {cite.url ? (
                <a
                  className="text-lapis underline underline-offset-2"
                  href={cite.url}
                >
                  {cite.reference ?? cite.sourceId}
                </a>
              ) : (
                <span>{cite.reference ?? cite.sourceId}</span>
              )}
              {cite.locus ? <span> {cite.locus}</span> : null}
            </li>
          ))}
        </ul>
      )}

      {c.relatedClaims.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
          {c.relatedClaims.map((r) => {
            const label = REL_LABEL[r.relation] ?? r.relation;
            const isOnPage = knownIds?.has(r.claim) ?? false;
            return (
              <li key={`${r.relation}-${r.claim}`}>
                {isOnPage ? (
                  <a
                    href={`#${r.claim}`}
                    className="text-bronze underline underline-offset-2"
                  >
                    {label} {r.claim} →
                  </a>
                ) : (
                  <span className="text-foreground/55">
                    {label} {r.claim}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </article>
  );
}
