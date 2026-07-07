import type { ReactNode } from "react";
import type { Profile } from "@/lib/projections/types";
import { externalIdToIri, type ExternalIdKind } from "@/lib/ontology/context";

/**
 * Shared profile header: name, aka, type-specific facts (passed as `meta`),
 * summary, and externalIds rendered as outbound links to the authority
 * (Pleiades/Wikidata/etc.).
 */
export function ProfileHeader({ profile, meta }: { profile: Profile; meta?: ReactNode }) {
  return (
    <header className="space-y-2">
      <h1 className="text-3xl font-serif">
        {profile.name}
        {profile.aka.length > 0 && (
          <span className="ml-2 text-base font-normal text-muted-foreground">
            (aka {profile.aka.join(", ")})
          </span>
        )}
      </h1>
      {meta}
      <p className="mt-2">{profile.summary}</p>
      {profile.externalIds && Object.keys(profile.externalIds).length > 0 && (
        <p className="flex flex-wrap gap-3 text-xs">
          {Object.entries(profile.externalIds).map(([kind, id]) => (
            <a
              key={kind}
              className="underline underline-offset-2 text-muted-foreground"
              href={externalIdToIri(kind as ExternalIdKind, id)}
              target="_blank"
              rel="noreferrer"
            >
              {kind}: {id}
            </a>
          ))}
        </p>
      )}
    </header>
  );
}
