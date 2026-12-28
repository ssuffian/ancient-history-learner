import type { Metadata } from "next";
import Link from "next/link";
import { Words } from "@/components/torah/Words";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { Cites } from "@/components/torah/Cites";
import { Podcasts } from "@/components/torah/Podcasts";
import { TorahPage } from "@/components/torah/TorahPage";
import { addDays, holidaysFrom, longDate, podcastsFor, related, today } from "@/lib/torah/calendar";
import { loadTorah } from "@/lib/torah/load";
import { torahPageData } from "@/lib/torah/page-data";

type Props = { params: Promise<{ id: string }> };
const LINK = "text-lapis underline underline-offset-2";
const H2 = "font-display text-2xl font-semibold tracking-tight";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const torah = await loadTorah();
  const r = [...torah.portions, ...torah.holidays].find((x) => x.id === id);
  return r ? { title: r.name, description: r.line } : {};
}

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
    <dt className="font-semibold">{label}</dt>
    <dd className="flex flex-wrap gap-x-5 gap-y-2">{children}</dd>
  </div>
);

export default async function ReadingPage({ params }: Props) {
  await connection();
  const { id } = await params;
  const { torah, kb, sources } = await torahPageData();
  const portion = torah.portions.find((p) => p.id === id);
  const holiday = torah.holidays.find((h) => h.id === id);
  const r = portion ?? holiday;
  if (!r) notFound();
  const day = today();

  const week = portion && torah.calendar.weeks.find((w) => w.date >= day && w.portions.includes(id));
  const next = holiday && holidaysFrom(torah.calendar, day).find((h) => h.holiday === id);
  const found = portion && related(torah, portion.reading);
  const stories = found?.stories ?? torah.stories.filter((s) => holiday!.stories.includes(s.id));
  const later = holiday ? holiday.stories.flatMap((s) => (torah.stories.some((x) => x.id === s) ? [] : [kb.stories.get(s)!.story])) : [];
  const questions = found?.questions ?? torah.questions.filter((q) => holiday!.questions.includes(q.id));
  const holidays = portion ? torah.holidays.filter((h) => h.portions.includes(id)) : [];
  const portions = holiday ? holiday.portions.map((p) => torah.portions.find((x) => x.id === p)!) : [];
  const i = portion ? torah.portions.indexOf(portion) : -1;

  return (
    <TorahPage title={r.name} intro={r.line} filter={false}>
      <dl className="grid gap-x-8 gap-y-5 border-y border-[var(--limestone-line)] py-6 sm:grid-cols-3">
        <div><dt className="eyebrow">The name</dt><dd><span lang="he" dir="rtl" className="text-xl">{r.hebrew}</span><br />“{r.means}”</dd></div>
        <div>
          <dt className="eyebrow">{portion ? "The reading" : "Every year"}</dt>
          <dd>{portion ? <a href={`https://www.sefaria.org/${portion.reading.replace(/ /g, "_").replace(/:/g, ".")}?lang=bi`} className={LINK}>{portion.reading}</a> : holiday!.when}
            {week && <span className="block text-sm text-foreground/70">With {week.haftarah} from the Prophets</span>}</dd>
        </div>
        <div>
          <dt className="eyebrow">Next time</dt>
          <dd>{week ? longDate(week.date) : next ? <>Sundown on {longDate(addDays(next.start, -1))}</> : id === "vezot-haberachah" ? <>On <Link href="/calendar/simchat-torah" className={LINK}>Simchat Torah</Link></> : "Not in the dates kept here"}
            {week && week.portions.length > 1 && <span className="block text-sm text-foreground/70">Read together with {torah.portions.filter((p) => p.id !== id && week.portions.includes(p.id)).map((p) => <Link key={p.id} href={`/calendar/${p.id}`} className={LINK}>{p.name}</Link>)}</span>}</dd>
        </div>
      </dl>

      <section aria-labelledby="what" className="space-y-6">
        <h2 id="what" className={H2}>{portion ? "What happens" : "What it is about"}</h2>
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
        <p className="font-prose text-xl leading-relaxed">{r.matters}</p>
      </section>

      <section aria-labelledby="ask" className="max-w-2xl space-y-3">
        <h2 id="ask" className="eyebrow">To talk about</h2>
        <h3 className={H2}>{r.ask.q}</h3>
        <p className="font-prose text-lg leading-relaxed"><Words text={r.ask.text} /></p>
        <Cites cites={r.ask.cites} sources={sources} />
      </section>

      <section aria-labelledby="more" className="space-y-4">
        <h2 id="more" className={H2}>Where it fits</h2>
        <dl className="divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
          {stories.length + later.length > 0 && (
            <Row label="Stories">
              {stories.map((s) => s.status === "ready"
                ? <span key={s.id} className="w-full"><Link href={`/stories/${s.id}`} className={`${LINK} font-medium`}>{s.title}</Link>. {s.line}</span>
                : <span key={s.id} className="w-full"><span className="font-medium">{s.title}</span> (not written yet). {s.line}</span>)}
              {later.map((s) => <span key={s.id} className="w-full"><Link href={`/stories/${s.id}`} className={`${LINK} font-medium`}>{s.title}</Link>. {s.hook}</span>)}
            </Row>
          )}
          {found && found.people.length > 0 && <Row label="People">{found.people.map((p) => <Link key={p.id} href={`/tree?person=${p.id}`} className={LINK}>{p.name}</Link>)}</Row>}
          {found && found.names.length > 0 && <Row label="Names explained">{found.names.map((n) => <Link key={n.id} href={`/names#${n.id}`} className={LINK}>{n.name}</Link>)}</Row>}
          {found && found.neighbors.length > 0 && <Row label="Neighbors">{found.neighbors.map((n) => <Link key={n.id} href={`/neighbors#${n.id}`} className={LINK}>{n.name}</Link>)}</Row>}
          {questions.length > 0 && <Row label="Open questions">{questions.map((q) => <Link key={q.id} href={`/questions/${q.id}`} className={LINK}>{q.question}</Link>)}</Row>}
          {holidays.length > 0 && <Row label="Holidays">{holidays.map((h) => <Link key={h.id} href={`/calendar/${h.id}`} className={LINK}>{h.name}</Link>)}</Row>}
          {portions.length > 0 && <Row label="Weekly portions">{portions.map((p) => <Link key={p.id} href={`/calendar/${p.id}`} className={LINK}>{p.name}</Link>)}</Row>}
        </dl>
      </section>

      <Podcasts episodes={podcastsFor(torah, portion ? { portions: [id] } : { holidays: [id] })} />

      <nav aria-label="More readings" className="flex flex-wrap justify-between gap-x-8 gap-y-2 border-t border-[var(--limestone-line)] pt-6">
        {i > 0 && <Link href={`/calendar/${torah.portions[i - 1].id}`} className={LINK}>Before: {torah.portions[i - 1].name}</Link>}
        <Link href="/calendar" className={LINK}>Back to the calendar</Link>
        {i >= 0 && i < torah.portions.length - 1 && <Link href={`/calendar/${torah.portions[i + 1].id}`} className={LINK}>Next: {torah.portions[i + 1].name}</Link>}
      </nav>
    </TorahPage>
  );
}
