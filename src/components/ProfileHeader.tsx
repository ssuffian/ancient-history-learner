import type { ReactNode } from "react";
import type { Profile } from "@/lib/projections/types";
import { externalIdToIri, type ExternalIdKind } from "@/lib/ontology/context";
import { SaveButton } from "@/components/study/SaveButton";
import { PageHeader } from "./PageHeader";
import { EraChips } from "./EraChip";

const KIND: Record<string, string> = { person: "Person", people: "People", place: "Place", event: "Event", deity: "God" };
const AUTHORITY_LABEL: Record<string, string> = {
  pleiades: "Pleiades",
  wikidata: "Wikidata",
  snap: "SNAP",
  oracc: "Oracc",
  cdli: "CDLI",
};

/** External authority ids as quiet outbound chips (Pleiades ↗, Wikidata ↗). */
function ExternalIdChips({ externalIds }: { externalIds?: Record<string, string> }) {
  if (!externalIds || Object.keys(externalIds).length === 0) return null;
  return (
    <>
      {Object.entries(externalIds).map(([kind, id]) => (
        <a
          key={kind}
          href={externalIdToIri(kind as ExternalIdKind, id)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-sm border border-[var(--limestone-line)] px-2 py-0.5 text-xs text-foreground/60 transition-colors hover:border-lapis/50 hover:text-lapis"
        >
          {AUTHORITY_LABEL[kind] ?? kind}
          <span aria-hidden>↗</span>
        </a>
      ))}
    </>
  );
}

/**
 * The editorial profile masthead: an incised-capital eyebrow (type + salient
 * meta, supplied by the page), the entity name as a Fraunces display title
 * (with aka in a quieter voice), the italic-Spectral tagline, and a meta slot
 * that carries the page's type-specific chips plus external authority links.
 */
export function ProfileHeader({
  profile,
  eyebrow,
  meta,
}: {
  profile: Profile;
  eyebrow?: ReactNode;
  meta?: ReactNode;
}) {
  const title =
    profile.aka.length > 0 ? (
      <>
        {profile.name}
        <span className="ml-3 align-baseline font-prose text-xl font-normal not-italic text-foreground/55">
          {` aka ${profile.aka.join(", ")}`}
        </span>
      </>
    ) : (
      profile.name
    );

  return (
    <PageHeader
      eyebrow={eyebrow}
      title={title}
      tagline={profile.tagline}
      meta={
        <>
          {meta}
          <EraChips eras={profile.eras} />
          <SaveButton wide item={{ href: "", kind: KIND[profile.type] ?? "Page", title: profile.name, text: profile.tagline || profile.summary }} />
          <ExternalIdChips externalIds={profile.externalIds} />
        </>
      }
    />
  );
}
