"use client";

import Link from "next/link";
import { daysBetween, holidaysFrom, inDays, longDate, nextSunday, shortDate, startsOn, thisWeek, weeksAfter } from "@/lib/torah/calendar";
import { useToday } from "@/lib/torah/use-today";
import { SundayReading } from "./SundayReading";
import type { CalendarData } from "./CalendarNow";

const LINK = "text-lapis underline underline-offset-2";
const H2 = "font-display text-2xl font-semibold tracking-tight";
/** How far ahead “coming up” goes. */
const MONTH = 31;

/** The home page’s short version of the calendar: this week, the next few, and the holidays within a month. */
export function HomeNow({ built, calendar, portions, holidays, sundays }: Omit<CalendarData, "podcasts">) {
  const day = useToday(built);
  const portion = (id: string) => portions.find((p) => p.id === id)!;
  const holiday = (id: string) => holidays.find((h) => h.id === id)!;
  const now = thisWeek(calendar, day);
  const ahead = holidaysFrom(calendar, day);
  const sunday = nextSunday(sundays, day);
  const ramadan = ahead.find((h) => h.holiday === "ramadan");
  const near = ahead.filter((h) => daysBetween(day, h.start) <= MONTH);
  return (
    <div className="grid gap-x-14 gap-y-12 lg:grid-cols-2">
      <section aria-labelledby="week" className="space-y-5">
        <h2 id="week" className={H2}>This week’s readings</h2>
        <div className="space-y-1">
          <h3 className="font-semibold">Jews, {longDate(now.sabbath)}</h3>
          <p className="text-sm leading-relaxed text-foreground/75">Each week Jews read the next part of the Torah, the first five books of the Hebrew Bible, aloud in synagogue.</p>
        </div>
        {now.week ? now.week.portions.map(portion).map((p) => (
          <div key={p.id} className="space-y-1.5 border-l-4 border-bronze pl-4">
            <h4 className="font-display text-2xl font-semibold"><Link href={`/calendar/${p.id}`} className="text-lapis hover:underline">{p.name}</Link></h4>
            <p className="text-sm text-foreground/70">It means “{p.means}” · {p.reading}</p>
            <p className="font-prose text-xl leading-relaxed">{p.line}</p>
            {p.stories.some((s) => s.ready) && <p>The full story: {p.stories.filter((s) => s.ready).map((s, i) => <span key={s.id}>{i > 0 && ", "}<Link href={`/stories/${s.id}`} className={LINK}>{s.title}</Link></span>)}</p>}
          </div>
        )) : now.holiday ? (
          <p className="font-prose text-xl leading-relaxed">The weekly reading waits for <Link href={`/holidays/${now.holiday.holiday}`} className={LINK}>{holiday(now.holiday.holiday).name}</Link>, which has readings of its own.</p>
        ) : <p>No reading is listed for this week.</p>}
        {sunday && <SundayReading sunday={sunday} />}
        {ramadan && (
          <div className="space-y-1">
            <h3 className="font-semibold">Muslims</h3>
            <p className="text-sm leading-relaxed text-foreground/75">Muslims have no set part for each week. {ramadan.start <= day
              ? <>It is <Link href="/holidays/ramadan" className={LINK}>Ramadan</Link> now, the month when many read or hear the whole Qur’an.</>
              : <>Many read or hear the whole Qur’an in the month of <Link href="/holidays/ramadan" className={LINK}>Ramadan</Link>, which starts {inDays(daysBetween(day, ramadan.start))}.</>}</p>
          </div>
        )}
        <p><Link href="/calendar#cycles" className={LINK}>How each religion reads through the year</Link></p>
        <div className="space-y-2">
          <h3 className="font-semibold">Coming up in the Torah</h3>
          <ol className="divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
            {weeksAfter(calendar, now.sabbath, 3).map((w) => (
              <li key={w.date} className="grid grid-cols-[3.75rem_minmax(0,1fr)] gap-x-3 py-2.5">
                <span className="text-sm leading-6 text-foreground/70">{shortDate(w.date)}</span>
                <span className="leading-6">{w.portions.map(portion).map((p) => <span key={p.id} className="block"><Link href={`/calendar/${p.id}`} className={`${LINK} font-medium`}>{p.name}</Link>. {p.line}</span>)}</span>
              </li>
            ))}
          </ol>
          <p><Link href="/calendar" className={LINK}>The whole calendar</Link></p>
        </div>
      </section>

      <section aria-labelledby="holidays" className="space-y-5">
        <h2 id="holidays" className={H2}>Holidays in the next month</h2>
        {near.length === 0 && <p className="leading-relaxed">None in the next month. The next one is:</p>}
        <ul className="divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
          {(near.length > 0 ? near : ahead.slice(0, 1)).map((h) => {
            const x = holiday(h.holiday);
            return (
              <li key={`${h.holiday}${h.start}`} className="space-y-1 py-4">
                <h3 className="flex flex-wrap items-baseline gap-x-3"><Link href={`/holidays/${x.id}`} className="font-display text-xl font-semibold text-lapis hover:underline">{x.name}</Link> <span className="text-sm text-foreground/70">{inDays(daysBetween(day, h.start))}</span></h3>
                <p className="font-prose text-lg leading-snug">{x.line}</p>
                <p className="text-sm text-foreground/70">{{ christian: "", jewish: "Starts at ", islamic: "Starts " }[x.faith]}{startsOn(h.start, x.faith)}.{h.who && ` ${h.who}.`}</p>
              </li>
            );
          })}
        </ul>
        <p><Link href="/calendar#months" className={LINK}>All the holidays</Link></p>
      </section>
    </div>
  );
}
