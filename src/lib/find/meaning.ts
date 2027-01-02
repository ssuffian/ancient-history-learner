import { CLOSE, plain, SMALL, stem, WHOLE, wordsOf, type Found, type Result } from "./match";
import type { Entry } from "./types";

interface Shelf { entries: { entry: Entry; count: Map<string, number>; length: number }[]; holds: Map<string, number>; usual: number }
const shelves = new WeakMap<Entry[], Shelf>();
const tokens = (s: string) => wordsOf(plain(s)).filter((w) => !SMALL.has(w)).map(stem);

function shelf(all: Entry[]): Shelf {
  let s = shelves.get(all);
  if (!s) {
    const holds = new Map<string, number>();
    const entries = all.filter((e) => e.text).map((entry) => {
      const words = [...tokens(entry.name), ...tokens(entry.name), ...entry.also.flatMap(tokens), ...tokens(entry.text!)];
      const count = new Map<string, number>();
      for (const w of words) count.set(w, (count.get(w) ?? 0) + 1);
      for (const w of count.keys()) holds.set(w, (holds.get(w) ?? 0) + 1);
      return { entry, count, length: words.length };
    });
    s = { entries, holds, usual: entries.reduce((a, e) => a + e.length, 0) / Math.max(1, entries.length) };
    shelves.set(all, s);
  }
  return s;
}

/**
 * True for two or more words that are nothing's name: then the closest pages are a better answer than an exact match.
 * A spelling that was put right counts as a name only when it found one. In a long sentence it would change good words.
 */
export function isQuestion(q: string, { hits, guess }: Result): boolean {
  const best = hits[0]?.score ?? 0;
  return wordsOf(plain(q)).length > 1 && best < (guess ? CLOSE : WHOLE - 5);
}

/**
 * The pages closest to a question, best first. Rare words that they share count most (a method called BM25).
 * `near` is how close each page is in meaning, from worker/nearest.ts. Without it, the words alone decide.
 * The weights come from a test with 367 questions.
 */
export function closest(all: Entry[], q: string, near?: Record<string, number>, limit = 10): Found[] {
  const { entries, holds, usual } = shelf(all);
  const words = [...new Set(tokens(q.slice(0, 200)))];
  const byWords = entries.map(({ count, length }) => words.reduce((sum, w) => {
    const n = count.get(w), h = holds.get(w) ?? 0;
    return n ? sum + (Math.log(1 + (entries.length - h + 0.5) / (h + 0.5)) * n * 2.2) / (n + 1.2 * (0.5 + (0.5 * length) / usual)) : sum;
  }, 0));
  const most = Math.max(...byWords, 1e-9);
  const floor = near ? Math.min(...Object.values(near)) : 0;
  return entries
    .map(({ entry }, i) => ({ entry, words: byWords[i], score: (near ? (near[entry.id] ?? floor) : 0) + byWords[i] / most + 0.02 * entry.weight }))
    .filter((f) => f.words > 0 || (near && f.entry.id in near))
    .sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name))
    .slice(0, limit)
    .map(({ entry, score }) => ({ entry, score }));
}
