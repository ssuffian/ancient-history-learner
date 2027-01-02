"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { addDays, daysBetween, holidaysFrom, shortDate, type HolidayDate } from "@/lib/torah/calendar";
import { datedRange, dayRange, monthName, monthsFrom, weekday, type MonthOf } from "@/lib/torah/months";
import type { Calendar, Holiday } from "@/lib/torah/schema";
import { useToday } from "@/lib/torah/use-today";
import { cn } from "@/lib/utils";

type Faith = Holiday["faith"];
type Known = Pick<Holiday, "id" | "name" | "line" | "faith">;
const FAITHS: { id: Faith; label: string }[] = [{ id: "jewish", label: "Jewish" }, { id: "christian", label: "Christian" }, { id: "islamic", label: "Muslim" }];
const color = (faith: Faith) => `var(--voice-${faith})`;
const LINK = "text-lapis underline underline-offset-2";
const H2 = "font-display text-[1.75rem] leading-tight font-semibold tracking-tight";
/** This month, and on to the same month next year. */
const YEAR = 13;

/** The holidays laid out month by month, with a small calendar for each month. */
export function HolidayCalendar({ built, calendar, holidays }: { built: string; calendar: Pick<Calendar, "holidays" | "others">; holidays: Known[] }) {
  const day = useToday(built);
  const [shown, setShown] = useState<Faith[]>(["jewish", "christian", "islamic"]);
  const [count, setCount] = useState(YEAR);
  const known = (h: HolidayDate) => holidays.find((x) => x.id === h.holiday)!;
  const all = holidaysFrom(calendar, "0000-01-01");
  const lastMonth = all.reduce((a, h) => (h.start > a ? h.start : a), "").slice(0, 7);
  const months = monthsFrom(all.filter((h) => shown.includes(known(h).faith)), day, count).filter((m) => m.id <= lastMonth);
  const toggle = (f: Faith) => setShown((now) => (now.includes(f) ? now.filter((x) => x !== f) : [...now, f]));

  return (
    <>
      <section aria-labelledby="months" className="space-y-8">
        <div className="space-y-4">
          <h2 id="months" className={`scroll-mt-6 ${H2}`}>Holidays, month by month</h2>
          <div role="group" aria-label="Show holidays of" className="flex flex-wrap gap-2">
            {FAITHS.map((f) => (
              <button key={f.id} type="button" aria-pressed={shown.includes(f.id)} onClick={() => toggle(f.id)} className={cn("inline-flex min-h-10 items-center gap-2 rounded-full border px-4 font-medium", shown.includes(f.id) ? "border-foreground bg-card" : "border-foreground/30 text-foreground/60 line-through")}>
                <span aria-hidden className="size-3 rounded-full" style={{ background: color(f.id), opacity: shown.includes(f.id) ? 1 : 0.35 }} />{f.label}
              </button>
            ))}
          </div>
          <p className="flex flex-wrap gap-x-5 gap-y-1">Or go to: <a href="#names" className={LINK}>Find a holiday by name</a> <a href="#all" className={LINK}>All the Torah readings</a></p>
          <p className="max-w-2xl leading-relaxed text-foreground/80">Jewish and Muslim holidays begin at sundown, the evening before the first colored day. Muslim months begin when the new moon is seen, so those dates can move by a day. <Link href="/holidays/shabbat" className={LINK}>Shabbat</Link>, the Jewish day of rest, comes every week, from Friday evening to Saturday night, so it is not marked.</p>
        </div>
        <ol className="divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
          {months.map((m) => (
            <li key={m.id} className="grid gap-x-12 gap-y-5 py-7 sm:grid-cols-[17.5rem_minmax(0,1fr)]">
              <div className="max-w-80 space-y-2">
                <h3 className="font-display text-xl font-semibold">{monthName(m.id)}</h3>
                <Grid month={m} day={day} known={known} />
              </div>
              <ul aria-label={`Holidays in ${monthName(m.id)}`} className="max-w-2xl space-y-5 sm:pt-9">
                {m.running.map((h) => <li key={h.holiday} className="border-l-4 pl-4 text-foreground/80" style={{ borderColor: color(known(h).faith) }}><Link href={`/holidays/${h.holiday}`} className={LINK}>{known(h).name}</Link> goes on until {shortDate(h.end)}.</li>)}
                {m.starting.map((h) => <Entry key={`${h.holiday}${h.start}`} h={h} x={known(h)} day={day} />)}
                {m.running.length + m.starting.length === 0 && <li className="text-foreground/65">No holidays this month.</li>}
              </ul>
            </li>
          ))}
        </ol>
        {months.at(-1)!.id < lastMonth && <button type="button" onClick={() => setCount((n) => n + 12)} className="inline-flex min-h-10 items-center rounded-full border border-foreground/40 px-4 font-medium hover:border-foreground">Show another year</button>}
      </section>

      <section aria-labelledby="names" className="space-y-5">
        <h2 id="names" className={`scroll-mt-6 ${H2}`}>Find a holiday by name</h2>
        <div className="grid gap-x-10 gap-y-8 sm:grid-cols-3">
          {FAITHS.map((f) => (
            <div key={f.id} className="space-y-2 border-t-2 pt-3" style={{ borderColor: color(f.id) }}>
              <h3 id={f.id} className="font-semibold">{f.label}</h3>
              <ul className="space-y-2">
                {holidays.filter((h) => h.faith === f.id).map((h) => {
                  const date = holidaysFrom(calendar, day).find((d) => d.holiday === h.id);
                  return <li key={h.id}><Link href={`/holidays/${h.id}`} className={LINK}>{h.name}</Link> <span className="block text-sm text-foreground/70">{date ? datedRange(date) : "Every week"}</span></li>;
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function Entry({ h, x, day }: { h: HolidayDate; x: Known; day: string }) {
  const past = h.end < day;
  return (
    <li className={cn("space-y-1 border-l-4 pl-4", past && "opacity-70")} style={{ borderColor: color(x.faith) }}>
      <p className="text-sm font-medium">{x.faith === "islamic" && "About "}{dayRange(h)}{past && " · already past"}</p>
      <h4 className="font-display text-xl font-semibold leading-tight"><Link href={`/holidays/${x.id}`} className="text-lapis hover:underline">{x.name}</Link></h4>
      {!past && <p className="leading-relaxed">{x.line}</p>}
      {!past && <p className="text-sm text-foreground/70">{FAITHS.find((f) => f.id === x.faith)!.label}. {x.faith !== "christian" && `Starts ${weekday(addDays(h.start, -1))} at sundown.`}{h.who && `${h.who}.`}</p>}
    </li>
  );
}

/** The days of one month. The list beside it says the same in words, so screen readers skip this. */
function Grid({ month, day, known }: { month: MonthOf; day: string; known: (h: HolidayDate) => Known }) {
  const here = [...month.running, ...month.starting];
  return (
    <div aria-hidden className="grid grid-cols-7 gap-y-1 text-center text-sm tabular-nums">
      {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <span key={i} className="text-xs leading-6 text-foreground/60">{d}</span>)}
      {month.days.map((iso, i) => {
        // The shortest holiday comes last, so a tap on a feast day inside a long fast opens the feast.
        const on = here.filter((h) => h.start <= iso && iso <= h.end).sort((a, b) => daysBetween(b.start, b.end) - daysBetween(a.start, a.end));
        const style: CSSProperties = { gridColumnStart: i === 0 ? month.blanks + 1 : undefined, background: on.length ? `color-mix(in oklab, ${color(known(on.at(-1)!).faith)} 18%, transparent)` : undefined };
        const inside = (
          <>
            <span className={cn("grid size-7 place-items-center rounded-full", iso === day && "bg-foreground font-semibold text-background", on.length > 0 && "font-semibold")}>{i + 1}</span>
            <span className="absolute inset-x-0 bottom-0 flex flex-col">{on.map((h) => <span key={`${h.holiday}${h.start}`} className="h-1" style={{ background: color(known(h).faith) }} />)}</span>
          </>
        );
        const box = "relative flex h-10 items-start justify-center pt-0.5";
        return on.length ? <Link key={iso} tabIndex={-1} href={`/holidays/${on.at(-1)!.holiday}`} title={known(on.at(-1)!).name} style={style} className={box}>{inside}</Link> : <span key={iso} style={style} className={box}>{inside}</span>;
      })}
    </div>
  );
}
