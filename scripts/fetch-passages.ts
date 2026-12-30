/**
 * Collects the words of every passage the Torah pages cite, from public texts,
 * into content/torah/passages.json. Run after adding citations:
 *   npm run fetch:passages
 * Passages already collected are kept; pass --all to fetch every one again.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { hebrewVerses, NEW_TESTAMENT, parseCite, sefariaRef, HEBREW } from "../src/lib/torah/cite";
import { citedPassages } from "../src/lib/torah/lint";
import { loadTorah } from "../src/lib/torah/load";
import type { Line, Passage } from "../src/lib/torah/passages";

const DIR = path.join(process.cwd(), "content", "torah");
const OUT = path.join(DIR, "passages.json");
const JPS = "The Holy Scriptures: A New Translation (JPS 1917)";
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function json(url: string) {
  for (let tries = 0; ; tries++) {
    const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (res.ok) return res.json();
    if (tries === 4 || (res.status !== 429 && res.status < 500)) throw new Error(`${res.status} ${url}`);
    await pause(3000 * (tries + 1));
  }
}

const memo = new Map<string, Promise<unknown>>();
const once = <T>(key: string, get: () => Promise<T>) => {
  if (!memo.has(key)) memo.set(key, get());
  return memo.get(key) as Promise<T>;
};

const ENTITY: Record<string, string> = { nbsp: " ", thinsp: "", amp: "&", quot: "\"", lt: "<", gt: ">" };
const plain = (s: string) =>
  s.replace(/<sup[^>]*>.*?<\/sup>|<i class="footnote">.*?<\/i>/g, "").replace(/<br\s*\/?>/g, " ").replace(/<[^>]+>/g, "")
    .replace(/&(nbsp|thinsp|amp|quot|lt|gt);/g, (_, e) => ENTITY[e]).replace(/\{[פס]\}/g, "").replace(/\baprovide\b/g, "provide").replace(/</g, "[").replace(/>/g, "]").replace(/\s+/g, " ").replace(/\. \.$/, ".").trim();

interface Version { language: string; versionTitle: string; license?: string; text: string | string[] }
async function sefaria(ref: string, english: string) {
  const q = `version=${encodeURIComponent(`english|${english}`)}&version=hebrew`;
  const { versions } = (await once(`${ref}|${english}`, () => json(`https://www.sefaria.org/api/v3/texts/${encodeURIComponent(ref)}?${q}`))) as { versions: Version[] };
  const list = (v?: Version) => (v ? [v.text].flat().map(plain) : []);
  const en = versions.find((v) => v.language === "en");
  return { en: list(en), he: list(versions.find((v) => v.language === "he")), title: en?.versionTitle, license: en?.license };
}

const numbers = (locus: string) => {
  const [, chapter, from, to] = /(\d+):(\d+)(?:-(\d+))?$/.exec(locus)!;
  return { chapter: Number(chapter), from: Number(from), to: Number(to ?? from) };
};

async function hebrewBible(source: string, locus: string): Promise<Passage> {
  const { chapter, from, to } = numbers(locus);
  const lines: Line[] = [];
  for (let v = from; v <= to; v++) {
    const [c, n] = hebrewVerses(source, chapter, v);
    const before = v > from ? hebrewVerses(source, chapter, v - 1) : undefined;
    if (before && before[0] === c && before[1] === n) { // several English verses share this Hebrew one
      const last = lines[lines.length - 1];
      last.n = `${last.n!.split("-")[0]}-${v}`;
      continue;
    }
    const t = await sefaria(`${HEBREW[source]} ${c}`, JPS);
    lines.push({ n: `${chapter}:${v}`, text: t.en[n - 1], original: t.he[n - 1] });
  }
  return { lines, edition: "English: Jewish Publication Society, 1917 (public domain). Hebrew: Masoretic text, from Sefaria." };
}

async function newTestament(source: string, locus: string): Promise<Passage> {
  const { chapter, from, to } = numbers(locus);
  await pause(2200); // the service allows about 15 requests in 30 seconds
  const d = (await json(`https://bible-api.com/${encodeURIComponent(`${NEW_TESTAMENT[source]} ${chapter}:${from}-${to}`)}?translation=web`)) as { verses: { chapter: number; verse: number; text: string }[] };
  return { lines: d.verses.map((v) => ({ n: `${v.chapter}:${v.verse}`, text: plain(v.text) })), edition: "World English Bible (public domain)." };
}

async function quran(_: string, locus: string): Promise<Passage> {
  const { chapter, from, to } = numbers(locus);
  const d = await once(`q${chapter}`, async () =>
    (await json(`https://api.alquran.cloud/v1/surah/${chapter}/editions/en.pickthall,quran-uthmani`)) as { data: { ayahs: { numberInSurah: number; text: string }[] }[] });
  const at = (i: number, v: number) => plain(d.data[i].ayahs.find((a) => a.numberInSurah === v)!.text);
  const lines = Array.from({ length: to - from + 1 }, (_x, i) => ({ n: `${chapter}:${from + i}`, text: at(0, from + i), original: at(1, from + i) }));
  return { lines, edition: "English: Marmaduke Pickthall, 1930. Arabic: Uthmani text." };
}

const RABBINIC: Record<string, string> = {
  "talmud-bavli": "William Davidson Edition - English",
  mishnah: "William Davidson Edition - English",
  rashi: "Pentateuch with Rashi's commentary by M. Rosenbaum and A.M. Silbermann, 1929-1934",
  "genesis-rabbah": "The Sefaria Midrash Rabbah, 2022",
  "exodus-rabbah": "The Sefaria Midrash Rabbah, 2022",
  onkelos: "J.W. Etheridge. The Targums of Onkelos and Jonathan Ben Uzziel on the Pentateuch. London: Longmans, Green, 1862",
};
async function rabbinic(source: string, locus: string): Promise<Passage> {
  const ref = sefariaRef(source, locus)!;
  let t = await sefaria(ref, RABBINIC[source]);
  if (t.en.length === 0) t = await sefaria(ref, "all");
  const lines = t.en.flatMap((text, i) => (text ? [{ text, original: t.he[i] || undefined }] : []));
  return { lines, edition: `English: ${t.title}${t.license ? ` (${t.license})` : ""}, from Sefaria.` };
}

async function gilgamesh(_: string, locus: string): Promise<Passage> {
  const all = (await fs.readFile(path.join(DIR, "texts", "gilgamesh-xi-budge-1920.tsv"), "utf8")).trim().split("\n").map((l) => l.split("\t"));
  const m = /(\d+)(?:-(\d+))?$/.exec(locus);
  const [from, to] = m ? [Number(m[1]), Number(m[2] ?? m[1])] : [0, Infinity];
  return {
    lines: all.filter(([n]) => Number(n) >= from && Number(n) <= to).map(([n, text]) => ({ n, text })),
    edition: "Translation: E. A. Wallis Budge, 1920 (public domain). It is old: newer editions read Nimush for “Nisir,” and number a few lines differently.",
    link: "https://www.gutenberg.org/ebooks/7096",
  };
}

function reader(source: string, locus?: string) {
  if (HEBREW[source]) return hebrewBible;
  if (NEW_TESTAMENT[source]) return newTestament;
  if (source === "quran") return quran;
  if (source === "gilgamesh") return locus?.startsWith("Tablet XI") ? gilgamesh : undefined; // only XI is kept here
  return RABBINIC[source] ? rabbinic : undefined;
}

async function main() {
  const old: Record<string, Passage> = process.argv.includes("--all") ? {} : JSON.parse(await fs.readFile(OUT, "utf8").catch(() => "{}"));
  const wanted = [...citedPassages(await loadTorah())].sort();
  const got: Record<string, Passage> = {};
  const failed: string[] = [];
  const queue = [...wanted];
  const work = async () => {
    for (let raw = queue.shift(); raw; raw = queue.shift()) {
      const { sourceId, locus } = parseCite(raw);
      const read = reader(sourceId, locus);
      if (old[raw]) got[raw] = old[raw];
      else if (read && locus) {
        try {
          const p = await read(sourceId, locus);
          if (p.lines.length === 0 || p.lines.some((l) => !l.text)) throw new Error("empty text");
          got[raw] = p;
        } catch (e) { failed.push(`${raw}: ${(e as Error).message}`); }
      }
    }
  };
  await Promise.all([work(), work()]); // any faster and Sefaria turns requests away
  await fs.writeFile(OUT, JSON.stringify(Object.fromEntries(Object.entries(got).sort(([a], [b]) => a.localeCompare(b))), null, 1) + "\n");
  console.log(`${Object.keys(got).length} passages kept, ${failed.length} failed`);
  if (failed.length > 0) { console.error(failed.join("\n")); process.exitCode = 1; }
}
main();
