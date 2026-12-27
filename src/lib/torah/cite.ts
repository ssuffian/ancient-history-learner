export interface Cite { sourceId: string; locus?: string }

export function parseCite(raw: string): Cite {
  const i = raw.indexOf("|");
  return i < 0 ? { sourceId: raw.trim() } : { sourceId: raw.slice(0, i).trim(), locus: raw.slice(i + 1).trim() };
}

/** Hebrew Bible books, spelled as Sefaria spells them. */
const HEBREW: Record<string, string> = {
  gen: "Genesis", exod: "Exodus", lev: "Leviticus", num: "Numbers", deut: "Deuteronomy", josh: "Joshua",
  judg: "Judges", "1kgs": "I Kings", "2chr": "II Chronicles", isa: "Isaiah", ps: "Psalms",
};
const NEW_TESTAMENT: Record<string, string> = {
  matthew: "Matthew", hebrews: "Hebrews", james: "James", "1peter": "1 Peter", "1corinthians": "1 Corinthians",
  galatians: "Galatians",
};
const TALMUD = "talmud-bavli";

/** Chapter and verse, with the book's abbreviation removed. */
const verses = (locus: string) => /(\d+):(\d+)(?:-(\d+))?$/.exec(locus);

/** A link to the passage itself, when a free text of it is online. */
export function citeHref(sourceId: string, locus?: string): string | undefined {
  if (!locus) return undefined;
  if (sourceId === TALMUD) return `https://www.sefaria.org/${locus.replace(/ /g, "_").replace(/_(\d+[ab])$/, ".$1")}`;
  if (sourceId === "rashi") return `https://www.sefaria.org/Rashi_on_${locus.replace(/ /g, "_").replace(/_(\d+):(\d+)$/, ".$1.$2")}`;
  if (sourceId === "genesis-rabbah") return `https://www.sefaria.org/Bereshit_Rabbah.${locus.replace(":", ".")}`;
  const m = verses(locus);
  if (!m) return undefined;
  const [, chapter, from, to] = m;
  const range = to ? `${from}-${to}` : from;
  if (HEBREW[sourceId]) return `https://www.sefaria.org/${HEBREW[sourceId].replace(/ /g, "_")}.${chapter}.${range}`;
  if (NEW_TESTAMENT[sourceId])
    return `https://www.biblegateway.com/passage/?search=${encodeURIComponent(`${NEW_TESTAMENT[sourceId]} ${chapter}:${range}`)}&version=NRSVUE`;
  if (sourceId === "quran") return `https://quran.com/${chapter}/${range}`;
  return undefined;
}

const SHORT: Record<string, string> = {
  [TALMUD]: "Talmud,", rashi: "Rashi on", "genesis-rabbah": "Genesis Rabbah", "josephus-antiquities": "Josephus,",
  gilgamesh: "Epic of Gilgamesh,", atrahasis: "Atrahasis,", "sargon-birth-legend": "Sargon birth legend",
  "merneptah-stele": "Merneptah Stele", "ugaritic-texts": "Ugaritic tablets,", "amarna-letters": "Amarna letters",
  "mesha-stele": "Mesha Stele", "seder-olam": "Seder Olam Rabbah", mishnah: "Mishnah,", bukhari: "Sahih al-Bukhari",
};

export function citeLabel(sourceId: string, locus?: string, reference?: string): string {
  const book = HEBREW[sourceId] ?? NEW_TESTAMENT[sourceId];
  const m = locus ? verses(locus) : null;
  if (book && m) return `${book.replace(/^II /, "2 ").replace(/^I /, "1 ")} ${m[1]}:${m[2]}${m[3] ? `-${m[3]}` : ""}`;
  if (sourceId === "quran" && locus) return locus.replace(/^Q /, "Qur’an ");
  if (SHORT[sourceId]) return locus ? `${SHORT[sourceId]} ${locus}` : SHORT[sourceId].replace(/,$/, "");
  // Scholarly works: "Mark S. Smith, The Early History of God: …" -> "Smith, The Early History of God"
  const [author, title] = (reference ?? sourceId).split(", ");
  const name = author.split(" and ").map((a) => a.split(" ").at(-1)).join(" and ");
  const short = title ? `${name}, ${title.split(/[:(]/)[0].trim()}` : name;
  return locus ? `${short}, ${locus}` : short;
}
