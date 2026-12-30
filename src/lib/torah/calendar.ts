import { HEBREW, hebrewVerses, type Cite } from "./cite";
import type { Calendar, Holiday, Sunday, Torah } from "./schema";

type At = [chapter: number, verse: number];
export interface Range { book: string; from: At; to: At }

const bookId = (name: string) => Object.keys(HEBREW).find((id) => HEBREW[id] === name);
const before = (a: At, b: At) => a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1]);

/** "Exodus 1:1-6:1", or whole chapters as a story gives them: "Genesis 6–9". */
export function parseRange(text: string): Range | undefined {
  const m = /^(.+?) (\d+)(?::(\d+))?(?:[-–](?:(\d+):)?(\d+))?$/.exec(text);
  const book = m && bookId(m[1]);
  if (!m || !book) return undefined;
  const chapter = Number(m[2]);
  if (!m[3]) return { book, from: [chapter, 1], to: [Number(m[5] ?? chapter), 999] };
  return { book, from: [chapter, Number(m[3])], to: [Number(m[4] ?? chapter), Number(m[5] ?? m[3])] };
}

export const overlaps = (a: Range, b: Range) => a.book === b.book && before(a.from, b.to) && before(b.from, a.to);

/** A citation as a range, in the Hebrew text's own numbering. */
function citeRange({ sourceId, locus }: Cite): Range | undefined {
  const m = locus ? /(\d+):(\d+)(?:-(\d+))?$/.exec(locus) : null;
  if (!m || !HEBREW[sourceId]) return undefined;
  const [chapter, from, to] = [Number(m[1]), Number(m[2]), Number(m[3] ?? m[2])];
  return { book: sourceId, from: hebrewVerses(sourceId, chapter, from), to: hebrewVerses(sourceId, chapter, to) };
}

/** Everything on the site that comes from the same verses as a reading. */
export function related(torah: Torah, reading: string) {
  const range = parseRange(reading);
  if (!range) throw new Error(`Unreadable reading: ${reading}`);
  const here = (cites: Cite[]) => cites.some((c) => { const r = citeRange(c); return r !== undefined && overlaps(r, range); });
  return {
    stories: torah.stories.filter((s) => { const r = parseRange(s.reference); return r !== undefined && overlaps(r, range); }),
    people: torah.people.filter((p) => here(p.cites)),
    names: torah.names.filter((n) => here(n.torah.cites)),
    neighbors: torah.neighbors.filter((n) => n.says.some((s) => here(s.cites))),
    questions: torah.questions.filter((q) => [...q.steps, ...q.positions].some((p) => here(p.cites))),
  };
}

/** The portions and holidays when a story is read aloud. */
export function readWhen(torah: Torah, story: string) {
  const s = torah.stories.find((x) => x.id === story);
  const range = s && parseRange(s.reference);
  return {
    portions: range ? torah.portions.filter((p) => overlaps(parseRange(p.reading)!, range)) : [],
    holidays: torah.holidays.filter((h) => [...h.tells, ...h.stories].includes(story)),
  };
}

export interface YearItem { name: string; href: string; kind: "portion" | Holiday["faith"]; dates: { start: string; end: string; who?: string }[] }
/** The readings and holidays of `readWhen`, each with its dates from `day` on. */
export function yearItems(torah: Torah, story: string, day: string): YearItem[] {
  const { portions, holidays } = readWhen(torah, story);
  const coming = holidaysFrom(torah.calendar, day);
  return [
    ...portions.map((p) => ({ name: p.name, href: `/calendar/${p.id}`, kind: "portion" as const, dates: p.id === "vezot-haberachah"
      // The last portion has no Sabbath of its own.
      ? coming.filter((d) => d.holiday === "simchat-torah").map(({ start, end }) => ({ start, end, who: "Read on the holiday of Simchat Torah" }))
      : torah.calendar.weeks.filter((w) => w.date >= day && w.portions.includes(p.id)).map((w) => ({ start: w.date, end: w.date })) })),
    // The Sabbath comes every week, so it is not a date in the year.
    ...holidays.filter((h) => h.id !== "shabbat").map((h) => ({ name: h.name, href: `/holidays/${h.id}`, kind: h.faith, dates: coming.filter((d) => d.holiday === h.id).map(({ start, end, who }) => ({ start, end, who })) })),
  ];
}

/** Podcast episodes on a weekly portion, a holiday or a story, newest first. */
export const podcastsFor = (torah: Pick<Torah, "podcasts">, on: { portions?: string[]; holidays?: string[]; story?: string }) =>
  torah.podcasts
    .filter((p) => p.portions.some((x) => on.portions?.includes(x)) || p.holidays.some((x) => on.holidays?.includes(x)) || (on.story !== undefined && p.stories.includes(on.story)))
    .sort((a, b) => b.date.localeCompare(a.date));

const DAY = 86_400_000;
const at = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
export const addDays = (iso: string, n: number) => new Date(at(iso) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((at(b) - at(a)) / DAY);
export const longDate = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(at(iso));
export const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(at(iso));

/** Today where the code runs, as a calendar date. */
export function today(now = new Date()): string {
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
}

/** The coming Sabbath, unless a holiday takes the portion's place that week. */
export function thisWeek(calendar: Calendar, day: string) {
  const sabbath = addDays(day, 6 - new Date(at(day)).getUTCDay());
  return { sabbath, week: calendar.weeks.find((w) => w.date === sabbath), holiday: calendar.holidays.find((h) => h.start <= sabbath && sabbath <= h.end) };
}
/** The coming Sunday’s Gospel reading, or today’s. */
export const nextSunday = (list: Sunday[], day: string) => list.find((s) => s.date >= day && daysBetween(day, s.date) < 7);
export const weeksAfter = (calendar: Calendar, day: string, count: number) => calendar.weeks.filter((w) => w.date > day).slice(0, count);
export type HolidayDate = Calendar["others"][number];
/** Every holiday that is not over yet, of all three religions, in order. */
export const holidaysFrom = (calendar: Pick<Calendar, "holidays" | "others">, day: string): HolidayDate[] =>
  [...calendar.holidays, ...calendar.others].filter((h) => h.end >= day).sort((a, b) => a.start.localeCompare(b.start));
/** When a holiday starts, in words. Jewish and Muslim days begin the evening before. */
export function startsOn(start: string, faith: Holiday["faith"]): string {
  if (faith === "christian") return longDate(start);
  const eve = `sundown on ${longDate(addDays(start, -1))}`;
  return faith === "islamic" ? `about ${eve}. The exact day depends on when the new moon is seen` : eve;
}

export function inDays(n: number): string {
  if (n <= 0) return "now";
  if (n === 1) return "tomorrow";
  return n < 14 ? `in ${n} days` : n < 60 ? `in ${Math.round(n / 7)} weeks` : `in ${Math.round(n / 30.4)} months`;
}
