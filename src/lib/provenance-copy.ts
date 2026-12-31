import { Certainty, Provenance } from "@/lib/schema";

/**
 * Single source of the plain-English explanations behind every provenance,
 * certainty, and attribution badge on the site. The wording here is deliberately
 * kept IDENTICAL to the canonical /how-sure key (see `src/app/how-sure/page.tsx`)
 * so a badge that explains itself in place and the full key never drift apart.
 *
 * The `Record<…, string>` types are keyed by the schema enums, so a future
 * enum value forces a compile error until its copy is written — and the
 * enum-driven test in `tests/badges.test.tsx` fails loudly as a backstop.
 */

type ProvenanceValue = (typeof Provenance.options)[number];
type CertaintyValue = (typeof Certainty.options)[number];

/** Where a badge sends the reader for the whole picture. */
export const SOURCES_HREF = "/how-sure";
/** The link label used in every badge popover. */
export const FULL_KEY_LABEL = "What the labels mean →";

/**
 * What KIND of source a reading rests on. Plain words.
 */
export const PROVENANCE_COPY: Record<ProvenanceValue, string> = {
  biblical:
    "The Jewish or Christian Bible says so. The statement comes from the text itself.",
  "extra-biblical":
    "An old text outside the scriptures says so.",
  archaeology:
    "Something dug up or still standing shows it: a building, an object or an inscription.",
  scholarly:
    "Modern historians argue this. No ancient source says it in so many words.",
  "ai-synthesis":
    "Written by AI for this site, because we found no source that says it. Treat it with caution.",
};

/**
 * How firmly a reading stands — lifted VERBATIM from the /how-sure certainty
 * scale so the two never disagree. Strongest → weakest.
 */
export const CERTAINTY_COPY: Record<CertaintyValue, string> = {
  attested:
    "There is physical evidence: an inscription, an object or an excavated site that people can examine.",
  textual: "An ancient text says so. The statement rests on that written source.",
  traditional:
    "A religious tradition teaches this. Its community hands it down, and nobody has confirmed it from outside.",
  debated:
    "Scholars disagree. We show the different views and do not pick a winner.",
  unattested:
    "No evidence supports this. We record it only so that the picture is complete.",
};

/** What the attribution ("held by …") chip means. */
export const ASSERTED_BY_DEFINITION =
  "Who says this: a text, a scholar, a religious tradition, or this site.";

/**
 * Turn a raw `assertedBy` token into the readable holder phrase used across the
 * site — matching the /how-sure "held by {holder}" idiom. A resolved display
 * name (e.g. a scholar's full name) always wins when supplied.
 */
export function heldByHolder(assertedBy: string, resolvedName?: string): string {
  if (resolvedName) return resolvedName;
  if (assertedBy.startsWith("tradition:")) {
    const t = assertedBy.slice("tradition:".length);
    return `${t.charAt(0).toUpperCase()}${t.slice(1)} tradition`;
  }
  if (assertedBy.startsWith("scholar:")) return assertedBy.slice("scholar:".length);
  if (assertedBy === "ai-synthesis") return "AI synthesis";
  if (assertedBy === "project") return "the project";
  if (assertedBy === "biblical") return "the biblical text";
  return assertedBy;
}

/** The full attribution chip label, e.g. "held by the project". */
export function heldByLabel(assertedBy: string, resolvedName?: string): string {
  return `held by ${heldByHolder(assertedBy, resolvedName)}`;
}

/** Definition for a provenance value, with a plain fallback for the unexpected. */
export function provenanceDefinition(value: string): string {
  return PROVENANCE_COPY[value as ProvenanceValue] ?? "Where this statement comes from.";
}

/** Definition for a certainty value, with a plain fallback for the unexpected. */
export function certaintyDefinition(value: string): string {
  return (
    CERTAINTY_COPY[value as CertaintyValue] ?? "How firmly this reading is established."
  );
}
