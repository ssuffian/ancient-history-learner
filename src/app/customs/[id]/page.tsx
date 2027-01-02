import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Cites } from "@/components/torah/Cites";
import { Positions } from "@/components/torah/Positions";
import { SideBySide } from "@/components/torah/SideBySide";
import { Steps } from "@/components/torah/Steps";
import { Simplified } from "@/components/torah/Simplified";
import { TorahPage } from "@/components/torah/TorahPage";
import { Words } from "@/components/torah/Words";
import { loadTorah } from "@/lib/torah/load";
import { citeNames } from "@/lib/torah/cite";
import { torahPageData } from "@/lib/torah/page-data";
import { FAITH_PEOPLE } from "@/lib/torah/voices";
import type { Custom } from "@/lib/torah/schema";

type Props = { params: Promise<{ id: string }> };

export async function generateStaticParams() {
  return ((await loadTorah()).customs ?? []).map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const c = (await loadTorah()).customs?.find((x) => x.id === id);
  return c ? { title: `${c.title}: rules and customs`, description: c.short } : {};
}

function Part({ id, title, note, children }: { id: string; title: string; note?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-6">
      <div>
        <h2 id={id} className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight">{title}</h2>
        {note && <p className="text-foreground/75">{note}</p>}
      </div>
      {children}
    </section>
  );
}

/** Names the people, not their book: these are things that people do. */
const people = (list: Custom["differ"]) => list.map((x) => ({ ...x, from: FAITH_PEOPLE.find((f) => f.id === x.voice)?.label }));

export default async function CustomPage({ params }: Props) {
  const { id } = await params;
  const { torah, sources } = await torahPageData();
  const c = torah.customs?.find((x) => x.id === id);
  if (!c) notFound();
  return (
    <TorahPage title={c.title} intro={c.short} filter={false} save={{ kind: "Rules and customs", text: [c.short, ...c.rows.map((r) => `${r.ask} ${FAITH_PEOPLE.map((f) => `${f.label}: ${r[f.id].answer.replace(/[.?!]$/, "")}.`).join(" ")}`)].join("\n\n"), sources: citeNames(c.rows.flatMap((r) => FAITH_PEOPLE.flatMap((f) => r[f.id].cites)), sources) }}>
      <Simplified where="under each answer" />
      <Part id="compare" title="The three compared"><SideBySide rows={c.rows} sources={sources} /></Part>
      {c.shared.length > 0 && (
        <Part id="shared" title="What they share">
          <div className="grid max-w-5xl gap-8 sm:grid-cols-2">
            {c.shared.map((x) => (
              <article key={x.title} className="space-y-1.5">
                <h3 className="font-display text-lg font-semibold leading-snug">{x.title}</h3>
                <p className="font-prose text-lg leading-relaxed"><Words text={x.text} /></p>
                <Cites cites={x.cites} sources={sources} />
              </article>
            ))}
          </div>
        </Part>
      )}
      <Part id="differ" title="Where people of the same religion differ" note="The answers above are the usual rule. Not everyone follows it."><Positions items={people(c.differ)} sources={sources} all /></Part>
      <Part id="history" title="Where the rules come from"><Steps of={c.title} items={c.steps} stories={torah.stories} sources={sources} /></Part>
      <Part id="why" title="Why these rules?" note="Reasons that people have given."><Positions items={people(c.why)} sources={sources} all /></Part>
      {c.links.length > 0 && <Part id="more" title="Read more">{c.links.map((l) => <p key={l.href}><Link href={l.href} className="text-lapis underline underline-offset-2">{l.label}</Link></p>)}</Part>}
      <p className="border-t border-[var(--limestone-line)] pt-6 text-sm"><Link href="/customs" className="text-lapis underline underline-offset-2">All rules and customs</Link></p>
    </TorahPage>
  );
}
