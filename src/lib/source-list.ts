import type { Source } from "./schema";
import { HEBREW, NEW_TESTAMENT } from "./torah/cite";
import type { About, Passage } from "./torah/passages";

export interface ListedSource { id: string; reference: string; about?: string; href?: string; /** Where to look for a book that has no free copy. */ library?: string }
export interface SourceGroup { id: string; title: string; note: string; sources: ListedSource[] }

const GROUPS: { id: Source["type"]; title: string; note: string }[] = [
  { id: "biblical-text", title: "Books of the Bible, and books close to it", note: "Read at Sefaria, a free Jewish library, or in the World English Bible, a free modern translation." },
  { id: "tradition", title: "Jewish, Christian, Muslim, Greek and Roman writings", note: "Later books that explain the Bible, tell its stories again, or tell the history of those times." },
  { id: "inscription", title: "Writing on stone, clay and papyrus", note: "Words that people wrote long ago and that were dug up or found. Most have been translated." },
  { id: "archaeological-report", title: "Reports from digs", note: "What archaeologists say they found, and where." },
  { id: "scholarly-work", title: "Books and articles by modern scholars", note: "Many of these are not free to read. Where we have no link, you can look for a copy in a library." },
];
const NEW: Record<string, string> = { ...NEW_TESTAMENT };

/** Free copies of books that have no link of their own. */
const FREE: Record<string, string> = {
  "talmud-bavli": "https://www.sefaria.org/texts/Talmud/Bavli", mishnah: "https://www.sefaria.org/texts/Mishnah", "jerusalem-talmud": "https://www.sefaria.org/texts/Talmud/Yerushalmi",
  rashi: "https://www.sefaria.org/Rashi_on_Genesis", onkelos: "https://www.sefaria.org/Onkelos_Genesis", "genesis-rabbah": "https://www.sefaria.org/Bereshit_Rabbah", "exodus-rabbah": "https://www.sefaria.org/Shemot_Rabbah",
  quran: "https://quran.com", bukhari: "https://sunnah.com/bukhari",
};

/** Where the whole book can be read, for the books of the Bible. */
const bible = (id: string) =>
  HEBREW[id] ? `https://www.sefaria.org/${HEBREW[id].replace(/ /g, "_")}`
    : NEW[id] ? `https://www.biblegateway.com/passage/?search=${encodeURIComponent(`${NEW[id]} 1`)}&version=WEB` : undefined;

/** Every source on the site, in kinds, each by the name it is listed under. */
export function listSources(sources: Iterable<Source>, about: Record<string, About>, passages: Record<string, Passage>): SourceGroup[] {
  const all = [...sources];
  /** The page our first passage from it was read on. */
  const read: Record<string, string> = {};
  for (const [key, p] of Object.entries(passages)) if (p.link) read[key.split("|")[0]] ??= p.link;
  return GROUPS.map((g) => ({
    ...g,
    sources: all.filter((s) => s.type === g.id).map((s) => {
      const href = s.url ?? about[s.id]?.link ?? bible(s.id) ?? FREE[s.id] ?? read[s.id];
      const library = href ? undefined : `https://search.worldcat.org/search?q=${encodeURIComponent(s.reference.replace(/\s*\([^)]*\)\.?$/, ""))}`;
      return { id: s.id, reference: s.reference, about: about[s.id]?.about, href, library };
    }).sort((a, b) => a.reference.localeCompare(b.reference)),
  }));
}
