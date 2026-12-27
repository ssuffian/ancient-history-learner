import Link from "next/link";
import type { EraRef } from "@/lib/projections/types";
import { DATING_HATCH, datingInkClass, datingIsUncertain } from "@/lib/dating";
import { cn } from "@/lib/utils";

/**
 * A small chip standing for one era — its title carried in a hairline box with
 * the dating ink treatment (hatched when the dating is not externally
 * anchored), linking to that period on When & where. Used on profile/story headers.
 */
export function EraChip({ era, className }: { era: EraRef; className?: string }) {
  return (
    <Link
      href={`/when-where?period=${era.id}`}
      data-dating={era.dating}
      className={cn(
        "inline-flex items-center rounded-sm border px-2 py-0.5 text-xs transition-colors",
        "hover:bg-foreground/5",
        datingInkClass(era.dating),
        className,
      )}
      style={datingIsUncertain(era.dating) ? DATING_HATCH : undefined}
      title={`Period: ${era.title}`}
    >
      {era.title}
    </Link>
  );
}

/** A row of era chips; renders nothing when the list is empty. */
export function EraChips({ eras }: { eras: EraRef[] }) {
  if (eras.length === 0) return null;
  return (
    <>
      {eras.map((era) => (
        <EraChip key={era.id} era={era} />
      ))}
    </>
  );
}
