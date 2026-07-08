import Link from "next/link";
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

/**
 * The signature micro-element: a year rendered as a mono datum label in a
 * hairline box, like a marker on an archaeological section drawing. When
 * `href` is enabled it becomes a meanwhile-portal into the timeline.
 */
export function YearChip({
  year,
  href,
  className,
}: {
  year: number;
  /** When true, link to /timeline?at=<year>. */
  href?: boolean;
  className?: string;
}) {
  const label = formatYear(year);
  const box = cn(
    "inline-flex items-center rounded-[3px] border border-current/40 px-1.5 py-0.5",
    "font-mono text-[0.6875rem] leading-none tracking-tight tabular-nums",
    className,
  );

  if (href) {
    return (
      <Link
        href={`/timeline?at=${year}`}
        className={cn(box, "text-lapis transition-colors hover:bg-lapis/10")}
      >
        {label}
      </Link>
    );
  }
  return <span className={box}>{label}</span>;
}
