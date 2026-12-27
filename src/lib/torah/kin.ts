import type { TorahPerson } from "./schema";

export interface Family {
  parents: TorahPerson[];
  partners: TorahPerson[];
  children: TorahPerson[];
  siblings: TorahPerson[];
}

const index = (people: TorahPerson[]) => new Map(people.map((p) => [p.id, p]));
const parentIds = (p: TorahPerson) => [p.father, p.mother].filter((id): id is string => Boolean(id));

export function familyOf(people: TorahPerson[], id: string): Family | undefined {
  const by = index(people);
  const me = by.get(id);
  if (!me) return undefined;
  const mine = parentIds(me);
  const get = (ids: string[]) => ids.map((x) => by.get(x)).filter((p): p is TorahPerson => Boolean(p));
  return {
    parents: get(mine),
    partners: get(me.partners),
    children: people.filter((p) => parentIds(p).includes(id)),
    siblings: people.filter((p) => p.id !== id && parentIds(p).some((x) => mine.includes(x))),
  };
}

/** Father to son from the first known ancestor down to this person. */
export function lineTo(people: TorahPerson[], id: string): TorahPerson[] {
  const by = index(people);
  const line: TorahPerson[] = [];
  for (let p = by.get(id); p && !line.includes(p); p = p.father ? by.get(p.father) : undefined) line.unshift(p);
  return line;
}

export function aliveAt(people: TorahPerson[], year: number): TorahPerson[] {
  return people
    .filter((p) => p.born !== undefined && p.span !== undefined && p.born <= year && year <= p.born + p.span)
    .sort((a, b) => a.born! - b.born!);
}

/** Every ancestor with the shortest climb to reach them. */
function climb(by: Map<string, TorahPerson>, id: string): Map<string, string[]> {
  const paths = new Map([[id, [id]]]);
  const queue = [id];
  for (let at = queue.shift(); at; at = queue.shift())
    for (const parent of parentIds(by.get(at)!))
      if (by.has(parent) && !paths.has(parent)) {
        paths.set(parent, [...paths.get(at)!, parent]);
        queue.push(parent);
      }
  return paths;
}

const possessive = (name: string) => (name.endsWith("s") ? `${name}’` : `${name}’s`);
const ORDINAL = ["", "first", "second", "third", "fourth", "fifth", "sixth"];
const TIMES = ["", "once", "twice", "three times", "four times", "five times"];

/** What `a` is to `b`, where they climb `up` and `down` steps to a shared ancestor. */
function bloodTerm(a: TorahPerson, up: number, down: number, half: boolean): string {
  const m = a.gender === "m";
  const greats = (n: number, word: string) => "great-".repeat(n) + word;
  if (up === 0) {
    if (down === 1) return m ? "father" : "mother";
    if (down <= 5) return greats(down - 2, m ? "grandfather" : "grandmother");
    return `ancestor, ${down} generations back`;
  }
  if (down === 0) {
    if (up === 1) return m ? "son" : "daughter";
    if (up <= 5) return greats(up - 2, m ? "grandson" : "granddaughter");
    return `descendant, ${up} generations on`;
  }
  if (up === 1 && down === 1) return `${half ? "half-" : ""}${m ? "brother" : "sister"}`;
  if (up === 1 && down <= 4) return greats(down - 2, m ? "uncle" : "aunt");
  if (down === 1 && up <= 4) return greats(up - 2, m ? "nephew" : "niece");
  const degree = Math.min(up, down) - 1;
  const removed = Math.abs(up - down);
  if (degree < 1 || degree >= ORDINAL.length || removed >= TIMES.length) return "distant relative";
  return `${ORDINAL[degree]} cousin${removed ? ` ${TIMES[removed]} removed` : ""}`;
}

const callName = (p: TorahPerson) => p.short ?? p.name;

export interface Relation { phrase: string; path: string[] }

/** The blood tie between two people: its name, and the way up to the shared ancestor and down again. */
function kinTerm(by: Map<string, TorahPerson>, a: TorahPerson, b: TorahPerson): { term: string; path: string[]; shared: string } | undefined {
  const ub = climb(by, b.id);
  let best: { shared: string; up: string[]; down: string[] } | undefined;
  for (const [shared, up] of climb(by, a.id)) {
    const down = ub.get(shared);
    if (down && (!best || up.length + down.length < best.up.length + best.down.length)) best = { shared, up, down };
  }
  if (!best) return undefined;
  // Full siblings share both parents; an unnamed parent leaves that open.
  const half = a.halfOf.includes(b.id) || b.halfOf.includes(a.id) || Boolean(
    (a.father && b.father && a.father !== b.father) || (a.mother && b.mother && a.mother !== b.mother),
  );
  return {
    term: bloodTerm(a, best.up.length - 1, best.down.length - 1, half),
    path: [...best.up, ...best.down.slice(0, -1).reverse()],
    shared: best.shared,
  };
}

const spouseWord = (p: TorahPerson) => (p.gender === "m" ? "husband" : "wife");
/** Beyond this many steps by blood, an in-law is not a relation anyone would name. */
const CLOSE = 3;

/** In-laws, step-parents and co-wives: people linked through one marriage. */
function byMarriage(people: TorahPerson[], a: TorahPerson, b: TorahPerson): Relation | null {
  const by = index(people);
  const shared = a.partners.find((id) => b.partners.includes(id));
  if (shared)
    return { phrase: `${callName(a)} and ${callName(b)} are both ${a.gender === "m" ? "husbands" : "wives"} of ${callName(by.get(shared)!)}.`, path: [a.id, shared, b.id] };

  const found: Relation[] = [];
  const add = (link: string, first: TorahPerson, second: TorahPerson, phrase: (term: string) => string, before: boolean) => {
    const blood = kinTerm(by, first, second);
    if (!blood || blood.path.length > CLOSE + 1) return;
    found.push({ phrase: phrase(blood.term), path: before ? [link, ...blood.path] : [...blood.path, link] });
  };
  for (const id of a.partners) {
    const p = by.get(id)!;
    add(a.id, p, b, (term) => `${callName(a)} is the ${spouseWord(a)} of ${callName(p)}, who is ${possessive(callName(b))} ${term}.`, true);
  }
  for (const id of b.partners) {
    const p = by.get(id)!;
    add(b.id, a, p, (term) => `${callName(a)} is the ${term} of ${callName(p)}, who is ${possessive(callName(b))} ${spouseWord(p)}.`, false);
  }
  return found.sort((x, y) => x.path.length - y.path.length)[0] ?? null;
}

/** How `a` is related to `b`, in words; null when the text gives no link. */
export function relationship(people: TorahPerson[], a: string, b: string): Relation | null {
  const by = index(people);
  const pa = by.get(a);
  const pb = by.get(b);
  if (!pa || !pb) return null;
  if (a === b) return { phrase: "That is the same person.", path: [a] };

  const blood = kinTerm(by, pa, pb);
  const term = blood?.term;
  const path = blood?.path ?? [a, b];

  const owner = possessive(callName(pb));
  if (pa.partners.includes(b)) {
        const also = term && term !== "distant relative" ? `, and also ${pb.gender === "m" ? "his" : "her"} ${term}` : "";
    return { phrase: `${callName(pa)} is ${owner} ${spouseWord(pa)}${also}.`, path: also ? path : [a, b] };
  }
  if (!blood) return byMarriage(people, pa, pb);
  if (term === "distant relative")
    return { phrase: `${callName(pa)} and ${callName(pb)} are distant relatives. Both descend from ${callName(by.get(blood.shared)!)}.`, path };
  return { phrase: `${callName(pa)} is ${owner} ${term}.`, path };
}
