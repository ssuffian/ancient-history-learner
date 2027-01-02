import type { Entry, SceneText } from "./types";

/** Lowercase, no accents, no punctuation, one space between words. */
export function plain(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[’‘'`ʼʻ]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
export const SMALL = new Set("a an the of in on at to and or for from by with is was are were be been did does do who whom whose what whats when where why how which that this it its he she they his her their him them guy man woman person people thing story stories about bible biblical torah jewish tell me mean means meaning name called".split(" "));
/** Words cut to a rough stem, so that "wrestled" meets "wrestles". */
export const stem = (w: string) => (w.length < 5 ? w.replace(/s$/, "") : w.replace(/(ings?|ed|es|s|ers?)$/, "").replace(/(.)\1$/, "$1"));
export const wordsOf = (p: string) => p.split(" ").filter(Boolean);
/** The whole name with each ending cut, so that "ages" meets "age". */
const ends = (p: string) => wordsOf(p).map(stem).join(" ");

/** Letters to change, add, drop or swap to get from one word to the other; gives up past `max`. */
export function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before: number[] = [], last = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + same);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    if (Math.min(...row) > max) return max + 1;
    [before, last] = [last, row];
  }
  return last[b.length];
}
/** How many slips a word of this length may have. A short word needs to be right. */
const slips = (n: number) => (n < 5 ? 0 : n < 8 ? 1 : 2);

interface Ready { entry: Entry; name: string; names: string[]; ends: Set<string>; stems: Set<string>; text: Set<string> }
const ready = new WeakMap<Entry[], Ready[]>();
function prepare(entries: Entry[]): Ready[] {
  let r = ready.get(entries);
  if (!r) {
    r = entries.map((entry) => {
      const names = [entry.name, ...entry.also].map(plain);
      const bare = names.map((n) => n.replace(/^(the|a|an) /, ""));
      const stems = new Set(names.flatMap(wordsOf).map(stem));
      return { entry, name: bare[0], names: bare, ends: new Set(bare.map(ends)), stems, text: new Set([...stems, ...wordsOf(plain(entry.text ?? "")).map(stem)]) };
    });
    ready.set(entries, r);
  }
  return r;
}

export const WHOLE = 80, CLOSE = 50;
const EXACT = 100, EXACT_ALSO = 95, ENDING = 90, START = 70, WORDS = 60, TEXT = 40;

export interface Found { entry: Entry; score: number }
export interface Result {
  hits: Found[];
  /** Set when nothing had these letters, and the hits are for a word close to them. */
  guess?: string;
}

/** Everything that answers a question, best first. */
export function find(entries: Entry[], question: string, limit = 30): Result {
  const q = plain(question.slice(0, 200)).replace(/^(the|a|an) /, "");
  if (q.length < 2) return { hits: [] };
  const words = [...new Set(wordsOf(q).filter((w) => !SMALL.has(w)))];
  const stems = words.map(stem);
  const all = prepare(entries);
  const sort = (hits: Found[]) => hits.sort((a, b) => b.score - a.score || b.entry.weight - a.entry.weight || a.entry.name.length - b.entry.name.length || a.entry.name.localeCompare(b.entry.name)).slice(0, limit);

  const hits: Found[] = [];
  for (const r of all) {
    let score = 0;
    if (r.name === q) score = EXACT;
    else if (r.names.includes(q)) score = EXACT_ALSO;
    else if (r.ends.has(ends(q))) score = ENDING;
    else if (r.names.some((n) => ` ${n} `.includes(` ${q} `))) score = ` ${r.name} `.includes(` ${q} `) ? WHOLE : WHOLE - 5;
    else if (r.names.some((n) => ` ${n}`.includes(` ${q}`))) score = ` ${r.name}`.includes(` ${q}`) ? START : START - 5;
    else if (stems.length > 0 && stems.every((s) => r.stems.has(s))) score = WORDS;
    else if (stems.length > 0 && stems.every((s) => r.text.has(s))) score = TEXT;
    if (score > 0) hits.push({ entry: r.entry, score });
  }
  if (hits.some((h) => h.score > TEXT)) return { hits: sort(hits) };

  // Nothing has this name. Try a close spelling: of the whole thing, then of each word.
  const near = new Map<string, number>();
  for (const r of all) for (const n of r.names) {
    const d = distance(q, n, slips(q.length));
    if (d <= slips(q.length)) near.set(n, Math.min(d, near.get(n) ?? 9));
  }
  const best = [...near].sort((a, b) => a[1] - b[1] || a[0].length - b[0].length)[0];
  if (best) {
    const close = all.filter((r) => r.names.some((n) => near.get(n) === best[1])).map((r) => ({ entry: r.entry, score: CLOSE }));
    return { hits: sort([...close, ...hits.filter((h) => !close.some((c) => c.entry === h.entry))]), guess: best[0] };
  }
  if (hits.length > 0) return { hits: sort(hits) };
  if (words.length > 1) {
    const known = new Set(all.flatMap((r) => r.names.flatMap(wordsOf)));
    const fixed = words.map((w) => {
      if (known.has(w) || slips(w.length) === 0) return w;
      return [...known].map((k) => [k, distance(w, k, slips(w.length))] as const).filter(([, d]) => d <= slips(w.length)).sort((a, b) => a[1] - b[1])[0]?.[0] ?? w;
    });
    if (fixed.join(" ") !== words.join(" ")) {
      const again = find(entries, fixed.join(" "), limit);
      if (again.hits.length > 0) return { ...again, guess: fixed.join(" ") };
    }
  }
  return { hits: [] };
}

export interface SceneHit extends SceneText { before: string; hit: string; after: string }

/** Steps of stories that use these words, with the sentence they stand in. */
export function findScenes(scenes: SceneText[], question: string, limit = 8): SceneHit[] {
  const words = wordsOf(plain(question.slice(0, 200))).filter((w) => !SMALL.has(w));
  if (words.length === 0 || words.join("").length < 3) return [];
  // The words in order, with anything but letters between them.
  const phrase = new RegExp(`(?<!\\p{L})${words.map((w) => [...w].join("[’'‘]?")).join("[^\\p{L}\\p{N}]+(?:(?:the|a|of|and|in|to)[^\\p{L}\\p{N}]+)?")}(?:[’']?s|es)?(?!\\p{L})`, "iu");
  const found: (SceneHit & { rank: number })[] = [];
  for (const s of scenes) {
    const m = phrase.exec(s.text);
    if (!m) continue;
    const start = Math.max(0, ...[". ", "? ", "! ", "” "].map((x) => { const i = s.text.lastIndexOf(x, m.index - 1); return i < 0 ? 0 : i + x.length; }));
    const stop = s.text.slice(m.index + m[0].length).search(/[.?!](\s|”|$)/);
    const end = stop < 0 ? s.text.length : m.index + m[0].length + stop + 1;
    found.push({ ...s, before: s.text.slice(start, m.index), hit: m[0], after: s.text.slice(m.index + m[0].length, end), rank: phrase.test(s.title) ? 1 : 0 });
  }
  const seen = new Map<string, number>();
  return found.sort((a, b) => b.rank - a.rank)
    // At most two steps of any one story, so that one story cannot fill the list.
    .filter((s) => { const n = (seen.get(s.story) ?? 0) + 1; seen.set(s.story, n); return n <= 2; })
    .slice(0, limit);
}
