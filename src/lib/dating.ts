import type { CSSProperties } from "react";

/**
 * Era dating certainty, mirrored from the certainty-ink conventions used for
 * claims/events (see ClaimBadge + globals.css):
 *  - anchored     → solid ink (external chronology pins it down)
 *  - traditional  → uncertain / hatched (tradition's math, not the calendar's)
 *  - debated      → uncertain / hatched (scholars disagree)
 *
 * The two uncertain treatments read identically as "incised but not solid";
 * only the eyebrow LABEL distinguishes them.
 */
export type Dating = "traditional" | "debated" | "anchored";

/** The lapidary eyebrow phrase for an era's dating. */
export function datingLabel(dating: string): string {
  switch (dating) {
    case "traditional":
      return "TRADITIONAL DATING";
    case "debated":
      return "DATING DEBATED";
    case "anchored":
      return "ANCHORED";
    default:
      return dating.toUpperCase();
  }
}

/** True when the dating is NOT externally anchored → render with hatched ink. */
export function datingIsUncertain(dating: string): boolean {
  return dating !== "anchored";
}

/**
 * Faint diagonal ink weave for uncertain (traditional/debated) datings — the
 * same hatch ClaimBadge uses for "debated" certainty, so the whole site reads
 * uncertainty the same way.
 */
export const DATING_HATCH: CSSProperties = {
  backgroundImage:
    "repeating-linear-gradient(45deg, color-mix(in srgb, currentColor 12%, transparent) 0 2px, transparent 2px 5px)",
};

/**
 * Tailwind classes for a dating "ink" surface (border + tint). Anchored is a
 * quiet solid; uncertain datings pick up the bronze tint used for tradition.
 */
export function datingInkClass(dating: string): string {
  return datingIsUncertain(dating)
    ? "border-bronze/40 text-bronze"
    : "border-[var(--limestone-line)] text-foreground/75";
}
