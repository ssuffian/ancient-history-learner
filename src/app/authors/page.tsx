import type { Metadata } from "next";
import Link from "next/link";
import { Cites } from "@/components/torah/Cites";
import { TorahPage } from "@/components/torah/TorahPage";
import { torahPageData } from "@/lib/torah/page-data";

export const metadata: Metadata = { title: "Who wrote the Torah?", description: "What tradition says, the writers that scholars call J, E, D and P, how they are told apart, and what is still argued about." };

const link = "text-lapis underline underline-offset-2";
const h2 = "font-display text-[1.75rem] leading-tight font-semibold tracking-tight";
const h3 = "font-display text-xl font-semibold";

export default async function AuthorsPage() {
  const { torah, sources } = await torahPageData();
  const { writers, name, clues, examples, views } = torah.authors!;
  const called = new Map(writers.map((w) => [w.id, w]));
  const story = new Map(torah.stories.filter((s) => s.status === "ready").map((s) => [s.id, s.title]));
  return (
    <TorahPage title="Who wrote the Torah?" intro="The Torah is the first five books of the Jewish Bible, from Genesis to Deuteronomy. Jewish and Christian tradition says that Moses wrote it. Most scholars today think that several writers did, over hundreds of years." tab="/authors" filter={false} save={{ kind: "Question" }}>
      <section aria-labelledby="two" className="max-w-2xl space-y-3 leading-relaxed">
        <h2 id="two" className={h2}>Are there only two writers?</h2>
        <p>No. On our page about <Link href="/stories/the-flood" className={link}>the flood</Link> you meet two: the one who calls God “the LORD,” and the priests. Those are the two that scholars find in that story. Across all five books, the best-known answer is four main writers, whom scholars call J, E, D and P. There are also older pieces that they copied, and editors who joined everything together.</p>
        <p>None of them signed their work. No separate copy of any of these writings has ever been found. Scholars work them out from clues in the Torah itself, so all of this is a theory, and parts of it are much argued about.</p>
      </section>

      <section aria-labelledby="writers" className="space-y-6">
        <h2 id="writers" className={h2}>The writers scholars think they can find</h2>
        <ul className="space-y-10">
          {writers.map((w) => (
            <li key={w.id} id={w.id} className="grid scroll-mt-24 gap-x-10 gap-y-4 border-t border-[var(--limestone-line)] pt-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
              <div>
                <h3 className={h3}>{w.name}</h3>
                {w.letter && <p className="text-foreground/75">Scholars say “{w.letter}”</p>}
              </div>
              <dl className="max-w-2xl space-y-3 leading-relaxed">
                {([["How to spot it", w.sign], ["Where", w.where], ["Who it was", w.who], ["When", w.when], ["How sure we are", w.sure]] as const).map(([k, v]) => (
                  <div key={k} className="sm:grid sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4"><dt className="font-semibold">{k}</dt><dd>{v}</dd></div>
                ))}
                <div><dt className="sr-only">Sources</dt><dd><Cites cites={w.cites} sources={sources} /></dd></div>
              </dl>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="name" className="max-w-2xl space-y-3 leading-relaxed">
        <h2 id="name" className={h2}>Does “the LORD” always mean the same writer?</h2>
        {name.map((n) => <div key={n.text} className="space-y-2"><p>{n.text}</p><Cites cites={n.cites} sources={sources} /></div>)}
      </section>

      <section aria-labelledby="clues" className="space-y-6">
        <h2 id="clues" className={h2}>How scholars tell the writers apart</h2>
        <ul className="grid gap-x-10 gap-y-8 md:grid-cols-2">
          {clues.map((c) => <li key={c.title} className="space-y-2 leading-relaxed"><h3 className={h3}>{c.title}</h3><p>{c.text}</p><Cites cites={c.cites} sources={sources} /></li>)}
        </ul>
      </section>

      <section aria-labelledby="see" className="space-y-6">
        <h2 id="see" className={h2}>Stories where you can see it</h2>
        <ul className="grid gap-x-10 gap-y-8 md:grid-cols-2">
          {examples.map((x) => (
            <li key={x.title} className="space-y-2 leading-relaxed">
              <h3 className={h3}>{x.title}</h3>
              <p className="text-sm text-foreground/75">Usually given to: {x.writers.map((id) => called.get(id)!).map((w) => `${w.name.replace(/^The /, "the ")} (${w.letter})`).join(" and ")}</p>
              <p>{x.text}</p>
              {x.story && <p><Link href={`/stories/${x.story}`} className={link}>Read our page: {story.get(x.story)}</Link></p>}
              <Cites cites={x.cites} sources={sources} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="views" className="max-w-2xl space-y-6">
        <h2 id="views" className={h2}>What people disagree about</h2>
        <ul className="space-y-8">
          {views.map((v) => <li key={v.title} className="space-y-2 leading-relaxed"><h3 className={h3}>{v.title}</h3><p>{v.text}</p><Cites cites={v.cites} sources={sources} /></li>)}
        </ul>
      </section>
    </TorahPage>
  );
}
