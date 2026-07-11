import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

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
 * The certainty chip on its own — the ink-density treatment for one level.
 * Shared by {@link ClaimBadge} and the Sources page's certainty scale so the
 * five levels always look identical wherever they appear.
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

/** Prettify an `assertedBy` token when no resolved name is available. */
function readableAssertedBy(token: string): string {
  if (token.startsWith("tradition:")) {
    const t = token.slice("tradition:".length);
    return `${t.charAt(0).toUpperCase()}${t.slice(1)} tradition`;
  }
  if (token.startsWith("scholar:")) return token.slice("scholar:".length);
  if (token === "ai-synthesis") return "AI synthesis";
  return token;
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
      <span
        className={cn(base, "border border-current/25 text-foreground/70")}
        title="provenance"
      >
        {provenance}
      </span>
      <CertaintyChip certainty={certainty} />
      {assertedBy && (
        <span className={cn(base, "bg-bronze/10 text-bronze border border-bronze/25")}>
          {assertedByName ?? readableAssertedBy(assertedBy)}
        </span>
      )}
    </span>
  );
}
