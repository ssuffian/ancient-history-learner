import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Podcasts } from "@/components/torah/Podcasts";
import { TorahPage } from "@/components/torah/TorahPage";
import { addDays, daysBetween, holidaysFrom, inDays, longDate, podcastsFor, related, shortDate, thisWeek, today, weeksAfter } from "@/lib/torah/calendar";
import { loadTorah } from "@/lib/torah/load";

export const metadata: Metadata = { title: "Calendar", description: "This week’s Torah portion and the next holidays, tied to the stories." };

const LINK = "text-lapis underline underline-offset-2";
const H2 = "font-display text-2xl font-semibold tracking-tight";
const BOOKS = ["Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy"];

export default async function CalendarPage() {
  await connection();
  const torah = await loadTorah();
  const { calendar } = torah;
  const day = today();
  const portion = (id: string) => torah.portions.find((p) => p.id === id)!;
  const holiday = (id: string) => torah.holidays.find((h) => h.id === id)!;
  const now = thisWeek(calendar, day);
  const ahead = weeksAfter(calendar, now.sabbath, 8);
  const soon = holidaysFrom(calendar, day).slice(0, 5);
  return (
    <TorahPage title="Calendar" intro="What is being read this week, which holidays are coming, and the stories behind them." filter={false}>
      <section aria-labelledby="week" className="space-y-6">
        <div className="space-y-1">
          <h2 id="week" className={H2}>This week</h2>
          <p className="text-foreground/70">For the Sabbath of {longDate(now.sabbath)}</p>
        </div>
        {now.week ? (
          <>
            <div className="space-y-10">
              {now.week.portions.map(portion).map((p) => {
                const { stories } = related(torah, p.reading);
                return (
                  <article key={p.id} className="space-y-3 border-l-4 border-bronze pl-5">
                    <h3 className="font-display text-3xl font-semibold"><Link href={`/calendar/${p.id}`} className="text-lapis hover:underline">{p.name}</Link> <span lang="he" dir="rtl" className="text-2xl font-normal text-foreground/70">{p.hebrew}</span></h3>
                    <p className="text-sm text-foreground/70">“{p.means}” · {p.reading}</p>
                    <p className="max-w-2xl font-prose text-xl leading-relaxed">{p.line}</p>
                    {stories.length > 0 && (
                      <p className="flex flex-wrap gap-x-5 gap-y-1">
                        <span className="text-foreground/70">Part of:</span>
                        {stories.map((s) => s.status === "ready" ? <Link key={s.id} href={`/stories/${s.id}`} className={LINK}>{s.title}</Link> : <span key={s.id}>{s.title}</span>)}
                      </p>
                    )}
                    <Link href={`/calendar/${p.id}`} className="inline-flex min-h-11 items-center rounded-sm bg-foreground px-5 font-medium text-background hover:opacity-90">Read about {p.name}</Link>
                  </article>
                );
              })}
            </div>
            <p className="text-sm text-foreground/70">From the Prophets this week: {now.week.haftarah}{now.week.special ? `. It is also ${now.week.special}.` : ""}</p>
          </>
        ) : now.holiday ? (
          <p className="max-w-2xl font-prose text-xl leading-relaxed">The weekly portion waits for <Link href={`/calendar/${now.holiday.holiday}`} className={LINK}>{holiday(now.holiday.holiday).name}</Link>, which has readings of its own.</p>
        ) : <p>No reading is listed for this week.</p>}
      </section>

      <Podcasts episodes={podcastsFor(torah, now.week ? { portions: now.week.portions } : { holidays: now.holiday ? [now.holiday.holiday] : [] })} />

      <section aria-labelledby="holidays" className="space-y-4">
        <h2 id="holidays" className={H2}>Holidays coming up</h2>
        <ul className="divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
          {soon.map((h) => {
            const x = holiday(h.holiday);
            return (
              <li key={h.start} className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[15rem_minmax(0,1fr)]">
                <div>
                  <h3 className="font-display text-xl font-semibold"><Link href={`/calendar/${x.id}`} className="text-lapis hover:underline">{x.name}</Link></h3>
                  <p className="text-sm text-foreground/70">{inDays(daysBetween(day, h.start))}</p>
                </div>
                <div className="space-y-1">
                  <p className="font-prose text-lg leading-snug">{x.line}</p>
                  <p className="text-sm text-foreground/70">Starts at sundown on {longDate(addDays(h.start, -1))}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="ahead" className="space-y-4">
        <h2 id="ahead" className={H2}>The weeks ahead</h2>
        <ol className="divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
          {ahead.map((w) => (
            <li key={w.date} className="grid gap-x-8 gap-y-1 py-3 sm:grid-cols-[5rem_10rem_minmax(0,1fr)]">
              <span className="text-foreground/70">{shortDate(w.date)}</span>
              <span className="flex flex-wrap gap-x-3">{w.portions.map(portion).map((p) => <Link key={p.id} href={`/calendar/${p.id}`} className={`${LINK} font-medium`}>{p.name}</Link>)}</span>
              <span className="text-foreground/85">{w.portions.map((id) => portion(id).line).join(" ")}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="all" className="space-y-4">
        <h2 id="all" className={H2}>All the portions</h2>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          {BOOKS.map((b) => (
            <div key={b} className="space-y-2 border-t border-[var(--limestone-line)] pt-3">
              <h3 className="font-semibold">{b}</h3>
              <ul className="space-y-1">
                {torah.portions.filter((p) => p.reading.startsWith(b)).map((p) => <li key={p.id}><Link href={`/calendar/${p.id}`} className={LINK}>{p.name}</Link></li>)}
              </ul>
            </div>
          ))}
        </div>
        <p className="max-w-2xl text-sm text-foreground/70">Dates are for communities outside Israel, where some holidays last a day longer and the portions can run a week behind. They come from {calendar.source}.</p>
      </section>
    </TorahPage>
  );
}
