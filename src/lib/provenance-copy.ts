import { Certainty, Provenance } from "@/lib/schema";

/**
 * Single source of the plain-English explanations behind every provenance,
 * certainty, and attribution badge on the site. The wording here is deliberately
 * kept IDENTICAL to the canonical /sources key (see `src/app/sources/page.tsx`)
 * so a badge that explains itself in place and the full key never drift apart.
 *
 * The `Record<…, string>` types are keyed by the schema enums, so a future
 * enum value forces a compile error until its copy is written — and the
 * enum-driven test in `tests/badges.test.tsx` fails loudly as a backstop.
 */

type ProvenanceValue = (typeof Provenance.options)[number];
type CertaintyValue = (typeof Certainty.options)[number];

/** Where a badge sends the reader for the whole picture. */
export const SOURCES_HREF = "/sources";
/** The link label used in every badge popover. */
export const FULL_KEY_LABEL = "Full key →";

/**
 * What KIND of source a reading rests on. One sentence, house voice.
 * (No per-value gloss exists on /sources, so these are written to match its
 * vocabulary — "rests on", "the reading", "weigh it accordingly".)
 */
export const PROVENANCE_COPY: Record<ProvenanceValue, string> = {
  biblical:
    "Rests on the Hebrew Bible — the reading comes from the biblical text itself.",
  "extra-biblical":
    "Rests on an ancient text outside the Bible — another written source speaks to it.",
  archaeology:
    "Rests on the material record — a dig, an object, or an inscription you can point to.",
  scholarly:
    "Rests on modern scholarship — a reconstruction argued by historians, not stated by any ancient source.",
  "ai-synthesis":
    "Assembled by the project where no source could be found — weigh it accordingly.",
};

/**
 * How firmly a reading stands — lifted VERBATIM from the /sources certainty
 * scale so the two never disagree. Strongest → weakest.
 */
export const CERTAINTY_COPY: Record<CertaintyValue, string> = {
  attested:
    "Materially attested — an inscription, a dig, an object you can point to.",
  textual: "Stated by a primary text — the reading rests on a written source.",
  traditional:
    "Held within a religious tradition — carried by a community of faith, not independently verified.",
  debated:
    "Actively contested — scholars disagree, and we keep the disagreement in view rather than picking a winner.",
  unattested:
    "No supporting evidence — recorded for completeness, but resting on nothing we can cite.",
};

/** What the attribution ("held by …") chip means. */
export const ASSERTED_BY_DEFINITION =
  "Who stands behind this reading — the source, scholar, tradition, or project that holds it.";

/**
 * Turn a raw `assertedBy` token into the readable holder phrase used across the
 * site — matching the /sources "held by {holder}" idiom. A resolved display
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
  return PROVENANCE_COPY[value as ProvenanceValue] ?? "Where this reading comes from.";
}

/** Definition for a certainty value, with a plain fallback for the unexpected. */
export function certaintyDefinition(value: string): string {
  return (
    CERTAINTY_COPY[value as CertaintyValue] ?? "How firmly this reading is established."
  );
}
