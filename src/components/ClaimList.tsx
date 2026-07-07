import type { Claim, Source } from "@/lib/schema";
import { ClaimBadge } from "./ClaimBadge";
import { SourceList } from "./SourceList";

export function ClaimList({ claims, sources }: { claims: Claim[]; sources: Map<string, Source> }) {
  if (claims.length === 0) return null;
  return (
    <ul className="space-y-3">
      {claims.map((c, i) => (
        <li key={c.id ?? i} className="border-l-2 border-zinc-200 pl-3">
          <div className="flex flex-wrap items-center gap-2">
            <span>{c.statement}</span>
            <ClaimBadge provenance={c.provenance} certainty={c.certainty} />
            {c.tradition && <span className="text-xs text-zinc-500">({c.tradition})</span>}
          </div>
          <SourceList ids={c.citations.map((x) => x.sourceId)} sources={sources} />
        </li>
      ))}
    </ul>
  );
}
