/** Measures the stories against docs/style-guide.md: npm run check:style */
import { loadTorah } from "../src/lib/torah/load";

const AVERAGE = 15, LONG = 32;
const BANNED = /\b(of course|famously|as everyone knows|blinked first|does the math|body count|name-?drop|MT|LXX)\b/i;
const PROSE = new Set(["line", "text", "matters", "telling", "genesis", "same", "different", "short", "caution", "remember", "a", "next", "role"]);

function* prose(x: unknown, key = ""): Generator<string> {
  if (typeof x === "string") { if (PROSE.has(key)) yield x; }
  else if (Array.isArray(x)) for (const y of x) yield* prose(y, key);
  else if (x && typeof x === "object") for (const [k, y] of Object.entries(x)) yield* prose(y, k);
}
const sentences = (t: string) => t.split(/(?<=[.?!][”’]?)\s+/).filter((s) => /[a-z]/i.test(s));
const words = (s: string) => s.split(/\s+/).length;

async function main() {
  let bad = 0;
  for (const s of (await loadTorah()).stories) {
    if (s.status !== "ready") continue;
    const all = [...prose(s)].flatMap(sentences);
    const average = all.reduce((n, x) => n + words(x), 0) / all.length;
    const long = all.filter((x) => words(x) > LONG);
    const banned = all.filter((x) => BANNED.test(x));
    console.log(`${s.id}: ${all.length} sentences, ${average.toFixed(1)} words on average, ${long.length} over ${LONG}`);
    for (const x of long) console.log(`  long (${words(x)}): ${x}`);
    for (const x of banned) console.log(`  avoid: ${x}`);
    if (average > AVERAGE) { bad++; console.log(`  the average should be ${AVERAGE} or less`); }
  }
  process.exitCode = bad > 0 ? 1 : 0;
}
main();
