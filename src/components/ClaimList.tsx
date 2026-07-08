import type { ProfileClaim } from "@/lib/projections/types";
import { ClaimCard } from "./ClaimCard";

/**
 * A stack of {@link ClaimCard}s (statement-first, ink-density badges). Each
 * item carries the claim's own id as an anchor target so a related claim's
 * "contradicts →" cross-link (`#<id>`) resolves within the same page. The
 * set of ids present in `claims` is passed down as `knownIds` so ClaimCard
 * can tell an in-page relation (anchor) apart from one pointing at another
 * entity's page (plain text — no dead link).
 */
export function ClaimList({ claims }: { claims: ProfileClaim[] }) {
  if (claims.length === 0) return null;
  const knownIds = new Set(
    claims.map((c) => c.id).filter((id): id is string => Boolean(id)),
  );
  return (
    <ul className="space-y-5">
      {claims.map((c, i) => (
        <li key={c.id ?? i} id={c.id}>
          <ClaimCard claim={c} knownIds={knownIds} />
        </li>
      ))}
    </ul>
  );
}
