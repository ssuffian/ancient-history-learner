import type { ProfileClaim } from "@/lib/projections/types";
import { ClaimCard } from "./ClaimCard";

/**
 * A stack of {@link ClaimCard}s (statement-first, ink-density badges). Each
 * item carries the claim's own id as an anchor target so a related claim's
 * "contradicts →" cross-link (`#<id>`) resolves within the same page.
 */
export function ClaimList({ claims }: { claims: ProfileClaim[] }) {
  if (claims.length === 0) return null;
  return (
    <ul className="space-y-5">
      {claims.map((c, i) => (
        <li key={c.id ?? i} id={c.id}>
          <ClaimCard claim={c} />
        </li>
      ))}
    </ul>
  );
}
