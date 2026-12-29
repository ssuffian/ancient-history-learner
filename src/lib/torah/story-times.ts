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
  setLabel: string; setText?: string; set: Span[]; setCites: Cite[];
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
const years = (from: number, to: number) => (from === to ? formatYear(from) : `${formatYear(from)} to ${formatYear(to)}`);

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
    const { band, set, written } = s.timeline;
    return {
      id: s.id, title: s.title, line: s.line, href: `/stories/${s.id}`, cites: [],
      setLabel: s.history.label, setText: `By the text’s own count: ${s.torahTime.label}.`, setCites: s.torahTime.cites,
      set: set.map((x) => ({ ...x, label: x.when })),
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
    return {
      id: c.id, title: c.term, line: c.text, cites: c.cites, setLabel: counted ? `${set.label} (${years(set.from!, set.to!)})` : set.label, setCites: set.cites,
      setText: set.from !== undefined && c.when!.group !== "after" && ["beginnings", "family", "egypt", "wilderness"].includes(c.when!.group)
        ? `By the traditional Jewish count from Adam, that is ${years(set.from, set.to!)}. Outside the Bible nothing dates it.` : undefined,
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
