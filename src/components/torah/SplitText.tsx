import Link from "next/link";
import { SaveButton } from "@/components/study/SaveButton";
import { citeNames } from "@/lib/torah/cite";
import type { SplitGroup } from "@/lib/torah/schema";
import { Cites, type SourceNames } from "./Cites";
import { Words } from "./Words";

/** What there is to say about one group: how it began, and what it is now. */
export function SplitText({ g, sources }: { g: SplitGroup; sources: SourceNames }) {
  return (
    <>
      <p className="font-semibold">{g.when}</p>
      <p className="leading-relaxed"><strong className="font-semibold">How it began: </strong><Words text={g.split} /></p>
      <p className="leading-relaxed"><strong className="font-semibold">{g.to ? "What happened next: " : "Today: "}</strong><Words text={g.now} /></p>
      {g.size && <p className="leading-relaxed"><strong className="font-semibold">How many: </strong>{g.size}</p>}
      {g.links.length > 0 && <p className="text-sm">See also: {g.links.map((l, i) => <span key={l.href}>{i > 0 && ", "}<Link href={l.href} className="text-lapis underline underline-offset-2">{l.label}</Link></span>)}</p>}
      <Cites cites={g.cites} sources={sources} />
      <SaveButton wide item={{ href: `/branches#${g.id}`, kind: "Branch", title: g.name, text: [g.when, g.split, g.now, g.size].filter(Boolean).join("\n\n"), sources: citeNames(g.cites, sources) }} />
    </>
  );
}
