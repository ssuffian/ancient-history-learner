import { citeHref } from "./torah/cite";

/** The books as ebible.org names them in the World English Bible Updated: a free, modern translation that includes Maccabees and Sirach. */
const EBIBLE: Record<string, string> = {
  gen: "GEN", exod: "EXO", lev: "LEV", num: "NUM", deut: "DEU", josh: "JOS", judg: "JDG", ruth: "RUT",
  "1sam": "1SA", "2sam": "2SA", "1kgs": "1KI", "2kgs": "2KI", "1chr": "1CH", "2chr": "2CH", ezra: "EZR", neh: "NEH", esth: "EST",
  job: "JOB", ps: "PSA", prov: "PRO", eccl: "ECC", isa: "ISA", jer: "JER", lam: "LAM", ezek: "EZK", dan: "DAN",
  hosea: "HOS", amos: "AMO", jonah: "JON", micah: "MIC", nah: "NAM", hab: "HAB", zeph: "ZEP", hag: "HAG", joel: "JOL", obad: "OBA", zech: "ZEC", mal: "MAL",
  sirach: "SIR", wisdom: "WIS", "1-maccabees": "1MA", "2-maccabees": "2MA",
  matthew: "MAT", mark: "MRK", luke: "LUK", john: "JHN", acts: "ACT", romans: "ROM", "1corinthians": "1CO", "2corinthians": "2CO", "1timothy": "1TI", "1john": "1JN", galatians: "GAL",
  sirach: "SIR", "wisdom-of-solomon": "WIS", "1-maccabees": "1MA", "2-maccabees": "2MA",
  matthew: "MAT", mark: "MRK", luke: "LUK", john: "JHN", acts: "ACT", romans: "ROM", "1corinthians": "1CO", "2corinthians": "2CO", galatians: "GAL",
  philippians: "PHP", colossians: "COL", hebrews: "HEB", james: "JAS", "1peter": "1PE", "2peter": "2PE", jude: "JUD", revelation: "REV",
};

/** Where to read a passage cited on a page about a person, place, event, nation or god. Bible quotations on those pages use the same translation. */
export function passageHref(sourceId: string, locus?: string): string | undefined {
  if (!locus) return undefined;
  const book = EBIBLE[sourceId];
  if (!book) return citeHref(sourceId, locus.replace(/^b\. /, "").replace("Ta'anit", "Taanit"));
  const at = /\s(\d+)(?::(\d+))?/.exec(locus);
  if (!at) return undefined;
  const chapter = at[1].padStart(book === "PSA" ? 3 : 2, "0");
  return `https://ebible.org/engwebu/${book}${chapter}.htm${at[2] ? `#V${at[2]}` : ""}`;
}
