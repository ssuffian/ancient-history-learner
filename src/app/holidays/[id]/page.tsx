import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Cites } from "@/components/torah/Cites";
import { NextTime } from "@/components/torah/NextTime";
import { Podcasts } from "@/components/torah/Podcasts";
import { TorahPage } from "@/components/torah/TorahPage";
import { Words } from "@/components/torah/Words";
import { searchLink } from "@/lib/find/build";
import { podcastsFor, today } from "@/lib/torah/calendar";
import { loadTorah } from "@/lib/torah/load";
import { citeNames } from "@/lib/torah/cite";
import { torahPageData } from "@/lib/torah/page-data";

type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;
const LINK = "text-lapis underline underline-offset-2";
const H2 = "font-display text-[1.75rem] leading-tight font-semibold tracking-tight";
const LINE = "border-[var(--limestone-line)]";

export async function generateStaticParams() {
  return (await loadTorah()).holidays.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const h = (await loadTorah()).holidays.find((x) => x.id === id);
  return h ? { title: h.name, description: h.line } : {};
}

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
    <dt className="font-semibold">{label}</dt>
    <dd className="flex flex-wrap gap-x-5 gap-y-2">{children}</dd>
  </div>
);

export default async function HolidayPage({ params }: Props) {
  const { id } = await params;
  const { torah, kb, sources } = await torahPageData();
  const h = torah.holidays.find((x) => x.id === id);
  if (!h) notFound();
  const dates = [...torah.calendar.holidays, ...torah.calendar.others].filter((d) => d.holiday === id);
  const customs = (torah.traditions ?? []).filter((t) => t.holiday === id && t.id !== id);
  const stories = [...new Set([...h.tells, ...h.stories])].map((s) => {
    const told = torah.stories.find((x) => x.id === s);
    if (told?.status === "ready") return { title: told.title, line: told.line, href: `/stories/${s}` };
    const card = torah.cards?.find((c) => c.term === s || c.tells === s);
    if (card) return { title: card.term, line: "", href: searchLink(card.term) };
    const later = kb.stories.get(s)!.story;
    return { title: later.title, line: later.hook, href: `/stories/${s}` };
  });
  const compared = (torah.customs ?? []).filter((c) => c.links.some((l) => l.href === `/holidays/${id}`));
  const portions = h.portions.map((p) => torah.portions.find((x) => x.id === p)!);
  const questions = torah.questions.filter((q) => h.questions.includes(q.id));
  const alike = torah.holidays.filter((x) => x.faith === h.faith);
  const at = alike.indexOf(h);
  const companion = torah.companions?.find((f) => f.holidays.includes(id));
  const taught = torah.rabbis?.find((f) => f.holidays.includes(id));
  const followed = torah.followers?.some((f) => f.holidays.includes(id));

  return (
    <TorahPage title={h.name} intro={h.line} filter={false} save={{ kind: "Holiday", text: [h.line, `When: ${h.when}.`, ...h.story.map((p) => p.text)].join("\n\n"), sources: citeNames(h.story.flatMap((p) => p.cites), sources) }}>
      <dl className={`grid gap-x-8 gap-y-5 border-y ${LINE} py-6 sm:grid-cols-3`}>
        <div><dt className="eyebrow">The name</dt><dd><span dir="auto" className="text-xl">{h.hebrew}</span><br />{h.means}</dd></div>
        <div><dt className="eyebrow">{h.season ? "Every year" : "Every week"}</dt><dd>{h.when}</dd></div>
        {dates.length > 0 && <div><dt className="eyebrow">Next time</dt><dd><NextTime id={id} built={today()} weeks={[]} holidays={dates} faith={h.faith} names={{}} /></dd></div>}
      </dl>

      <section aria-labelledby="story" className="space-y-6">
        <h2 id="story" className={H2}>The story</h2>
        <ol className="grid gap-x-10 gap-y-8 md:grid-cols-2">
          {h.story.map((p) => (
            <li key={p.title} className="space-y-2 border-t-2 border-bronze pt-3">
              <h3 className="font-display text-xl font-semibold">{p.title}</h3>
              <p className="font-prose text-lg leading-relaxed"><Words text={p.text} /></p>
              <Cites cites={p.cites} sources={sources} />
            </li>
          ))}
        </ol>
        <div className="max-w-2xl space-y-1 bg-foreground/[0.05] p-4">
          <h3 className="font-semibold">Where this story comes from</h3>
          <p className="leading-relaxed"><Words text={h.rests} /></p>
        </div>
      </section>

      <section aria-labelledby="changed" className="space-y-5">
        <h2 id="changed" className={H2}>How it changed</h2>
        <ol className="max-w-3xl border-l-2 border-bronze">
          {h.changed.map((x) => (
            <li key={x.title} className="relative space-y-1 pb-7 pl-6 last:pb-0">
              <span aria-hidden className="absolute -left-[7px] top-1.5 size-3 rounded-full border-2 border-bronze bg-background" />
              <p className="text-sm font-medium text-foreground/75">{x.when}</p>
              <h3 className="font-display text-xl font-semibold leading-tight">{x.title}</h3>
              <p className="leading-relaxed"><Words text={x.text} /></p>
              <Cites cites={x.cites} sources={sources} />
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="around" className="space-y-5">
        <h2 id="around" className={H2}>Who keeps it how</h2>
        <ul className="grid gap-x-10 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
          {h.around.map((x) => (
            <li key={x.title} className={`space-y-2 border-t ${LINE} pt-3`}>
              <h3 className="font-display text-xl font-semibold leading-tight">{x.title}</h3>
              <p className="text-sm text-foreground/75"><span className="font-medium text-foreground">{x.who}</span><br />{x.place}</p>
              <p className="leading-relaxed"><Words text={x.text} /></p>
              <Cites cites={x.cites} sources={sources} />
            </li>
          ))}
        </ul>
      </section>

      {h.disputed.length > 0 && (
        <section aria-labelledby="disputed" className="max-w-3xl space-y-4">
          <h2 id="disputed" className={H2}>Things people say</h2>
          <div className={`divide-y divide-[var(--limestone-line)] border-y ${LINE}`}>
            {h.disputed.map((x) => (
              <details key={x.claim} className="py-3">
                <summary className="cursor-pointer font-display text-lg font-semibold">“{x.claim.replace(/\.$/, "")}”</summary>
                <div className="space-y-2 pt-2 pl-4">
                  <p className="leading-relaxed"><Words text={x.text} /></p>
                  <Cites cites={x.cites} sources={sources} />
                </div>
              </details>
            ))}
          </div>
        </section>
      )}

      {h.matters && (
        <section aria-labelledby="why" className="max-w-2xl space-y-3">
          <h2 id="why" className={H2}>Why it matters</h2>
          <p className="font-prose text-xl leading-relaxed"><Words text={h.matters} /></p>
        </section>
      )}

      <section aria-labelledby="ask" className="space-y-4">
        <h2 id="ask" className={H2}>To talk about</h2>
        <div className="grid gap-x-10 gap-y-8 lg:grid-cols-2">
          {h.asks.map((a) => (
            <div key={a.q} className="max-w-2xl space-y-2">
              <h3 className="font-display text-xl font-semibold leading-tight">{a.q}</h3>
              <p className="font-prose text-lg leading-relaxed"><Words text={a.text} /></p>
              <Cites cites={a.cites} sources={sources} />
            </div>
          ))}
        </div>
      </section>

      {companion && <p className="max-w-2xl leading-relaxed">{id === "ashura" ? "Why did Muslims divide over who should lead?" : "Who wrote the Qur’an down?"} See <Link href={`/companions#${companion.id === "husayn" ? "lead" : companion.id}`} className={LINK}>Muhammad’s companions</Link>.</p>}
      {taught && <p className="max-w-2xl leading-relaxed">{taught.id === "moses" ? "How did the Torah get from Moses to the rabbis?" : `Who was ${taught.name}?`} See <Link href={taught.id === "moses" ? "/rabbis" : `/rabbis#${taught.id}`} className={LINK}>the chain of the rabbis</Link>.</p>}
      {followed && <p className="max-w-2xl leading-relaxed">Who were Peter, Paul and Mary Magdalene? See <Link href="/followers" className={LINK}>the followers of Jesus</Link>.</p>}

      {(stories.length > 0 || customs.length > 0) && (
        <section aria-labelledby="more" className="space-y-4">
          <h2 id="more" className="minor">Where it fits</h2>
          <dl className={`divide-y divide-[var(--limestone-line)] border-y ${LINE}`}>
            {stories.length > 0 && <Row label="Stories">{stories.map((s) => <span key={s.href} className="w-full"><Link href={s.href} className={`${LINK} font-medium`}>{s.title}</Link>{s.line && `. ${s.line}`}</span>)}</Row>}
            {customs.length > 0 && <Row label="Customs">{customs.map((t) => <span key={t.id} className="w-full"><span className="font-medium">{t.name}</span>. {t.text}</span>)}</Row>}
            {questions.length > 0 && <Row label="Open questions">{questions.map((q) => <Link key={q.id} href={`/questions/${q.id}`} className={LINK}>{q.question}</Link>)}</Row>}
            {compared.length > 0 && <Row label="Three religions compared">{compared.map((c) => <Link key={c.id} href={`/customs/${c.id}`} className={LINK}>{c.title}</Link>)}</Row>}
            {portions.length > 0 && <Row label="Weekly portions">{portions.map((p) => <Link key={p.id} href={`/calendar/${p.id}`} className="tag">{p.name}</Link>)}</Row>}
          </dl>
        </section>
      )}

      <Podcasts episodes={podcastsFor(torah, { holidays: [id] })} />

      <nav aria-label="More holidays" className={`flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t ${LINE} pt-6`}>
        {at > 0 && <Link href={`/holidays/${alike[at - 1].id}`} className="btn"><ArrowLeft className="size-4" aria-hidden />Before: {alike[at - 1].name}</Link>}
        <Link href="/calendar#months" className={`${LINK} max-sm:order-last max-sm:w-full`}>All holidays on the calendar</Link>
        {at < alike.length - 1 && <Link href={`/holidays/${alike[at + 1].id}`} className="btn">Next: {alike[at + 1].name}<ArrowRight className="size-4" aria-hidden /></Link>}
      </nav>
    </TorahPage>
  );
}
