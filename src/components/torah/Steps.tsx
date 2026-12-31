import Link from "next/link";
import { partOf } from "@/lib/torah/part";
import type { Step, Torah } from "@/lib/torah/schema";
import { SaveButton } from "@/components/study/SaveButton";
import { citeNames } from "@/lib/torah/cite";
import { Cites, type SourceNames } from "./Cites";
import { Words } from "./Words";

/** A history, one step after another. */
export function Steps({ items, of, stories, sources }: { items: Step[]; /** The title of the page. */ of: string; stories: Torah["stories"]; sources: SourceNames }) {
  return (
    <ol className="max-w-3xl border-l-2 border-[var(--limestone-line)]">
      {items.map((s, i) => {
        const more = s.more && partOf(stories, s.more);
        return (
          <li key={s.title} id={`part-${i + 1}`} className="relative scroll-mt-6 space-y-1.5 pb-8 pl-6 last:pb-0">
            <span aria-hidden className="absolute -left-[7px] top-1.5 size-3 rounded-full bg-bronze" />
            <p className="text-sm font-semibold text-foreground/75">{s.when}</p>
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display text-lg font-semibold leading-snug">{s.title}</h3>
              <SaveButton className="-mt-1" item={{ href: `#part-${i + 1}`, kind: s.when, title: s.title, from: of, text: s.text, sources: citeNames(s.cites, sources) }} />
            </div>
            <p className="font-prose text-lg leading-relaxed"><Words text={s.text} /></p>
            {more && <p><Link href={more.href} className="font-semibold text-lapis underline underline-offset-2">Read more: {more.name}</Link></p>}
            <Cites cites={s.cites} sources={sources} />
          </li>
        );
      })}
    </ol>
  );
}
