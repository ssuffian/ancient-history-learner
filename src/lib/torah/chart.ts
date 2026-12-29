import type { Cite } from "./cite";
import { years } from "./line";
import type { Clue, Gap, Timeline, TorahPerson } from "./schema";

/**
 * The chart of everyone's lives at /timeline.
 *
 * Two counts share one scroll. `text` years run from Adam, by the numbers in the Hebrew Bible.
 * `history` years are BCE (negative) and CE. They are never converted into each other: the first
 * stretch simply ends where the second begins, at the moment Solomon follows David.
 */
export type Count = "text" | "history";
export interface Spot { count: Count; year: number }

/** One generation, for people placed by counting from a relative. */
export const GENERATION = 30;
/** How long to draw a life whose length nobody gives. */
export const LIFETIME = 70;

export interface ChartPerson {
  id: string; name: string; short: string; gender: "m" | "f";
  father?: string; mother?: string; partners: string[];
  note?: string; cites: Cite[];
  count: Count; from: number; to: number;
  /** Ends of the bar that are estimates. */
  about: ("from" | "to")[];
  /** Set when no source gives a date, and a rule chose the place. Says how, in words. */
  guess?: string;
  /** The dates, in words. */
  when: string;
  raised: boolean; living: boolean; side: boolean;
  ends?: string;
  /** Their own page, if they have one. */
  href?: string;
}
export interface Chart { people: ChartPerson[]; gaps: Gap[]; main: string[]; thisYear: number }

type Node = { id: string; name: string; father?: string; mother?: string; partners: string[]; raised?: boolean };
const parentsOf = (p: Node) => [p.father, p.mother].filter((x): x is string => Boolean(x));

/**
 * Where to draw people nobody dates. The rules are tried in order, and each uses only people
 * who already have a place:
 *  1. what the text says about them (a clue);
 *  2. beside a dated brother or sister;
 *  3. evenly spaced between a relative above and a relative below;
 *  4. one generation before a child, or after a parent;
 *  5. beside a partner.
 */
export function place(people: Node[], known: Map<string, Spot>, clues: Clue[], adultIn: Map<string, Spot>): Map<string, Spot & { why?: string }> {
  const by = new Map(people.map((p) => [p.id, p]));
  const kids = new Map<string, string[]>();
  for (const p of people) for (const x of parentsOf(p)) kids.set(x, [...(kids.get(x) ?? []), p.id]);
  const at = new Map<string, Spot & { why?: string }>(known);
  const name = (id: string) => by.get(id)!.name;
  const parent = (p: Node) => parentsOf(p).map((x) => at.get(x)).filter((x) => x !== undefined).sort((a, b) => b.year - a.year)[0];
  const set = (id: string, s: Spot, why: string) => at.set(id, { count: s.count, year: Math.round(s.year), why });

  for (const [id, s] of adultIn) if (!at.has(id)) set(id, { ...s, year: s.year - GENERATION }, `was grown up by then, so the bar starts ${GENERATION} years earlier.`);
  for (const c of clues) {
    if (at.has(c.id)) continue;
    if (c.alive !== undefined) set(c.id, { count: "text", year: c.alive - GENERATION }, `${c.why} So the bar starts ${GENERATION} years earlier.`);
    else {
      const other = at.get((c.with ?? c.before ?? c.after)!);
      if (!other) continue;
      const up = parent(by.get(c.id)!);
      set(c.id, {
        count: other.count,
        year: c.with ? other.year : c.after ? other.year + GENERATION : up ? (up.year + other.year) / 2 : other.year - 2 * GENERATION,
      }, c.why);
    }
  }

  /** Dated, or placed by what a text says: better to measure from than someone placed by another rule. */
  const firm = new Set([...known.keys(), ...adultIn.keys(), ...clues.map((c) => c.id)]);
  const weight = (id: string) => (firm.has(id) ? 100 : 0) + (kids.get(id)?.length ?? 0);
  /** The nearest placed relative straight up or down the family, and the people on the way there. */
  const nearest = (id: string, next: (x: string) => string[]) => {
    const seen = new Set([id]);
    for (let level: string[][] = [[id]]; level.length > 0;) {
      const steps = level.flatMap((path) => next(path.at(-1)!).filter((x) => !seen.has(x)).map((x) => ({ x, path })));
      const hit = steps.filter((s) => at.has(s.x)).sort((a, b) => weight(b.x) - weight(a.x))[0];
      if (hit) return { id: hit.x, path: hit.path.slice(1) };
      for (const s of steps) seen.add(s.x);
      level = steps.map((s) => [...s.path, s.x]);
    }
    return undefined;
  };
  const up = (id: string) => parentsOf(by.get(id)!).filter((x) => by.has(x));
  const down = (id: string) => kids.get(id) ?? [];
  const siblings = (p: Node) => people.filter((x) => x.id !== p.id && parentsOf(x).some((y) => parentsOf(p).includes(y)));

  for (const p of people) {
    if (at.has(p.id)) continue;
    const beside = siblings(p).filter((s) => known.has(s.id) && known.get(s.id)!.count === (parent(p)?.count ?? known.get(s.id)!.count));
    if (beside.length > 0) set(p.id, known.get(beside[0].id)!, `No date is given. ${beside.length > 1 ? "Placed with" : "Placed beside"} ${name(beside[0].id)}, who has the same parent.`);
  }
  for (const p of people) {
    if (at.has(p.id)) continue;
    const a = nearest(p.id, up), b = nearest(p.id, down);
    if (!a || !b) continue;
    const s = at.get(a.id)!, e = at.get(b.id)!;
    if (s.count !== e.count) continue;
    // Everyone between the same two people is placed at once, so the steps come out even.
    const chain = [...[...a.path].reverse(), p.id, ...b.path];
    const step = (e.year - s.year) / (chain.length + 1);
    chain.forEach((id, i) => set(id, { count: s.count, year: s.year + step * (i + 1) },
      chain.length > 1
        ? `No date is given. The ${chain.length} people between ${name(a.id)} and ${name(b.id)} are spaced evenly.`
        : `No date is given. Placed halfway between ${name(a.id)} and ${name(b.id)}.`));
  }
  for (let moved = true; moved;) {
    moved = false;
    for (const p of people) {
      if (at.has(p.id)) continue;
      const above = parent(p);
      const child = down(p.id).map((x) => ({ id: x, s: at.get(x) })).filter((x) => x.s).sort((x, y) => x.s!.year - y.s!.year)[0];
      const partner = p.partners.find((x) => at.has(x));
      if (child?.s) set(p.id, { ...child.s, year: child.s.year - GENERATION }, `No date is given. Placed one generation, ${GENERATION} years, before ${name(child.id)}.`);
      else if (above) set(p.id, { ...above, year: above.year + GENERATION }, `No date is given. Placed one generation, ${GENERATION} years, after ${name(parentsOf(p).find((x) => at.get(x) === above)!)}.`);
      else if (partner) set(p.id, at.get(partner)!, `No date is given. Placed beside ${name(partner)}.`);
      else continue;
      moved = true;
    }
  }
  return at;
}

const textYears = (from: number, to: number, tradition: boolean) =>
  `Lived ${to - from} years, from year ${from} to year ${to} on the count from Adam${tradition ? ", as the rabbis read it" : ""}`;

/** Everyone, with a place on the chart. */
export function buildChart(tree: TorahPerson[], t: Timeline, pages: Set<string>, thisYear: number): Chart {
  const dates = new Map(t.dates.map((d) => [d.id, d]));
  const nodes: Node[] = [...tree, ...t.people];
  const known = new Map<string, Spot>();
  const adult = new Map<string, Spot>();
  for (const p of tree) {
    const d = dates.get(p.id);
    if (d?.from !== undefined) known.set(p.id, { count: d.basis ? "text" : "history", year: d.from });
    else if (p.born !== undefined) known.set(p.id, { count: "text", year: p.born });
  }
  for (const p of t.people) {
    if (p.from !== undefined) known.set(p.id, { count: "history", year: p.from });
    else if (p.alive !== undefined) adult.set(p.id, { count: "history", year: p.alive });
  }
  const at = place(nodes, known, t.clues, adult);
  const missing = nodes.filter((p) => !at.has(p.id));
  if (missing.length > 0) throw new Error(`No place on the timeline for: ${missing.map((p) => p.id).join(", ")}`);

  const people: ChartPerson[] = nodes.map((node) => {
    const p = node as TorahPerson & Partial<Timeline["people"][number]>;
    const spot = at.get(p.id)!;
    const d = dates.get(p.id);
    const given = d ?? p;
    const shows = given.shows ?? "life";
    const length = p.span;
    const end = given.to ?? (p.living ? thisYear : spot.year + (length ?? LIFETIME));
    const guess = known.has(p.id) ? undefined : p.alive !== undefined ? `Alive around ${years(p.alive, p.alive)}, and no birth date is known. The bar starts ${GENERATION} years before that.` : spot.why;
    const about = [...(given.about ?? [])];
    // A birth year without a length of life: the end is open.
    if (!guess && given.to === undefined && length === undefined && !p.living) about.push("to");
    const when = p.when
      ?? (guess ? (length !== undefined ? `Lived ${length} years. The birth year is not known` : p.alive !== undefined ? `Alive around ${years(p.alive, p.alive)}` : "No date is known")
        : spot.count === "text"
          ? given.to === undefined && length === undefined ? `Born in year ${spot.year} on the count from Adam. The length of life is not given` : textYears(spot.year, end, (d?.basis ?? p.basis) === "tradition")
          : `${shows === "king" ? (p.gender === "f" ? "Ruled as queen" : "Ruled as king") : shows === "leader" ? "Leader" : "Lived"} ${about.length > 0 ? "about " : ""}${years(spot.year, end)}`);
    const inTree = tree.some((x) => x.id === p.id);
    return {
      id: p.id, name: p.name, short: p.short ?? p.name, gender: p.gender, father: p.father, mother: p.mother, partners: p.partners,
      note: [p.note, d?.text].filter(Boolean).join(" ") || undefined, cites: [...p.cites, ...(d?.cites ?? [])].filter((c, i, all) => all.findIndex((x) => x.sourceId === c.sourceId && x.locus === c.locus) === i),
      count: spot.count, from: spot.year, to: end, about, guess, when,
      raised: p.raised ?? false, living: p.living ?? false, side: p.side ?? false, ends: p.ends,
      href: inTree ? `/tree/${p.id}` : pages.has(p.id) ? `/people/${p.id}` : undefined,
    };
  });
  return { people, gaps: t.gaps, main: mainPeople(people, t), thisYear };
}

/** Father to son from `from` down to `to`; through the mother where there is no father on record. */
export function lineBetween(people: Pick<ChartPerson, "id" | "father" | "mother">[], from: string, to: string, gaps: Gap[] = []): string[] {
  const by = new Map(people.map((p) => [p.id, p]));
  const climb = (id: string, seen: Set<string>): string[] | undefined => {
    if (id === from) return [id];
    if (seen.has(id)) return undefined;
    seen.add(id);
    const p = by.get(id);
    for (const x of [p?.father, p?.mother, ...gaps.filter((g) => g.to === id).map((g) => g.from)])
      if (x) { const line = climb(x, seen); if (line) return [...line, id]; }
    return undefined;
  };
  return climb(to, new Set()) ?? [];
}

/** The people shown from the start: the main lines, and a few beside them. */
function mainPeople(people: ChartPerson[], t: Timeline): string[] {
  const later = t.people.filter((p) => !p.side).map((p) => p.id);
  return [...new Set([...t.lines.flatMap((l) => lineBetween(people, l.from, l.to, t.gaps)), ...t.main, ...later])];
}

/** Everyone above this person, through the gaps too. */
export function ancestors(chart: Pick<Chart, "people" | "gaps">, id: string): Set<string> {
  const by = new Map(chart.people.map((p) => [p.id, p]));
  const found = new Set<string>();
  const queue = [id];
  for (let at = queue.pop(); at; at = queue.pop()) {
    if (found.has(at)) continue;
    found.add(at);
    const p = by.get(at);
    for (const x of [p?.father, p?.mother, ...chart.gaps.filter((g) => g.to === at).map((g) => g.from)]) if (x) queue.push(x);
  }
  return found;
}

export function relatives(people: ChartPerson[], id: string) {
  const me = people.find((p) => p.id === id)!;
  const get = (ids: (string | undefined)[]) => ids.flatMap((x) => people.filter((p) => p.id === x));
  const mine = [me.father, me.mother].filter(Boolean);
  return {
    parents: get([me.father, me.mother]),
    partners: get(me.partners),
    children: people.filter((p) => p.father === id || p.mother === id),
    siblings: people.filter((p) => p.id !== id && [p.father, p.mother].some((x) => x && mine.includes(x))),
  };
}

/* ---------- Layout ---------- */

export const PAD = 28;
/** The blank strip where the count changes. */
export const SEAM = 230;
export const TEXT_END = 2930;
export const HISTORY_START = -1005;
export const LANE = 34;
const SPACE = 10;
/** The year from Adam by which everyone who lived for centuries is dead, and Moses’ generation too. */
const CROWDED = 2490;

/** Pixels from the left. One pixel is one year, on both counts. */
export const xOf = ({ count, year }: Spot) =>
  count === "text" ? PAD + year : PAD + TEXT_END + SEAM + (year - HISTORY_START);

/** About how wide a name is, in the chart's type. */
export const labelWidth = (s: string) => Math.ceil(s.length * 7.3) + 20;

export interface Bar { id: string; x: number; end: number; lane: number; room: number; south: boolean }
export interface GapBar { id: string; x: number; end: number; lane: number; south: boolean }
export interface Link { id: string; kind: "child" | "raised" | "partner" | "gap"; from: string; to: string; d: string; south: boolean }
export interface Layout { bars: Bar[]; gaps: GapBar[]; links: Link[]; lanes: number; width: number }

/** Everyone who descends from Ishmael, or is only tied to someone who does. */
export function southern(chart: Pick<Chart, "people" | "gaps">): Set<string> {
  const south = new Set(["ishmael"]);
  for (let grew = true; grew;) {
    grew = false;
    for (const p of chart.people)
      if (!south.has(p.id) && ([p.father, p.mother].some((x) => x && south.has(x)) || chart.gaps.some((g) => g.to === p.id && south.has(g.from)))) { south.add(p.id); grew = true; }
  }
  // Someone who marries in, with no family of their own on the chart.
  for (const p of chart.people)
    if (!p.father && !p.mother && !south.has(p.id) && p.partners.length > 0 && p.partners.every((x) => south.has(x))) south.add(p.id);
  return south;
}

/**
 * Puts each life in a row. A row is used again once it is free, so the chart needs only
 * left-to-right scrolling. Ishmael's line keeps to the rows below Isaac's.
 */
export function layout(chart: Chart, shown: ReadonlySet<string>): Layout {
  const people = chart.people.filter((p) => shown.has(p.id));
  const by = new Map(people.map((p) => [p.id, p]));
  const south = southern(chart);
  const taken: [number, number][][] = [];
  const free = (lane: number, x: number, end: number) => (taken[lane] ?? []).every(([a, b]) => end + SPACE <= a || b + SPACE <= x);
  const lanes = new Map<string, number>();

  interface Item { id: string; x: number; end: number; room: number; want?: string; step: number; gap: boolean; south: boolean }
  const start = (p: ChartPerson) => xOf({ count: p.count, year: p.from });
  const stop = (p: ChartPerson) => xOf({ count: p.count, year: p.to });
  const gaps = chart.gaps.filter((g) => by.has(g.from) && by.has(g.to));
  const items: Item[] = people.map((p) => {
    const x = start(p), end = Math.max(stop(p), x + 4);
    const gap = gaps.find((g) => g.to === p.id);
    const parent = [p.father, p.mother].find((id) => id && by.has(id));
    const partner = p.partners.find((id) => by.has(id) && start(by.get(id)!) <= x);
    return { id: p.id, x, end, room: Math.max(end, x + labelWidth(p.short)), want: gap ? `gap:${gap.id}` : parent ?? partner, step: gap ? 0 : 1, gap: false, south: south.has(p.id) };
  });
  const rooms = new Map(items.map((i) => [i.id, i]));
  for (const g of gaps) {
    const x = rooms.get(g.from)!.room + SPACE, end = start(by.get(g.to)!) - SPACE;
    // Too close together to need a bar: the line between them says enough.
    if (end - x < 30) continue;
    items.push({ id: `gap:${g.id}`, x, end, room: end, want: g.from, step: 0, gap: true, south: south.has(g.to) });
  }
  items.sort((a, b) => a.x - b.x || Number(b.id === a.want) - Number(a.id === b.want) || b.end - a.end);

  /** Each item takes the free row nearest its parent, and a new row is opened only when none is free. */
  const put = (list: Item[], first: number) => {
    let last = first;
    for (const i of list) {
      const near = (i.want !== undefined ? lanes.get(i.want) ?? first : first) + i.step;
      const open: number[] = [];
      while (open.length === 0) {
        for (let l = first; l <= last; l++) if (free(l, i.x, i.room)) open.push(l);
        if (open.length === 0) last++;
      }
      const lane = open.sort((a, b) => Math.abs(a - near) - Math.abs(b - near) || a - b)[0];
      lanes.set(i.id, lane);
      (taken[lane] ??= []).push([i.x, i.room]);
    }
  };
  const below = (x: number) => Math.max(-1, ...items.filter((i) => !i.south && i.room > x && lanes.has(i.id)).map((i) => lanes.get(i.id)!)) + 1;
  // The early lives are long and need many rows. After Moses the rows start again from the top.
  const crowded = xOf({ count: "text", year: CROWDED });
  put(items.filter((i) => !i.south && i.x < crowded), 0);
  put(items.filter((i) => !i.south && i.x >= crowded), 0);
  put(items.filter((i) => i.south && !i.gap && i.x < crowded), below(xOf({ count: "text", year: 2034 })));
  const later = below(crowded + SPACE);
  // The long blank after Ishmael may start a little late, to sit in a row that stays free.
  for (const i of items) if (i.south && i.gap && i.x < crowded) {
    i.x = Math.min(Math.max(i.x, crowded + SPACE), i.end);
    let lane = later;
    while (!free(lane, i.x, i.room)) lane++;
    lanes.set(i.id, lane);
    (taken[lane] ??= []).push([i.x, i.room]);
  }
  put(items.filter((i) => i.south && i.x >= crowded && !lanes.has(i.id)), later);

  const mid = (id: string) => lanes.get(id)! * LANE + LANE / 2;
  const links: Link[] = [];
  const child = (from: string, to: string, kind: Link["kind"]) => {
    const a = rooms.get(from)!, b = rooms.get(to)!;
    // Between the two rows at the time of the birth. If the parent's bar is over by then and something
    // else has taken its row, the line changes rows as soon as the bar ends.
    const blocked = items.some((i) => i.id !== from && i.id !== to && lanes.get(i.id) === lanes.get(from) && i.x > a.x && i.x < b.x);
    const x = a.end < b.x - 5 && blocked ? a.room + 4 : b.x - (kind === "raised" ? 10 : 5);
    // From the parent's bar, or from its end if the bar is over by then.
    links.push({ id: `${from}>${to}`, kind, from, to, south: b.south, d: `M${Math.max(a.x, Math.min(a.end, x))} ${mid(from)}H${x}V${mid(to)}H${b.x}` });
  };
  for (const p of people) {
    if (p.father && by.has(p.father)) child(p.father, p.id, p.raised ? "raised" : "child");
    if (p.mother && by.has(p.mother)) child(p.mother, p.id, "child");
    for (const id of p.partners) if (by.has(id) && p.id < id) {
      const x = Math.max(rooms.get(p.id)!.x, rooms.get(id)!.x) + 3;
      const [y1, y2] = [mid(p.id), mid(id)].sort((a, b) => a - b);
      links.push({ id: `${p.id}=${id}`, kind: "partner", from: p.id, to: id, south: rooms.get(p.id)!.south && rooms.get(id)!.south, d: `M${x} ${y1}V${y2}M${x + 4} ${y1}V${y2}` });
    }
  }
  for (const g of gaps) {
    const a = rooms.get(g.from)!, b = rooms.get(g.to)!, own = `gap:${g.id}`;
    const bar = items.find((i) => i.id === own);
    const d = bar
      ? `M${a.end} ${mid(g.from)}H${bar.x - 5}V${mid(own)}H${bar.x}M${bar.end} ${mid(own)}H${b.x - 5}V${mid(g.to)}H${b.x}`
      : `M${a.end} ${mid(g.from)}H${b.x - 5}V${mid(g.to)}H${b.x}`;
    links.push({ id: own, kind: "gap", from: g.from, to: g.to, south: b.south, d });
  }

  return {
    bars: people.map((p) => { const i = rooms.get(p.id)!; return { id: p.id, x: i.x, end: i.end, lane: lanes.get(p.id)!, room: i.room, south: i.south }; }).sort((a, b) => a.x - b.x || a.lane - b.lane),
    gaps: items.filter((i) => i.gap).map((i) => ({ id: i.id.slice(4), x: i.x, end: i.end, lane: lanes.get(i.id)!, south: i.south })),
    links,
    lanes: Math.max(0, ...lanes.values()) + 1,
    width: chartWidth(chart.thisYear),
  };
}

export const chartWidth = (thisYear: number) => xOf({ count: "history", year: thisYear }) + 130;

/** Everyone whose bar covers a moment, on the same count. Guesses are left out. */
export const aliveThen = (people: ChartPerson[], { count, year }: Spot) =>
  people.filter((p) => p.count === count && !p.guess && p.from <= year && year <= p.to);
