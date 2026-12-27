import type { Cite } from "@/lib/torah/cite";
import { citeHref, citeLabel } from "@/lib/torah/cite";
import { cn } from "@/lib/utils";

export type SourceNames = Record<string, string>;

/** The passages an entry rests on. Public texts link to the passage. */
export function Cites({ cites, sources, className }: { cites: Cite[]; sources: SourceNames; className?: string }) {
  if (cites.length === 0) return null;
  return (
    <ul aria-label="Sources" className={cn("flex flex-wrap gap-x-3 gap-y-1 text-xs text-foreground/65", className)}>
      {cites.map((c) => {
        const label = citeLabel(c.sourceId, c.locus, sources[c.sourceId]);
        const href = citeHref(c.sourceId, c.locus);
        return (
          <li key={`${c.sourceId}|${c.locus ?? ""}`}>
            {href ? (
              <a href={href} target="_blank" rel="noreferrer" className="text-lapis underline underline-offset-2">{label}</a>
            ) : (
              <span title={sources[c.sourceId]}>{label}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
