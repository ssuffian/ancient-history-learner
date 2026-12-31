import type { Source } from "./schema";
import { HEBREW, NEW_TESTAMENT } from "./torah/cite";
import type { About, Passage } from "./torah/passages";

export interface ListedSource { id: string; reference: string; about?: string; href?: string; /** Where to look for a book that has no free copy. */ library?: string }
export interface SourceGroup { id: GroupId; title: string; note: string; sources: ListedSource[] }

export type GroupId = "jewish" | "christian" | "muslim" | "samaritan-druze" | "neighbors" | "later" | "inscription" | "archaeological-report" | "scholarly-work";

/** The three religions come first, each with its scripture and then its other writings, in the order in which they began. */
const GROUPS: { id: GroupId; title: string; note: string }[] = [
  { id: "jewish", title: "Jewish scripture and writings", note: "First the books of the Jewish Bible, with the oldest copies and translations of them. Then what Jews wrote later: the Dead Sea Scrolls, Josephus, the Mishnah and the Talmud, and commentators up to today. Most can be read at Sefaria, a free Jewish library." },
  { id: "christian", title: "Christian scripture and writings", note: "First the books of the New Testament, in the World English Bible, a free modern translation. Then what Christians wrote later, from the first bishops to today. Christians also keep the Jewish Bible as scripture; those books are in the list above." },
  { id: "muslim", title: "Muslim scripture and writings", note: "First the Qur’an. Then the collections of sayings of the prophet Muhammad, and the historians and commentators who came after." },
  { id: "samaritan-druze", title: "Samaritan and Druze writings", note: "Two smaller communities of the same lands, in their own words. The Samaritans keep their own Torah. The Druze are a people of Lebanon, Syria and Israel with a faith of their own." },
  { id: "neighbors", title: "Israel’s neighbors, the Greeks and the Romans", note: "Myths, poems, laws and histories of the peoples around ancient Israel and of those who later ruled it. They had their own gods and their own view of events." },
  { id: "inscription", title: "Writing on stone, clay and papyrus", note: "Words that people wrote long ago, and that were dug up or found in modern times. Unlike a book, nobody copied them over the centuries, so they say what was written at the time." },
  { id: "archaeological-report", title: "Reports from digs", note: "What archaeologists say they found, and where." },
  { id: "later", title: "Poets, kings and pamphlet writers", note: "People of the last five hundred years who used the old stories to say something about their own times." },
  { id: "scholarly-work", title: "Books and articles by modern scholars", note: "Historians, archaeologists and scholars of the texts, and the reference works that we lean on. Many of these are not free to read. Where we have no link, you can look for a copy in a library." },
];
const NEW: Record<string, string> = { ...NEW_TESTAMENT };

const ids = (list: string) => list.split(" ");
/** Books that Jews wrote before the New Testament and that some churches keep in their Bibles. */
const JEWISH_IN_GREEK = ids("1-esdras 1-maccabees 2-esdras 2-maccabees sirach wisdom");
/** Scripture is listed before the other writings of its religion. */
const SCRIPTURE = new Set([...Object.keys(HEBREW), ...ids("hag nah zeph mal"), ...Object.keys(NEW_TESTAMENT).filter((id) => !JEWISH_IN_GREEK.includes(id)), "quran"]);
/** Which list each ancient or religious writing belongs in. The books of the two Bibles and the Qur’an are placed by SCRIPTURE. */
const PLACED: Partial<Record<GroupId, string[]>> = {
  jewish: [...JEWISH_IN_GREEK, ...ids("4qdeutj 4qsama judith psalm-151 septuagint 1-enoch against-apion al-hanissim alphabet-of-ben-sira artapanus assumption-of-moses avot-de-rabbi-natan baal-haturim ben-sira benjamin-tudela community-rule deuteronomy-rabbah exodus-rabbah ezekiel-tragedian genesis-apocryphon genesis-rabbah ibn-ezra jerusalem-talmud jewish-link josephus-antiquities josephus-life josephus-wars jubilees kohelet-rabbah lamentations-rabbah lekach-tov leviticus-rabbah life-of-adam-and-eve maimonides-guide maimonides-kings maimonides-yemen mishnah mishneh-torah nachmanides netziv numbers-rabbah onkelos oztorah peninei-halakha pesher-habakkuk pesikta-rabbati philo-abraham philo-confusion philo-embassy philo-moses pirkei-de-rabbi-eliezer psalms-of-solomon pseudo-philo rashbam rashi semachot sephardicu shulchan-arukh sifrei-deuteronomy soferim song-rabbah talmud-bavli targum-jonathan temple-scroll war-scroll yalkut-shimoni zohar")],
  christian: ids("1-clement ambrose-widows augustine-city-of-god augustine-psalms bede-reckoning belly-myther calvin-genesis catechism celano-first-life clement-stromata council-of-ephesus council-of-nicaea didache doctrina-jacobi doctrine-and-covenants egeria epistle-of-barnabas eusebius eutychius gospel-of-thomas irenaeus jerome-daniel jerome-helvidius justin-apology justin-trypho lactantius-persecutors lds-race-priesthood liturgy-of-the-hours martyrdom-of-polycarp nostra-aetate origen-celsus origen-first-principles origen-joshua protevangelium sebeos sulpicius-severus tertullian-jews tertullian-soul vatican-notes-1985"),
  muslim: ids("abu-dawud bukhari ibn-ishaq ibn-kathir ismaili-gnosis muslim musnad-ahmad pact-of-umar tabari tanwir-al-miqbas wikishia"),
  "samaritan-druze": ids("samaritan-torah druze-council druze-worldwide"),
  neighbors: ids("adapa aeschylus-persians apollodorus arrian cassius-dio cicero-flaccus diodorus dumuzid-enkimdu edict-of-milan enki-ninhursag enmerkar enuma-elish etemenanki-inscriptions gilgamesh-netherworld herodotus hesiod-catalogue iliad justin livy macrobius-saturnalia odyssey ovid-metamorphoses philo-byblos plutarch-antony plutarch-pompey polybius strabo suetonius tacitus-annals tacitus-histories theodosian-code"),
  later: ids("byron-sennacherib gilbert-1923 james-i-1598 paine-1776 wheatley-1773 zadok-coronation"),
};
const PLACE = new Map(Object.entries(PLACED).flatMap(([group, list]) => list.map((id) => [id, group as GroupId] as const)));

/** The list a source belongs in. A writing that nobody has placed has none, and a test fails. */
export function groupOf(s: Source): GroupId | undefined {
  if (s.type !== "biblical-text" && s.type !== "tradition") return s.type;
  if (PLACE.has(s.id)) return PLACE.get(s.id);
  if (!SCRIPTURE.has(s.id)) return undefined;
  return s.id === "quran" ? "muslim" : NEW[s.id] ? "christian" : "jewish";
}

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
    sources: all.filter((s) => (groupOf(s) ?? "later") === g.id).map((s) => {
      const href = s.url ?? about[s.id]?.link ?? bible(s.id) ?? FREE[s.id] ?? read[s.id];
      const library = href ? undefined : `https://search.worldcat.org/search?q=${encodeURIComponent(s.reference.replace(/\s*\([^)]*\)\.?$/, ""))}`;
      return { id: s.id, reference: s.reference, about: about[s.id]?.about, href, library };
    }).sort((a, b) => Number(SCRIPTURE.has(b.id)) - Number(SCRIPTURE.has(a.id)) || a.reference.localeCompare(b.reference)),
  }));
}
