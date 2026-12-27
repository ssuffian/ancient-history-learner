import { citeHref, citeKey, citeLabel, type Cite } from "@/lib/torah/cite";
import { cn } from "@/lib/utils";
import { PassageLink } from "./PassageLink";

export type SourceNames = Record<string, string>;

/** The passages an entry rests on. Each opens a window with its words. */
export function Cites({ cites, sources, className }: { cites: Cite[]; sources: SourceNames; className?: string }) {
  if (cites.length === 0) return null;
  return (
    <ul aria-label="Sources" className={cn("flex flex-wrap gap-x-3 gap-y-1 text-xs text-foreground/65", className)}>
      {cites.map((c) => (
        <li key={citeKey(c)}>
          <PassageLink cite={citeKey(c)} label={citeLabel(c.sourceId, c.locus, sources[c.sourceId])} href={citeHref(c.sourceId, c.locus)} />
        </li>
      ))}
    </ul>
  );
}
