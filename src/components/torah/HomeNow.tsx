"use client";

import Link from "next/link";
import { daysBetween, holidaysFrom, inDays, thisWeek } from "@/lib/torah/calendar";
import { useToday } from "@/lib/torah/use-today";
import type { CalendarData } from "./CalendarNow";

const LINK = "text-lapis underline underline-offset-2";

/** A few lines of the calendar for the front page: the holidays now and next, and this week’s Torah reading. */
export function HomeNow({ built, calendar, portions, holidays }: Pick<CalendarData, "built" | "calendar" | "holidays"> & { portions: { id: string; name: string }[] }) {
  const day = useToday(built);
  const { week } = thisWeek(calendar, day);
  const list = holidaysFrom(calendar, day);
  // All that are on now, and the next two.
  const near = [...list.filter((h) => h.start <= day), ...list.filter((h) => h.start > day).slice(0, 2)];
  return (
    <ul className="space-y-1.5">
      {near.map((h) => (
        <li key={`${h.holiday}${h.start}`}><Link href={`/holidays/${h.holiday}`} className={LINK}>{holidays.find((x) => x.id === h.holiday)!.name}</Link> <span className="text-sm text-foreground/70">{inDays(daysBetween(day, h.start))}{h.who && `. ${h.who}.`}</span></li>
      ))}
      {week && <li>{week.portions.map((id, i) => <span key={id}>{i > 0 && ", "}<Link href={`/calendar/${id}`} className={LINK}>{portions.find((p) => p.id === id)!.name}</Link></span>)} <span className="text-sm text-foreground/70">this week’s Torah reading</span></li>}
    </ul>
  );
}
