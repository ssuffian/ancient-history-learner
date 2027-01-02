export interface Cite { sourceId: string; locus?: string }

/** The citations in words, each once. */
export const citeNames = (cites: Cite[], sources: Record<string, string>) => [...new Set(cites.map((c) => citeLabel(c.sourceId, c.locus, sources[c.sourceId])))];

export function parseCite(raw: string): Cite {
  const i = raw.indexOf("|");
  return i < 0 ? { sourceId: raw.trim() } : { sourceId: raw.slice(0, i).trim(), locus: raw.slice(i + 1).trim() };
}

/** The same citation as written in the content; it is also the key of its passage. */
export const citeKey = (c: Cite) => (c.locus ? `${c.sourceId}|${c.locus}` : c.sourceId);

/** The file that holds a passage's words. Characters that are unsafe in an address become their code: "gen|Gen 6:9" is "gen_7c_Gen_20_6_3a_9.json". */
export const passageFile = (cite: string) => `${cite.replace(/[^A-Za-z0-9-]/gu, (c) => `_${c.codePointAt(0)!.toString(16)}_`)}.json`;

/** Hebrew Bible books, spelled as Sefaria spells them. */
export const HEBREW: Record<string, string> = {
  gen: "Genesis", exod: "Exodus", lev: "Leviticus", num: "Numbers", deut: "Deuteronomy", josh: "Joshua",
  judg: "Judges", "1kgs": "I Kings", "2chr": "II Chronicles", isa: "Isaiah", jer: "Jeremiah", ezek: "Ezekiel", jonah: "Jonah", esth: "Esther", lam: "Lamentations", ps: "Psalms",
  zech: "Zechariah", ruth: "Ruth", "1sam": "I Samuel", "2sam": "II Samuel", "2kgs": "II Kings", "1chr": "I Chronicles",
  neh: "Nehemiah",
  ezra: "Ezra", hosea: "Hosea", amos: "Amos", micah: "Micah", dan: "Daniel",
  mal: "Malachi", job: "Job", prov: "Proverbs", eccl: "Ecclesiastes",
  hag: "Haggai",
};
/** Books read from English translations. 1 Maccabees is in some Christian Bibles, so it comes from the same place. */
export const NEW_TESTAMENT: Record<string, string> = {
  matthew: "Matthew", hebrews: "Hebrews", james: "James", "1peter": "1 Peter", "1corinthians": "1 Corinthians",
  galatians: "Galatians", "2peter": "2 Peter", jude: "Jude", mark: "Mark", luke: "Luke", john: "John",
  acts: "Acts", romans: "Romans", revelation: "Revelation", "1-maccabees": "1 Maccabees",
  sirach: "Sirach",
  "2-maccabees": "2 Maccabees", philippians: "Philippians", colossians: "Colossians",
  "2corinthians": "2 Corinthians", "1timothy": "1 Timothy", "1john": "1 John", wisdom: "Wisdom",
  "1-esdras": "1 Esdras", "2-esdras": "2 Esdras",
  "1thessalonians": "1 Thessalonians",
};
const TALMUD = "talmud-bavli";

/** Chapter and verse, with the book's abbreviation removed. */
const verses = (locus: string) => /(\d+):(\d+)(?:-(\d+))?$/.exec(locus);

/**
 * Where English Bibles and the Hebrew text number the Torah and Hosea differently. The
 * content uses English numbers; Sefaria uses the Hebrew ones.
 * [English chapter, from, to, Hebrew chapter, amount to add to the verse]
 */
const RENUMBERED: Record<string, [number, number, number, number, number][]> = {
  gen: [[31, 55, 55, 32, -54], [32, 1, 32, 32, 1]],
  exod: [[8, 1, 4, 7, 25], [8, 5, 32, 8, -4], [22, 1, 1, 21, 36], [22, 2, 31, 22, -1],
    // The Hebrew has the commandments on murder, adultery, theft and false witness in one verse.
    [20, 14, 14, 20, -1], [20, 15, 15, 20, -2], [20, 16, 26, 20, -3]],
  lev: [[6, 1, 7, 5, 19], [6, 8, 30, 6, -7]],
  num: [[16, 36, 50, 17, -35], [17, 1, 13, 17, 15], [29, 40, 40, 30, -39], [30, 1, 16, 30, 1]],
  hosea: [[1, 10, 11, 2, -9], [2, 1, 23, 2, 2], [11, 12, 12, 12, -11], [12, 1, 14, 12, 1], [13, 16, 16, 14, -15], [14, 1, 9, 14, 1]],
  deut: [[12, 32, 32, 13, -31], [13, 1, 18, 13, 1], [22, 30, 30, 23, -29], [23, 1, 25, 23, 1], [29, 1, 1, 28, 68], [29, 2, 29, 29, -1],
    [5, 18, 18, 5, -1], [5, 19, 19, 5, -2], [5, 20, 33, 5, -3]],
  "1sam": [[21, 1, 15, 21, 1], [23, 29, 29, 24, -28], [24, 1, 22, 24, 1]],
  "2sam": [[18, 33, 33, 19, -32], [19, 1, 43, 19, 1]],
  // Verse 0 is the heading, which the Hebrew counts as a verse.
  ps: [[34, 0, 22, 34, 1], [42, 0, 11, 42, 1], [52, 0, 9, 52, 2], [59, 0, 17, 59, 1]],
  isa: [[9, 1, 1, 8, 22], [9, 2, 21, 9, -1]],
  jer: [[9, 1, 1, 8, 22], [9, 2, 26, 9, -1]],
  dan: [[4, 1, 3, 3, 30], [4, 4, 37, 4, -3], [5, 31, 31, 6, -30], [6, 1, 28, 6, 1]],
  mal: [[4, 1, 6, 3, 18]],
  jonah: [[1, 17, 17, 2, -16], [2, 1, 10, 2, 1]],
  job: [[41, 1, 8, 40, 24], [41, 9, 34, 41, -8]],
  eccl: [[5, 1, 1, 4, 16], [5, 2, 20, 5, -1]],
  neh: [[4, 1, 6, 3, 32], [4, 7, 23, 4, -6], [9, 38, 38, 10, -37], [10, 1, 39, 10, 1]],
};

export function hebrewVerses(book: string, chapter: number, verse: number): [number, number] {
  const row = RENUMBERED[book]?.find(([c, from, to]) => c === chapter && from <= verse && verse <= to);
  return row ? [row[3], verse + row[4]] : [chapter, verse];
}

function sefaria(book: string, chapter: number, from: number, to?: number): string {
  const [c1, v1] = hebrewVerses(book, chapter, from);
  let at = `${c1}.${v1}`;
  if (to !== undefined) {
    const [c2, v2] = hebrewVerses(book, chapter, to);
    at += c1 === c2 ? `-${v2}` : `-${c2}.${v2}`;
  }
  return `https://www.sefaria.org/${HEBREW[book].replace(/ /g, "_")}.${at}`;
}

/** How Sefaria names a rabbinic passage. A Talmud page may be narrowed to paragraphs: "Sanhedrin 108a:12-13". */
export function sefariaRef(sourceId: string, locus: string): string | undefined {
  const spaced = locus.replace(/ /g, "_");
  if (sourceId === TALMUD) return spaced.replace(/_(\d+[ab])(?::([\d-]+))?$/, (_, page, part) => `.${page}${part ? `.${part}` : ""}`);
  if (sourceId === "mishnah") return `Mishnah_${spaced.replace(/_(\d+):([\d-]+)$/, ".$1.$2")}`;
  if (sourceId === "rashi") return `Rashi_on_${spaced.replace(/_(\d+):(\d+)$/, ".$1.$2")}`;
  if (sourceId === "onkelos") return `Onkelos_${spaced.replace(/_(\d+):([\d-]+)$/, ".$1.$2")}`;
  if (sourceId === "genesis-rabbah") return `Bereshit_Rabbah.${locus.replace(":", ".")}`;
  if (sourceId === "exodus-rabbah") return `Shemot_Rabbah.${locus.replace(":", ".")}`;
  return undefined;
}

/** A link to the passage itself, when a free text of it is online. */
export function citeHref(sourceId: string, locus?: string): string | undefined {
  if (!locus) return undefined;
  const ref = sefariaRef(sourceId, locus);
  if (ref) return `https://www.sefaria.org/${ref}`;
  const m = verses(locus);
  if (!m) return undefined;
  const [, chapter, from, to] = m;
  const range = to ? `${from}-${to}` : from;
  if (HEBREW[sourceId]) return sefaria(sourceId, Number(chapter), Number(from), to ? Number(to) : undefined);
  if (NEW_TESTAMENT[sourceId])
    return `https://www.biblegateway.com/passage/?search=${encodeURIComponent(`${NEW_TESTAMENT[sourceId]} ${chapter}:${range}`)}&version=NRSVUE`;
  if (sourceId === "quran") return `https://quran.com/${chapter}/${range}`;
  return undefined;
}

const SHORT: Record<string, string> = {
  // Pages read for the holidays.
  "bede-reckoning": "Bede, The Reckoning of Time,",
  "celano-first-life": "Thomas of Celano, Life of Francis,",
  "beneimikra": "Bene Mikra,",
  "blue-thread-hanukkah": "A Blue Thread, on Karaites and Hanukkah",
  "cojs": "Center for Online Judaic Studies,",
  "comparing-purims": "Lichaa, Comparing Purims",
  "druze-council": "Druze council of Lebanon",
  "druze-worldwide": "Druze Worldwide",
  "encyclopaedia-judaica": "Encyclopaedia Judaica,",
  "encyclopedia-northeast-africa": "Encyclopedia.com, Judaism in Northeast Africa",
  "encyclopedia-of-religion": "Encyclopedia of Religion,",
  "fanack": "Fanack,",
  "haci-bektas-institute": "Hacı Bektaş Veli Institute,",
  "huc-yemen-hanukkah": "Hebrew Union College, A Hanukah Liturgy from Yemen",
  "huji-beta-israel": "Hebrew University, The Liturgy of Beta Israel,",
  "huji-melton": "Hebrew University, Melton Centre,",
  "ismaili-gnosis": "Ismaili Gnosis,",
  "israel-national-news": "Israel National News,",
  "israelite-samaritans": "Israelite Samaritan Information Institute,",
  "iyun-unetaneh-tokef": "Tzarich Iyun, on",
  "jewish-dispatch-yemen": "Rosen,",
  "jewish-link": "The Jewish Link,",
  "jewish-virtual-library": "Jewish Virtual Library,",
  "jimena": "JIMENA,",
  "joslyn-siemiatkoski-2019": "Joslyn-Siemiatkoski, Why Good Friday Was Dangerous for Jews",
  "karaites-org": "Karaite Jews of America,",
  "moment-tu-bishvat": "Moment Magazine,",
  "my-jewish-learning": "My Jewish Learning,",
  islamqa: "IslamQA.org,", usccb: "U.S. Catholic bishops,", "pew-jews-2021": "Pew survey of 2020,", "pew-muslims-2017": "Pew survey of 2017,", "doctrine-and-covenants": "Doctrine and Covenants",
  "nacoej-ethiopian-holidays": "NACOEJ, Holidays of the Ethiopian Jews,",
  "nostra-aetate": "Nostra Aetate, 1965",
  "ono-college": "Ono Academic College,",
  "open-siddur": "The Open Siddur Project,",
  "oztorah": "OzTorah,",
  "peninei-halakha": "Peninei Halakha,",
  "posen-library": "The Posen Library,",
  "reform-judaism": "ReformJudaism.org,",
  "rothblatt-lighting": "Rothblatt, on lighting Hanukkah candles",
  "schechter-meron": "Bar,",
  "sephardicu": "Sephardic U,",
  "shalom-passover": "Shalom, Passover in Ethiopia and Israel",
  "soferim": "Tractate Soferim",
  "thetorah": "TheTorah.com,",
  "thetorah-rosh-hashanah": "TheTorah.com, Rosh Hashanah,",
  "wikishia": "WikiShia,",
  "ynet-2026": "Ynetnews,",
  [TALMUD]: "Talmud,", rashi: "Rashi on", "genesis-rabbah": "Genesis Rabbah", "josephus-antiquities": "Josephus,",
  gilgamesh: "Epic of Gilgamesh,", septuagint: "Greek Bible,", iliad: "Iliad", "psalm-151": "Psalm 151:", "4qsama": "Dead Sea Scroll of", atrahasis: "Atrahasis,", "sargon-birth-legend": "Sargon birth legend",
  "merneptah-stele": "Merneptah Stele", "ugaritic-texts": "Ugaritic tablets,", "amarna-letters": "Amarna letters",
  "mesha-stele": "Mesha Stele", "seder-olam": "Seder Olam Rabbah", mishnah: "Mishnah,", bukhari: "Sahih al-Bukhari",
  "4qdeutj": "Dead Sea Scroll of", "josephus-wars": "Josephus, The Jewish War",
  "van-seters-2015": "Van Seters, Dating the Yahwist’s History", "ussher-1650": "Ussher’s dates", "livius-flood": "Livius, the flood layers",
  "durupinar-2026": "Durupınar carbon dates, 2026", "giosan-2009": "Giosan and others, on the Black Sea",
  "megiddo-gilgamesh": "Gilgamesh fragment from Megiddo",
  "hesiod-catalogue": "Catalogue of Women,", "hendel-1987": "Hendel, Of Demigods and the Deluge", "bailey-1996": "Bailey, Biblical Math as Heilsgeschichte?", "melvin-2011": "Melvin, on Gilgamesh and Genesis 6",
  onkelos: "Targum Onkelos,", jubilees: "Jubilees", "1-enoch": "1 Enoch", berossus: "Berossus", "sumerian-flood": "Sumerian flood story",
  "exodus-rabbah": "Exodus Rabbah", artapanus: "Artapanus,", "against-apion": "Josephus, Against Apion", "josephus-life": "Josephus, Life", "origen-celsus": "Origen, Against Celsus", "philo-byblos": "Philo of Byblos,",
  "ezekiel-tragedian": "Ezekiel the Tragedian,", "inana-shukaletuda": "Inana and Shukaletuda,", ipuwer: "Admonitions of Ipuwer", sinuhe: "Story of Sinuhe",
  tabari: "Al-Tabari’s History,", "jewish-encyclopedia": "Jewish Encyclopedia,", "jerusalem-talmud": "Jerusalem Talmud,", "benjamin-tudela": "Benjamin of Tudela,",
  "kings-chart": "Dates of the kings of Judah", "hashemite-court": "Royal Hashemite Court of Jordan", "history-files-hashemites": "The History Files, on the Hashemites",
  "akdn-2025": "Aga Khan Development Network, 2025", "iis-imamat": "Institute of Ismaili Studies", "dawn-2025": "Dawn newspaper, 2025", "babylonian-chronicle": "Babylonian Chronicle", "sennacherib-prism": "Sennacherib’s Prism",
  westcar: "Westcar Papyrus", "rekhmire-tomb": "Tomb of Rekhmire", "shasu-lists": "Shasu lists", idrimi: "Statue of Idrimi", iphigenia: "The Iphigenia stories",
  "paine-1776": "Thomas Paine, Common Sense,", "james-i-1598": "King James, The Trew Law of Free Monarchies,", "augustine-city-of-god": "Augustine, City of God", "gilbert-1923": "Gilbert, The Romance of the Last Crusade,",
  "eef-record-1919": "British army record,", "maimonides-kings": "Maimonides, Laws of Kings", "kohelet-rabbah": "Ecclesiastes Rabbah", "sumerian-king-list": "Sumerian King List,", "wellhausen-1885": "Wellhausen, Prolegomena,", "macalister-1912": "Macalister, The Excavation of Gezer,",
  "hammurabi-laws": "Laws of Hammurabi,", "anitta-text": "Anitta text,", "1-clement": "1 Clement", "origen-joshua": "Origen, Homilies on Joshua", "deuteronomy-rabbah": "Deuteronomy Rabbah",
  "ibn-kathir": "Ibn Kathir", "pseudo-philo": "Pseudo-Philo, Biblical Antiquities", judith: "Judith", "ambrose-widows": "Ambrose, Concerning Widows", "aeschylus-persians": "Aeschylus, The Persians,",
  "thutmose-annals": "Annals of Thutmose III,", "watson-1895": "Watson, The Stoppage of the River Jordan,",
  protevangelium: "Protevangelium of James", "assyrian-records": "Records of the kings of Assyria,",
  "marduk-prophecy": "Marduk Prophecy", "hittite-prayers": "Hittite tablets,", "kiriath-jearim-2025": "Report of the dig at Kiriath-jearim",
  "augustine-psalms": "Augustine, on", "merneptah-karnak": "Merneptah’s Karnak inscription", "medinet-habu": "Temple of Ramesses III", "ekron-inscription": "Ekron inscription", "exum-michal": "Exum, on Michal",
  odyssey: "Odyssey", "gilgamesh-netherworld": "Gilgamesh, Enkidu and the Netherworld,", "ben-sira": "Ben Sira", "justin-trypho": "Justin, Dialogue with Trypho", "justin-apology": "Justin, First Apology", "tertullian-soul": "Tertullian, On the Soul",
  "belly-myther": "The “Belly-Myther” of Endor,", "leviticus-rabbah": "Leviticus Rabbah", semachot: "Tractate Semachot", "shulchan-arukh": "Shulchan Arukh,",
  "hoffner-1967": "Hoffner, on the word “ob”", "rowe-1927": "Rowe’s report on Beth-shan, 1927", "mazar-2012": "Mazar, on the wall of Beth-shan",
  herodotus: "Herodotus, Histories", "byron-sennacherib": "Byron, The Destruction of Sennacherib,", "siloam-inscription": "Siloam inscription,", "lachish-reliefs": "Lachish carvings,", "cyrus-cylinder": "Cyrus Cylinder,",
  "lachish-letters": "Lachish letters,", "jehoiachin-rations": "Jehoiachin’s ration tablets,", "al-yahudu-tablets": "Al-Yahudu tablets,", "nebo-sarsekim-tablet": "Nebo-Sarsekim tablet,", "nimrud-letters": "Nimrud letters,",
  "lamentations-rabbah": "Lamentations Rabbah,", "liturgy-of-the-hours": "Catholic Liturgy of the Hours,",
  "numbers-rabbah": "Numbers Rabbah", "song-rabbah": "Song of Songs Rabbah", "pirkei-de-rabbi-eliezer": "Pirkei de-Rabbi Eliezer", "yalkut-shimoni": "Yalkut Shimoni,",
  "legends-of-the-jews": "Ginzberg, The Legends of the Jews,", "dura-synagogue": "Dura-Europos synagogue", "esarhaddon-prism": "Esarhaddon’s Prism,", "naqia-treaty": "Treaty of Naqia",
  "zadok-coronation": "Zadok the Priest", "kurkh-monolith": "Kurkh Monolith",
  polybius: "Polybius,", diodorus: "Diodorus,", "tacitus-histories": "Tacitus, Histories", "heliodorus-stele": "Letter about Heliodorus",
  "al-hanissim": "Prayer “For the miracles,”", "pesikta-rabbati": "Pesikta Rabbati", "golinkin-dreidel": "Golinkin, The Origin of the Dreidel",
  "kuntillet-ajrud": "Kuntillet Ajrud inscriptions", "khirbet-el-qom": "Khirbet el-Qom tomb inscription", "elephantine-papyri": "Elephantine papers",
  "aten-hymn": "Great Hymn to the Aten", "mishneh-torah": "Maimonides, Mishneh Torah,",
  "psalms-of-solomon": "Psalms of Solomon", "strabo": "Strabo, Geography", "cicero-flaccus": "Cicero, For Flaccus", "justin": "Justin, history of the world,",
  "suetonius": "Suetonius,", "sulpicius-severus": "Sulpicius Severus, Chronicle", "eusebius": "Eusebius, Church History", "irenaeus": "Irenaeus, Against Heresies", "martyrdom-of-polycarp": "The Martyrdom of Polycarp", "eutychius": "Eutychius,",
  "musnad-ahmad": "Musnad Ahmad", "temple-warning": "Warning stone from the Temple", "trumpeting-place": "The “place of trumpeting” stone", "antigonus-coin": "Menorah coin of King Antigonus",
  "judaea-capta": "“Judea captured” coins", "ameling-2018": "Ameling, review of Zollschan’s Rome and Judaea", "lendering-siege": "Lendering, on the destruction of Jerusalem", "iaa-2011": "Israel Antiquities Authority, 2011",
  "wikipedia": "Wikipedia:", "pilate-stone": "Pilate Stone",
  "cassius-dio": "Cassius Dio, Roman History", "arch-of-titus": "Arch of Titus",
  "enuma-elish": "Enuma Elish,", adapa: "Adapa,", "enki-ninhursag": "Enki and Ninhursag,", "dumuzid-enkimdu": "Dumuzid and Enkimdu,",
  "life-of-adam-and-eve": "Life of Adam and Eve,", "targum-jonathan": "Targum Jonathan,", "alphabet-of-ben-sira": "Alphabet of Ben Sira,",
  "origen-first-principles": "Origen, On First Principles", "wheatley-1773": "Phillis Wheatley,", "lds-race-priesthood": "Church of Jesus Christ of Latter-day Saints,",
  "philo-abraham": "Philo, On Abraham", "philo-confusion": "Philo, On the Confusion of Tongues", enmerkar: "Enmerkar and the Lord of Aratta,", "etemenanki-inscriptions": "Building records of Babylon’s tower,",
  "ovid-metamorphoses": "Ovid, Metamorphoses", "airburst-retraction-2025": "Scientific Reports, retraction of 2025,",
  apollodorus: "Apollodorus, Library", "papyrus-anastasi-vi": "Papyrus Anastasi VI,", nachmanides: "Nachmanides on", "ibn-ezra": "Ibn Ezra on", "ben-yosef-2019": "Ben-Yosef and others, on copper and Edom",
  "assumption-of-moses": "Testament of Moses", "philo-moses": "Philo, On the Life of Moses", "sifrei-deuteronomy": "Sifrei Deuteronomy",
  egeria: "Egeria, Pilgrimage:", "clement-stromata": "Clement of Alexandria, Stromata", livy: "Livy, History of Rome",
  muslim: "Sahih Muslim", "abu-dawud": "Sunan Abi Dawud", "spinoza-1670": "Spinoza, Theologico-Political Treatise,", "driver-1895": "Driver, Deuteronomy,", "skinner-1910": "Skinner, Genesis,",
  "two-brothers": "The Tale of Two Brothers", "famine-stela": "Famine Stela", "tertullian-jews": "Tertullian, Against the Jews", "rashbam": "Rashbam",
  "maimonides-guide": "Maimonides, Guide for the Perplexed", "baal-haturim": "Baal HaTurim on", "avot-de-rabbi-natan": "Avot de-Rabbi Natan", "netziv": "The Netziv on", "lekach-tov": "Lekach Tov on",
  "epistle-of-barnabas": "Epistle of Barnabas", "deir-alla-inscription": "Deir Alla inscription,", "kubban-stela": "Kubban Stela,",
  // The Return.
  "finkelstein-2018": "Finkelstein, Hasmonean Realities,", "gudme-2020": "Gudme, on the temple on Mount Gerizim", "livius-cyrus-cylinder": "Livius, on the Cyrus Cylinder",
  "jerome-helvidius": "Jerome, Against Helvidius", "tanwir-al-miqbas": "Tanwir al-Miqbas,",
  // The Last Week of Jesus
  "tacitus-annals": "Tacitus, Annals", "philo-embassy": "Philo, Embassy to Gaius", "vatican-notes-1985": "Vatican, Notes on Jews and Judaism, 1985,",
  "klawans-2001": "Klawans, Was Jesus’ Last Supper a Seder?", "frontline-jesus": "PBS Frontline, From Jesus to Christ,", "fatoohi-2023": "Fatoohi, The Non-Crucifixion Verse,",
  "caiaphas-ossuary": "Bone box of Joseph son of Caiaphas", "yehohanan-heel": "Heel bone of the crucified man Yehohanan",
  jwa: "Encyclopedia of Jewish Women,", "catholic-encyclopedia": "Catholic Encyclopedia,", "bible-odyssey": "Bible Odyssey,", livius: "Livius,",
  "genesis-apocryphon": "Genesis Apocryphon,", "community-rule": "Community Rule,", "war-scroll": "War Scroll,", "pesher-habakkuk": "Commentary on Habakkuk,", "temple-scroll": "Temple Scroll,", zohar: "Zohar,", "ketef-hinnom": "Ketef Hinnom amulets,", "samaritan-torah": "Samaritan Torah,", "gospel-of-thomas": "Gospel of Thomas,", didache: "Didache", "scholem-1941": "Scholem, Major Trends in Jewish Mysticism,", "patai-1967": "Patai, The Hebrew Goddess,",
  "hiebert-2026": "Hiebert,", "calvin-genesis": "Calvin, Commentary on Genesis,",
  "council-of-nicaea": "Council of Nicaea,", "council-of-ephesus": "Council of Ephesus,", catechism: "Catechism of the Catholic Church,", "lactantius-persecutors": "Lactantius, On the Deaths of the Persecutors", "theodosian-code": "Theodosian Code", "magness-masada": "Magness, on Masada", "shah-kazemi-ali": "Shah-Kazemi, on Ali",
  "pact-of-umar": "Pact of Umar,", "edict-of-milan": "Edict of Milan,", "plutarch-antony": "Plutarch, Life of Antony", "plutarch-pompey": "Plutarch, Life of Pompey", "schwartz-2010": "Schwartz and others, on the children of Carthage,", "feldman-2019": "Feldman and others, on Philistine DNA,",
  "ibn-ishaq": "Ibn Ishaq, Life of Muhammad,", "watt-1988": "Watt, foreword to al-Tabari,", "crone-2008": "Crone, What do we actually know about Mohammed?", "ahmed-2017": "Ahmed, Before Orthodoxy,", "madelung-1997": "Madelung, The Succession to Muhammad,", "bradshaw-2010": "Bradshaw, Early Christian Worship,", "bradshaw-hoffman-1999": "Bradshaw and Hoffman, Passover and Easter,", "cohen-1987": "Cohen, From the Maccabees to the Mishnah,", "witte-1997": "Witte, From Sacrament to Contract,", "esposito-1998": "Esposito, Islam: The Straight Path", "esposito-1982": "Esposito, Women in Muslim Family Law", "meyer-1988": "Meyer, Response to Modernity", "zerubavel-1985": "Zerubavel, The Seven Day Circle,", "rordorf-1968": "Rordorf, Sunday,", "rybczynski-1991": "Rybczynski, Waiting for the Weekend,", "ware-1969": "Ware, The Orthodox Church,", "denny-1987": "Denny, Islam and the Muslim Community,", "smith-haddad-1981": "Smith and Haddad, The Islamic Understanding of Death and Resurrection,", "mead-1990": "Mead, Handbook of Denominations,", "kaplan-1992": "Kaplan, The Beta Israel in Ethiopia,", "rabinowicz-1982": "Rabinowicz, Hasidism and the State of Israel,", "schacht-1964": "Schacht, An Introduction to Islamic Law,", "mcbrien-1995": "McBrien, Inside Catholicism,", "nemoy-1952": "Nemoy, Karaite Anthology,", "mcbrien-encyclopedia-1995": "HarperCollins Encyclopedia of Catholicism,", "anderson-giles-2002": "Anderson and Giles, The Keepers,", "klein-1979": "Klein, A Guide to Jewish Religious Practice,", "shoemaker-2022": "Shoemaker, Creating the Qur’an,",
  // Checking Smith, Dever and Adler against their books.
  "adler-2022": "Adler, The Origins of Judaism,",
  "goerke-2012": "Görke, Motzki and Schoeler,", "hoyland-1997": "Hoyland, Seeing Islam as Others Saw It,", "doctrina-jacobi": "The Teaching of Jacob,", sebeos: "Sebeos, History,", "maimonides-yemen": "Maimonides, Letter to Yemen,",
};

export function citeLabel(sourceId: string, locus?: string, reference?: string): string {
  const book = HEBREW[sourceId] ?? NEW_TESTAMENT[sourceId];
  const m = locus ? verses(locus) : null;
  if (sourceId === "ps" && m?.[2] === "0") return `Psalm ${m[1]}, heading`;
  if (book && m) return `${book.replace(/^II /, "2 ").replace(/^I /, "1 ")} ${m[1]}:${m[2]}${m[3] ? `-${m[3]}` : ""}`;
  if (sourceId === "quran" && locus) return locus.replace(/^Q /, "Qur’an ");
  if (sourceId === TALMUD && locus) return `Talmud, ${locus.replace(/:[\d-]+$/, "")}`;
  if (SHORT[sourceId]) return locus && locus !== "the flood" ? `${SHORT[sourceId]} ${locus}` : SHORT[sourceId].replace(/,$/, "");
  // Scholarly works: "Mark S. Smith, The Early History of God: …" -> "Smith, The Early History of God"
  const [author, title] = (reference ?? sourceId).split(", ");
  const name = author.split(" and ").map((a) => a.replace(/ Jr\.$/, "").split(" ").at(-1)).join(" and ");
  const short = title ? `${name}, ${title.split(/[:(]/)[0].trim()}` : name;
  return locus ? `${short}, ${locus}` : short;
}
