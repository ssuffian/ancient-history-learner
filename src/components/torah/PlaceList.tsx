import type { TorahPlace } from "@/lib/torah/schema";
import { Cites, type SourceNames } from "./Cites";
import { Words } from "./Words";

export function PlaceList({ places, sources }: { places: TorahPlace[]; sources: SourceNames }) {
  return (
    <ul className="space-y-4">
      {places.map((p) => (
        <li key={p.id} className="space-y-1">
          <p className="font-display text-base font-semibold">
            {p.name}
            {p.candidates.length > 0 && <span className="ml-2 font-sans text-xs font-normal text-foreground/65">location uncertain</span>}
          </p>
          <p className="text-sm leading-relaxed text-foreground/80"><Words text={p.note} /></p>
          {p.candidates.length > 0 && (
            <ul className="list-disc pl-5 text-sm leading-relaxed text-foreground/80">
              {p.candidates.map((c) => <li key={c.name}><strong className="font-medium">{c.name}.</strong> <Words text={c.note} /></li>)}
            </ul>
          )}
          <Cites cites={p.cites} sources={sources} />
        </li>
      ))}
    </ul>
  );
}
