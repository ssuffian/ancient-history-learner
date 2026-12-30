import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
  ASSERTED_BY_DEFINITION,
  certaintyDefinition,
  FULL_KEY_LABEL,
  heldByLabel,
  provenanceDefinition,
  SOURCES_HREF,
} from "@/lib/provenance-copy";

/**
 * Certainty encoded as INK DENSITY, not a rainbow (Task E3 design system):
 *  - attested     → solid ink chip
 *  - textual      → ink outline
 *  - traditional  → bronze tint
 *  - debated      → hatched / ~50% ink
 *  - unattested   → dashed outline
 */
const base =
  "inline-flex items-center rounded-[3px] px-1.5 py-0.5 text-[0.6875rem] font-medium leading-none tracking-wide";

const CERT_CLASS: Record<string, string> = {
  attested: "bg-ink text-limestone dark:bg-limestone dark:text-ink",
  textual: "border border-current/60 text-foreground",
  traditional:
    "bg-bronze/15 text-bronze border border-bronze/30 dark:text-[color:var(--bronze)]",
  debated: "border border-current/40 text-foreground/70",
  unattested: "border border-dashed border-current/50 text-foreground/60",
};

// Hatched fill for "debated" — a faint diagonal ink weave.
const HATCH: CSSProperties = {
  backgroundImage:
    "repeating-linear-gradient(45deg, color-mix(in srgb, currentColor 12%, transparent) 0 2px, transparent 2px 5px)",
};

/**
 * A badge that explains itself in place. The visible chip is a keyboard-
 * focusable `<summary>`; opening it discloses a one-sentence plain-English
 * definition and a "Full key →" link to /how-sure.
 *
 * Uses a native `<details>` disclosure on purpose: it is server-renderable (no
 * client JS, RSC-safe), keyboard-reachable and toggled with Enter/Space out of
 * the box, and — crucially — needs no `id`, so it is safe to repeat dozens of
 * times on one page (an `aria-describedby`/`id` tooltip would collide). It fixes
 * the review bug where a layperson met a bare "project"/"textual" chip with no
 * explanation and no route back to the key.
 */
export function BadgeInfo({
  label,
  term,
  definition,
  className,
  style,
}: {
  /** The visible chip text. */
  label: ReactNode;
  /** What this badge is, for the assistive-tech hint (e.g. "certainty"). */
  term: string;
  /** One-sentence plain-English definition shown on disclosure. */
  definition: string;
  /** Chip visual treatment (ink-density class, bronze tint, etc.). */
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <details className="group relative inline-block align-middle">
      <summary
        title={`${term} — click for definition`}
        style={style}
        className={cn(
          base,
          className,
          "cursor-help list-none select-none marker:hidden [&::-webkit-details-marker]:hidden outline-none focus-visible:ring-1 focus-visible:ring-lapis",
        )}
      >
        {label}
      </summary>
      <div
        role="note"
        className="absolute left-0 top-full z-30 mt-1 w-60 max-w-[80vw] cursor-auto rounded-sm border border-[var(--limestone-line)] bg-background p-3 text-left text-xs font-normal normal-case leading-relaxed tracking-normal text-foreground/80 shadow-lg"
      >
        <p className="font-prose">{definition}</p>
        <a
          href={SOURCES_HREF}
          className="mt-2 inline-block font-medium text-lapis underline underline-offset-2"
        >
          {FULL_KEY_LABEL}
        </a>
      </div>
    </details>
  );
}

/**
 * The certainty chip on its own — the ink-density treatment for one level,
 * with no popover. Used by the Sources page's certainty scale (which is itself
 * the key, so it needs no in-place explainer) so the five levels always look
 * identical wherever they appear.
 */
export function CertaintyChip({ certainty }: { certainty: string }) {
  const certClass = CERT_CLASS[certainty] ?? CERT_CLASS.textual;
  return (
    <span
      className={cn(base, certClass)}
      style={certainty === "debated" ? HATCH : undefined}
      title="certainty"
    >
      {certainty}
    </span>
  );
}

export function ClaimBadge({
  provenance,
  certainty,
  assertedBy,
  assertedByName,
}: {
  provenance: string;
  certainty: string;
  assertedBy?: string;
  assertedByName?: string;
}) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1 align-middle">
      <BadgeInfo
        term="provenance"
        label={provenance}
        definition={provenanceDefinition(provenance)}
        className="border border-current/25 text-foreground/70"
      />
      <BadgeInfo
        term="certainty"
        label={certainty}
        definition={certaintyDefinition(certainty)}
        className={CERT_CLASS[certainty] ?? CERT_CLASS.textual}
        style={certainty === "debated" ? HATCH : undefined}
      />
      {assertedBy && (
        <BadgeInfo
          term="attribution"
          label={heldByLabel(assertedBy, assertedByName)}
          definition={ASSERTED_BY_DEFINITION}
          className="bg-bronze/10 text-bronze border border-bronze/25"
        />
      )}
    </span>
  );
}
