import Link from "next/link";
import { partOf } from "@/lib/torah/part";
import type { Step, Torah } from "@/lib/torah/schema";
import { Cites, type SourceNames } from "./Cites";
import { Words } from "./Words";

/** A history, one step after another. */
export function Steps({ items, stories, sources }: { items: Step[]; stories: Torah["stories"]; sources: SourceNames }) {
  return (
    <ol className="max-w-3xl border-l-2 border-[var(--limestone-line)]">
      {items.map((s) => {
        const more = s.more && partOf(stories, s.more);
        return (
          <li key={s.title} className="relative space-y-1.5 pb-8 pl-6 last:pb-0">
            <span aria-hidden className="absolute -left-[7px] top-1.5 size-3 rounded-full bg-bronze" />
            <p className="text-sm font-semibold text-foreground/75">{s.when}</p>
            <h3 className="font-display text-lg font-semibold leading-snug">{s.title}</h3>
            <p className="font-prose text-lg leading-relaxed"><Words text={s.text} /></p>
            {more && <p><Link href={more.href} className="font-semibold text-lapis underline underline-offset-2">Read more: {more.name}</Link></p>}
            <Cites cites={s.cites} sources={sources} />
          </li>
        );
      })}
    </ol>
  );
}
