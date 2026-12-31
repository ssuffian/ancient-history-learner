import type { Metadata } from "next";
import Link from "next/link";
import { Words } from "@/components/torah/Words";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Cites } from "@/components/torah/Cites";
import { NextTime } from "@/components/torah/NextTime";
import { Podcasts } from "@/components/torah/Podcasts";
import { TorahPage } from "@/components/torah/TorahPage";
import { podcastsFor, related, today } from "@/lib/torah/calendar";
import { loadTorah } from "@/lib/torah/load";
import { citeNames } from "@/lib/torah/cite";
import { torahPageData } from "@/lib/torah/page-data";

type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;
const LINK = "text-lapis underline underline-offset-2";
const H2 = "font-display text-2xl font-semibold tracking-tight";

export async function generateStaticParams() {
  const torah = await loadTorah();
  return torah.portions.map((x) => ({ id: x.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const torah = await loadTorah();
  const r = torah.portions.find((x) => x.id === id);
  return r ? { title: r.name, description: r.line } : {};
}

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
    <dt className="font-semibold">{label}</dt>
    <dd className="flex flex-wrap gap-x-5 gap-y-2">{children}</dd>
  </div>
);

export default async function ReadingPage({ params }: Props) {
  const { id } = await params;
  const { torah, sources } = await torahPageData();
  const r = torah.portions.find((p) => p.id === id);
  if (!r) notFound();
  const { stories, questions, people, names, neighbors } = related(torah, r.reading);
  const holidays = torah.holidays.filter((h) => h.portions.includes(id));
  const i = torah.portions.indexOf(r);

  return (
    <TorahPage title={r.name} intro={r.line} filter={false} save={{ kind: "Torah reading", text: [r.line, ...r.parts.map((p) => `${p.title}. ${p.text}`)].join("\n\n"), sources: citeNames(r.parts.flatMap((p) => p.cites), sources) }}>
      <dl className="grid gap-x-8 gap-y-5 border-y border-[var(--limestone-line)] py-6 sm:grid-cols-3">
        <div><dt className="eyebrow">The name</dt><dd><span lang="he" dir="rtl" className="text-xl">{r.hebrew}</span><br />“{r.means}”</dd></div>
        <div>
          <dt className="eyebrow">The reading</dt>
          <dd><a href={`https://www.sefaria.org/${r.reading.replace(/ /g, "_").replace(/:/g, ".")}?lang=bi`} className={LINK}>{r.reading}</a></dd>
        </div>
        <div>
          <dt className="eyebrow">Next time</dt>
          <dd><NextTime
            id={id}
            built={today()}
            weeks={torah.calendar.weeks.filter((w) => w.portions.includes(id))}
            holidays={[]}
            names={Object.fromEntries(torah.portions.map((p) => [p.id, p.name]))}
          /></dd>
        </div>
      </dl>

      <section aria-labelledby="what" className="space-y-6">
        <h2 id="what" className={H2}>What happens</h2>
        <ol className="grid gap-8 lg:grid-cols-3">
          {r.parts.map((p) => (
            <li key={p.title} className="space-y-2 border-t-2 border-bronze pt-3">
              <h3 className="font-display text-xl font-semibold">{p.title}</h3>
              <p className="font-prose text-lg leading-relaxed"><Words text={p.text} /></p>
              <Cites cites={p.cites} sources={sources} />
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="why" className="max-w-2xl space-y-3">
        <h2 id="why" className={H2}>Why it matters</h2>
        <p className="font-prose text-xl leading-relaxed"><Words text={r.matters} /></p>
      </section>

      <section aria-labelledby="ask" className="max-w-2xl space-y-3">
        <h2 id="ask" className="eyebrow">A question about this reading</h2>
        <h3 className={H2}>{r.ask.q}</h3>
        <p className="font-prose text-lg leading-relaxed"><Words text={r.ask.text} /></p>
        <Cites cites={r.ask.cites} sources={sources} />
      </section>

      <section aria-labelledby="more" className="space-y-4">
        <h2 id="more" className={H2}>Where it fits</h2>
        <dl className="divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
          {stories.length > 0 && (
            <Row label="Stories">
              {stories.map((s) => s.status === "ready"
                ? <span key={s.id} className="w-full"><Link href={`/stories/${s.id}`} className={`${LINK} font-medium`}>{s.title}</Link>. {s.line}</span>
                : <span key={s.id} className="w-full"><span className="font-medium">{s.title}</span> (not written yet). {s.line}</span>)}
            </Row>
          )}
          {people.length > 0 && <Row label="People">{people.map((p) => <Link key={p.id} href={`/tree/${p.id}`} className={LINK}>{p.name}</Link>)}</Row>}
          {names.length > 0 && <Row label="Names explained">{names.map((n) => <Link key={n.id} href={`/names#${n.id}`} className={LINK}>{n.name}</Link>)}</Row>}
          {neighbors.length > 0 && <Row label="Neighbors">{neighbors.map((n) => <Link key={n.id} href={`/neighbors#${n.id}`} className={LINK}>{n.name}</Link>)}</Row>}
          {questions.length > 0 && <Row label="Open questions">{questions.map((q) => <Link key={q.id} href={`/questions/${q.id}`} className={LINK}>{q.question}</Link>)}</Row>}
          {holidays.length > 0 && <Row label="Holidays">{holidays.map((h) => <Link key={h.id} href={`/holidays/${h.id}`} className={LINK}>{h.name}</Link>)}</Row>}
        </dl>
      </section>

      <Podcasts episodes={podcastsFor(torah, { portions: [id] })} />

      <nav aria-label="More readings" className="flex flex-wrap justify-between gap-x-8 gap-y-2 border-t border-[var(--limestone-line)] pt-6">
        {i > 0 && <Link href={`/calendar/${torah.portions[i - 1].id}`} className={LINK}>Before: {torah.portions[i - 1].name}</Link>}
        <Link href="/calendar" className={LINK}>Back to the calendar</Link>
        {i >= 0 && i < torah.portions.length - 1 && <Link href={`/calendar/${torah.portions[i + 1].id}`} className={LINK}>Next: {torah.portions[i + 1].name}</Link>}
      </nav>
    </TorahPage>
  );
}
