"use client";

import Link from "next/link";
import { daysBetween, holidaysFrom, inDays, shortDate } from "@/lib/torah/calendar";
import { useToday } from "@/lib/torah/use-today";
import type { CalendarData } from "./CalendarNow";

const LINK = "text-lapis underline underline-offset-2";

/** A few lines of the calendar for the front page: the holidays now and next, and the next Torah reading. */
export function HomeNow({ built, calendar, portions, holidays }: Pick<CalendarData, "built" | "calendar" | "holidays"> & { portions: { id: string; name: string; line: string }[] }) {
  const day = useToday(built);
  // A holiday can take the place of a week’s reading, so this may be later than the coming Sabbath.
  const next = calendar.weeks.find((w) => w.date >= day);
  const list = holidaysFrom(calendar, day);
  // All that are on now, and the next two.
  const near = [...list.filter((h) => h.start <= day), ...list.filter((h) => h.start > day).slice(0, 2)];
  return (
    <ul className="space-y-1.5">
      {near.map((h) => (
        <li key={`${h.holiday}${h.start}`}><Link href={`/holidays/${h.holiday}`} className={LINK}>{holidays.find((x) => x.id === h.holiday)!.name}</Link> <span className="text-sm text-foreground/70">{inDays(daysBetween(day, h.start))}{h.who && `. ${h.who}.`}</span></li>
      ))}
      {next && (
        <li><span className="text-sm text-foreground/70">Next Torah reading, {shortDate(next.date)}:</span>{" "}
          {next.portions.map((id) => portions.find((p) => p.id === id)!).map((p, i) => <span key={p.id}>{i > 0 && " "}<Link href={`/calendar/${p.id}`} className={LINK}>{p.name}</Link>. {p.line}</span>)}</li>
      )}
    </ul>
  );
}
