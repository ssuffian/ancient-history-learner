"use client";

import Link from "next/link";
import { daysBetween, holidaysFrom, inDays, longDate, nextSunday, podcastsFor, shortDate, startsOn, thisWeek, weeksAfter } from "@/lib/torah/calendar";
import type { Calendar, Holiday, Podcast, Portion, Sunday } from "@/lib/torah/schema";
import { useToday } from "@/lib/torah/use-today";
import { Podcasts } from "./Podcasts";
import { SundayReading } from "./SundayReading";

const LINK = "text-lapis underline underline-offset-2";
const H2 = "font-display text-2xl font-semibold tracking-tight";

export interface CalendarData {
  /** The day the page was built. */
  built: string;
  calendar: Calendar;
  portions: (Pick<Portion, "id" | "name" | "hebrew" | "means" | "reading" | "line"> & { stories: { id: string; title: string; ready: boolean }[] })[];
  holidays: Pick<Holiday, "id" | "name" | "line" | "faith">[];
  podcasts: Podcast[];
  sundays: Sunday[];
}

/** The parts of the calendar that depend on what day it is for the reader. */
export function CalendarNow({ built, calendar, portions, holidays, podcasts, sundays }: CalendarData) {
  const day = useToday(built);
  const portion = (id: string) => portions.find((p) => p.id === id)!;
  const holiday = (id: string) => holidays.find((h) => h.id === id)!;
  const now = thisWeek(calendar, day);
  const sunday = nextSunday(sundays, day);
  const next = holidaysFrom(calendar, day)[0];
  return (
    <>
      <section aria-labelledby="week" className="space-y-6">
        <div className="space-y-1">
          <h2 id="week" className={H2}>This week</h2>
          <h3 className="pt-3 font-semibold">Jews, {longDate(now.sabbath)}</h3>
          <p className="max-w-2xl text-sm leading-relaxed text-foreground/75">Each week Jews read the next part of the Torah, the first five books of the Hebrew Bible, aloud in synagogue.</p>
        </div>
        {now.week ? (
          <>
            <div className="space-y-10">
              {now.week.portions.map(portion).map((p) => {
                return (
                  <article key={p.id} className="space-y-3 border-l-4 border-bronze pl-5">
                    <h4 className="font-display text-3xl font-semibold"><Link href={`/calendar/${p.id}`} className="text-lapis hover:underline">{p.name}</Link> <span lang="he" dir="rtl" className="text-2xl font-normal text-foreground/70">{p.hebrew}</span></h4>
                    <p className="text-sm text-foreground/70">“{p.means}” · {p.reading}</p>
                    <p className="max-w-2xl font-prose text-xl leading-relaxed">{p.line}</p>
                    {p.stories.length > 0 && (
                      <p className="flex flex-wrap gap-x-5 gap-y-1">
                        <span className="text-foreground/70">Part of:</span>
                        {p.stories.map((s) => s.ready ? <Link key={s.id} href={`/stories/${s.id}`} className={LINK}>{s.title}</Link> : <span key={s.id}>{s.title}</span>)}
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
          <p className="max-w-2xl font-prose text-xl leading-relaxed">The weekly portion waits for <Link href={`/holidays/${now.holiday.holiday}`} className={LINK}>{holiday(now.holiday.holiday).name}</Link>, which has readings of its own.</p>
        ) : <p>No reading is listed for this week.</p>}
        {sunday && <SundayReading sunday={sunday} />}
        {next && (
          <p className="max-w-2xl leading-relaxed"><strong className="font-semibold">{next.start <= day ? "Holiday now" : "Next holiday"}:</strong> <Link href={`/holidays/${next.holiday}`} className={`${LINK} font-medium`}>{holiday(next.holiday).name}</Link>{next.start > day && `, ${inDays(daysBetween(day, next.start))}`}. {holiday(next.holiday).line} {{ christian: "It is on ", jewish: "It starts at ", islamic: "It starts " }[holiday(next.holiday).faith]}{startsOn(next.start, holiday(next.holiday).faith)}. <a href="#months" className={LINK}>All the holidays</a></p>
        )}
      </section>

      <Podcasts episodes={podcastsFor({ podcasts }, now.week ? { portions: now.week.portions } : { holidays: now.holiday ? [now.holiday.holiday] : [] })} />
    </>
  );
}

/** The next eight weekly readings. */
export function WeeksAhead({ built, calendar, portions }: Pick<CalendarData, "built" | "calendar" | "portions">) {
  const portion = (id: string) => portions.find((p) => p.id === id)!;
  const ahead = weeksAfter(calendar, thisWeek(calendar, useToday(built)).sabbath, 8);
  return (
    <section aria-labelledby="ahead" className="space-y-4">
      <h2 id="ahead" className={H2}>Torah readings coming up</h2>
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
  );
}
