import { addDays, type HolidayDate } from "./calendar";

export interface MonthOf { id: string; days: string[]; blanks: number; starting: HolidayDate[]; running: HolidayDate[] }

/** Whole months from the one that holds `day`. A holiday belongs to the month it starts in, and is "running" in a later one. */
export function monthsFrom(dates: HolidayDate[], day: string, count: number): MonthOf[] {
  const [year, month] = day.split("-").map(Number);
  return Array.from({ length: count }, (_, i) => {
    const first = new Date(Date.UTC(year, month - 1 + i, 1));
    const last = new Date(Date.UTC(year, month + i, 0)).getUTCDate();
    const start = first.toISOString().slice(0, 10);
    const id = start.slice(0, 7);
    const days = Array.from({ length: last }, (_, d) => addDays(start, d));
    return {
      id, days, blanks: first.getUTCDay(),
      starting: dates.filter((h) => h.start.startsWith(id)),
      running: dates.filter((h) => h.start < start && h.end >= start),
    };
  });
}

/** "Sat, Jan 23", or "Thu, Apr 22 to Thu, Apr 29". */
export function dayRange({ start, end }: Pick<HolidayDate, "start" | "end">): string {
  const say = (iso: string) => new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).format(Date.parse(`${iso}T00:00:00Z`));
  return start === end ? say(start) : `${say(start)} to ${say(end)}`;
}
/** The same with the year, or with both years when it runs past New Year. */
export function datedRange({ start, end }: Pick<HolidayDate, "start" | "end">): string {
  const [a, b] = [start.slice(0, 4), end.slice(0, 4)];
  return a === b ? `${dayRange({ start, end })}, ${a}` : `${dayRange({ start, end: start })}, ${a} to ${dayRange({ start: end, end })}, ${b}`;
}
export const weekday = (iso: string) => new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" }).format(Date.parse(`${iso}T00:00:00Z`));
export const monthName = (id: string) => new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(Date.parse(`${id}-01T00:00:00Z`));
