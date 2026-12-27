import type { Line } from "./passages";
import type { Strands } from "./schema";

export interface StrandRun { in: string; lines: Line[] }

/** The text cut into runs, in reading order, each belonging to one account. */
export function strandRuns(strands: Strands, verses: Line[]): StrandRun[] {
  const at = new Map(verses.map((l, i) => [l.n, i]));
  const runs: StrandRun[] = [];
  for (const p of strands.parts) {
    const [, chapter, first, last] = /^(\d+):(\d+)(?:-(\d+))?$/.exec(p.verses)!;
    const lines: Line[] = [];
    for (let v = Number(first); v <= Number(last ?? first); v++) {
      const i = at.get(`${chapter}:${v}`);
      if (i === undefined) throw new Error(`Verse ${chapter}:${v} is not in the text`);
      const { text } = verses[i];
      const start = p.from ? text.indexOf(p.from) : 0;
      const end = p.to ? text.indexOf(p.to) + p.to.length : text.length;
      if (start < 0 || (p.to && !text.includes(p.to))) throw new Error(`Verse ${chapter}:${v} does not contain the words that cut it`);
      lines.push({ n: `${chapter}:${v}`, text: text.slice(start, end).trim() });
    }
    const last_ = runs.at(-1);
    if (last_?.in === p.in) last_.lines.push(...lines);
    else runs.push({ in: p.in, lines });
  }
  return runs;
}
