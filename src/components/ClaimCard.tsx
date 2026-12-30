import type { ProfileClaim } from "@/lib/projections/types";
import { ClaimBadge } from "./ClaimBadge";
import { cn } from "@/lib/utils";
import { Words } from "@/components/torah/Words";

const REL_LABEL: Record<string, string> = {
  contradicts: "Disagrees with another statement here",
  supports: "Supports another statement here",
  refines: "Adds to another statement here",
};

/**
 * A claim shown statement-first: the reading itself in readable Spectral, THEN
 * its provenance/certainty/attribution as an ink-treatment badge row, THEN
 * compact citations and related-claim cross-links. (Replaces the legacy
 * badges-first row layout.)
 *
 * `knownIds` is the set of claim ids present on the CURRENT page (typically
 * supplied by {@link ClaimList} from its own claims array). A related claim
 * whose id is in that set links to it. One on another entity's page is left
 * out: this component has no route for it, and its id means nothing to a reader.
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
  const related = c.relatedClaims.filter((r) => knownIds?.has(r.claim));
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

      {related.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
          {related.map((r) => (
            <li key={`${r.relation}-${r.claim}`}>
              <a href={`#${r.claim}`} className="text-bronze underline underline-offset-2">{REL_LABEL[r.relation] ?? r.relation} →</a>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
