import type { Word } from "./schema";

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const built = new WeakMap<Word[], { find: RegExp; by: Map<string, Word> }>();

function finder(words: Word[]) {
  let f = built.get(words);
  if (!f) {
    const by = new Map(words.flatMap((w) => (w.match ?? [w.term]).map((m) => [m, w] as const)));
    // Longest first, so "Genesis Rabbah" wins over a shorter word inside it.
    const all = [...by.keys()].sort((a, b) => b.length - a.length).map(escape);
    f = { find: new RegExp(`(?<![\\p{L}\\p{N}-])(?:${all.join("|")})(?![\\p{L}\\p{N}-])`, "gu"), by };
    built.set(words, f);
  }
  return f;
}

/** Cuts text at glossary words. Only the first use of each word is marked. */
export function splitWords(text: string, words: Word[]): { text: string; word?: Word }[] {
  if (words.length === 0) return [{ text }];
  const { find, by } = finder(words);
  const seen = new Set<Word>();
  const parts: { text: string; word?: Word }[] = [];
  let at = 0;
  for (const m of text.matchAll(find)) {
    const word = by.get(m[0])!;
    if (seen.has(word)) continue;
    seen.add(word);
    if (m.index > at) parts.push({ text: text.slice(at, m.index) });
    parts.push({ text: m[0], word });
    at = m.index + m[0].length;
  }
  if (at < text.length) parts.push({ text: text.slice(at) });
  return parts;
}
