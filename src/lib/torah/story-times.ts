import type { KnowledgeBase } from "../content";
import { formatYear } from "../format";
import type { Cite } from "./cite";
import { storyLine } from "./line";
import type { ReadyStory, Torah } from "./schema";

export interface Span { from: number; to: number; label: string; title?: string; guess: boolean; text?: string; cites: Cite[] }
export interface Kept { name: string; when: string; text: string; cites: Cite[]; href?: string }
/** One story on the story timeline: when it is set, and when it was written. */
export interface StoryTime {
  id: string; title: string; line: string; href?: string; cites: Cite[];
  /** Biblical: when the story takes place, as its own book tells it. */
  setLabel: string; setText?: string; set: Span[]; setCites: Cite[];
  /** Modern scholarship: what historians say about that time. */
  history?: { label: string; text?: string; cites: Cite[]; spans: Span[] };
  wroteLabel: string; wrote: Span; wroteMore: Span[];
  /** What people still do because of it. */
  kept: Kept[];
}
export interface StoryTimeGroup { id: string; label: string; note?: string; stories: StoryTime[] }

export const FIRST = -3800, LAST = 2000;
/** The first two thousand years and the last eighteen hundred are squeezed, to leave room where most stories are. */
const STOPS = [[FIRST, 0], [-1800, 14], [200, 88], [LAST, 100]] as const;
export function place(year: number): number {
  const y = Math.min(LAST, Math.max(FIRST, year));
  const i = STOPS.findIndex(([to], n) => n > 0 && y <= to);
  const [[y1, p1], [y2, p2]] = [STOPS[i - 1], STOPS[i]];
  return p1 + ((y - y1) / (y2 - y1)) * (p2 - p1);
}
const years = (from: number, to: number) => (from === to ? formatYear(from) : to < 0 ? `${-from}–${-to} BCE` : `${formatYear(from)} to ${formatYear(to)}`);

const reach = (xs: Span[]) => `${xs.some((x) => x.guess) ? "about " : ""}${years(Math.min(...xs.map((x) => x.from)), Math.max(...xs.map((x) => x.to)))}`;

/** Every story we tell or have a card for, in groups, in the order they are set. */
export function storyTimes(torah: Torah, kb: KnowledgeBase): StoryTimeGroup[] {
  const books = new Map((torah.books ?? []).map((b) => [b.id, b]));
  const cards = (torah.cards ?? []).filter((c) => c.when);
  const kept = (story: string): Kept[] => {
    const customs = (torah.traditions ?? []).filter((t) => t.story === story);
    const days = torah.holidays.filter((h) => h.tells.includes(story) && !customs.some((t) => t.holiday === h.id));
    return [
      ...customs.map((t) => ({ name: t.name, when: t.when, text: t.text, cites: t.cites, href: t.holiday && `/holidays/${t.holiday}` })),
      ...days.map((h) => ({ name: h.name, when: h.when, text: h.line, cites: h.story[0].cites, href: `/holidays/${h.id}` })),
    ];
  };

  const told = (s: ReadyStory): StoryTime => {
    const { band, written } = s.timeline;
    const spans = s.timeline.set.map((x) => ({ ...x, label: x.when }));
    const counted = spans.filter((x) => x.voice !== "scholars");
    // Many books name a king and give no year. Then the bar needs the historians' years for that king.
    const set = counted.length > 0 ? counted : spans;
    const apart = set.every((x, i) => i === 0 || x.from > set[i - 1].to || x.to < set[i - 1].from);
    const inYears = counted.length === 0 ? reach(set) : apart ? set.map((x) => x.when.replace(/^About/, "about")).join(", or ") : undefined;
    return {
      id: s.id, title: s.title, line: s.line, href: `/stories/${s.id}`, cites: [],
      setLabel: inYears ? `${s.torahTime.label} (${inYears})` : s.torahTime.label, setCites: s.torahTime.cites,
      setText: counted.length > 0 ? s.torahTime.text : `${s.torahTime.text} The years in brackets are the ones historians give for that time.`,
      set, history: { ...s.history, spans: spans.filter((x) => x.voice === "scholars") },
      wroteLabel: s.written?.label ?? years(band.from, band.to),
      wrote: { from: band.from, to: band.to, label: band.label, guess: true, text: s.written?.short, cites: [] },
      wroteMore: written.map((x) => ({ ...x, label: x.when })),
      kept: kept(s.id),
    };
  };
  const carded = (c: (typeof cards)[number]): StoryTime => {
    const { set, wrote } = c.when!, b = books.get(wrote)!;
    // “Year 2023 from Adam” alone looks like a year of our own time.
    const counted = set.from !== undefined && /from Adam/.test(set.label);
    const early = set.from !== undefined && ["beginnings", "family", "egypt", "wilderness"].includes(c.when!.group);
    return {
      id: c.id, title: c.term, line: c.text, cites: c.cites, setLabel: counted ? `${set.label} (${years(set.from!, set.to!)})` : set.label, setCites: set.cites,
      setText: early ? `By the traditional Jewish count from Adam, that is ${years(set.from!, set.to!)}.` : undefined,
      history: early ? { label: "No outside evidence", text: "Nothing outside the Bible dates this story.", cites: [], spans: [] } : undefined,
      set: set.from === undefined ? [] : [{ from: set.from, to: set.to!, label: set.label, guess: set.guess, cites: [] }],
      wroteLabel: b.label, wrote: { from: b.from, to: b.to, label: b.name, guess: true, text: b.text, cites: b.cites }, wroteMore: [],
      kept: kept(c.term),
    };
  };

  const full = new Map(torah.stories.filter((s): s is ReadyStory => s.status === "ready").map((s) => [s.id, s]));
  const start = (s: StoryTime) => s.set[0]?.from ?? Infinity;
  const groups = storyLine(torah, kb).map((g) => ({
    id: g.id, label: g.label, note: g.note,
    stories: [...g.stories.flatMap((x) => { const s = full.get(x.id); return s ? [told(s)] : []; }), ...cards.filter((c) => c.when!.group === g.id).map(carded)]
      .sort((a, b) => (start(a) === start(b) ? 0 : start(a) - start(b))),
  }));
  return [...groups, { id: "after", label: "After the Bible", note: "Later stories that many people know", stories: cards.filter((c) => c.when!.group === "after").map(carded) }].filter((g) => g.stories.length > 0);
}
