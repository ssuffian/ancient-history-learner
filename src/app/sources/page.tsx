import type { Metadata } from "next";
import Link from "next/link";
import { TorahPage } from "@/components/torah/TorahPage";
import { getKB } from "@/lib/kb";
import { listSources } from "@/lib/source-list";
import { loadPassages } from "@/lib/torah/passages";

export const metadata: Metadata = { title: "Sources", description: "Every scripture, ancient writing, inscription, dig report and modern book that this site uses, with a line on what each one is and a link to read it." };

const link = "text-lapis underline underline-offset-2";

export default async function SourcesPage() {
  const [kb, { about, passages }] = await Promise.all([getKB(), loadPassages()]);
  const groups = listSources(kb.sources.values(), about, passages);
  return (
    <TorahPage title="Sources" intro={`Everything we have read to make this site: ${kb.sources.size} texts, finds and books. Under each is a line on what it is, who made it and when. Tap a title to read it yourself.`} filter={false}>
      <nav aria-label="Kinds of source">
        <ul className="space-y-1">
          {groups.map((g) => <li key={g.id}><a href={`#${g.id}`} className={link}>{g.title}</a> <span className="text-foreground/70">({g.sources.length})</span></li>)}
        </ul>
        <p className="pt-4 text-foreground/80">Judaism, Christianity and Islam come first, in the order in which they began. A source is not right because it is on this page. <Link href="/how-sure" className={link}>How sure we are</Link> explains how we weigh them.</p>
      </nav>
      {groups.map((g) => (
        <section key={g.id} id={g.id} aria-labelledby={`h-${g.id}`} className="max-w-3xl scroll-mt-6 space-y-4">
          <div>
            <h2 id={`h-${g.id}`} className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight">{g.title}</h2>
            <p className="text-foreground/75">{g.note}</p>
          </div>
          <ul className="divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
            {g.sources.map((s) => (
              <li key={s.id} id={s.id} className="scroll-mt-6 space-y-1 py-3 break-words">
                {s.href ? <a href={s.href} target="_blank" rel="noreferrer" className={link}>{s.reference}</a> : <span className="font-medium">{s.reference}</span>}
                {s.library && <> <a href={s.library} target="_blank" rel="noreferrer" className={`${link} text-sm`}>Find it in a library</a></>}
                {s.about && <p className="text-foreground/80">{s.about}</p>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </TorahPage>
  );
}
