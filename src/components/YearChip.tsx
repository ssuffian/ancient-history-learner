import { cn } from "@/lib/utils";

/**
 * Format a signed year: negative → "N BCE", positive → "N CE". There is no
 * year zero in the BCE/CE convention; the dataset never uses it, so treat 0
 * as the boundary label "1 BCE" only as a defensive fallback.
 */
export function formatYear(year: number): string {
  if (year < 0) return `${-year} BCE`;
  if (year > 0) return `${year} CE`;
  return "1 BCE";
}

/** A year as a small datum label, like a marker on an archaeological section drawing. */
export function YearChip({ year, className }: { year: number; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[3px] border border-current/40 px-1.5 py-0.5",
        "font-mono text-[0.6875rem] leading-none tracking-tight tabular-nums",
        className,
      )}
    >
      {formatYear(year)}
    </span>
  );
}
