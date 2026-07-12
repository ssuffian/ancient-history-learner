/**
 * Curated layperson-vocabulary map for search. Visitors reach for words the
 * knowledge base does not name directly — "passover", "ten commandments",
 * "hanukkah" — and dead-end on an index keyed by entity/story/era titles. Each
 * key here is a normalized (lowercase, single-spaced) everyday term; the value
 * points it at one or more real KB ids plus a plain-words destination label
 * shown in the palette's concept eyebrow.
 *
 * Every id MUST exist in the knowledge base — `tests/concepts.test.ts` fails
 * the build otherwise, so this map can never rot past the content it targets.
 * Keys are the terms a layperson types; alternate spellings that fall outside
 * an exact key (e.g. "hannukah") are recovered by the fuzzy "did you mean"
 * tier, which also searches these keys.
 */

/** A concept's destination: the KB ids it resolves to, plus a display note. */
export interface ConceptTarget {
  /** Real KB ids (entities, stories, or eras). All must exist. */
  ids: string[];
  /** Plain-words destination shown after the arrow: "Passover → The Exodus". */
  note: string;
}

export const CONCEPTS: Record<string, ConceptTarget> = {
  // --- Exodus cluster ---
  passover: { ids: ["out-of-egypt", "egypt-and-exodus"], note: "The Exodus" },
  pesach: { ids: ["out-of-egypt", "egypt-and-exodus"], note: "The Exodus" },
  "the exodus": { ids: ["out-of-egypt", "the-exodus", "egypt-and-exodus"], note: "The Exodus" },
  "exodus from egypt": { ids: ["out-of-egypt", "the-exodus"], note: "The Exodus" },
  "the ten plagues": { ids: ["out-of-egypt", "the-exodus"], note: "The Exodus" },
  "plagues of egypt": { ids: ["out-of-egypt", "the-exodus"], note: "The Exodus" },
  "red sea": { ids: ["out-of-egypt"], note: "Out of Egypt" },
  "parting the sea": { ids: ["out-of-egypt"], note: "Out of Egypt" },
  "parting of the red sea": { ids: ["out-of-egypt"], note: "Out of Egypt" },
  "crossing the red sea": { ids: ["out-of-egypt"], note: "Out of Egypt" },
  "burning bush": { ids: ["moses", "out-of-egypt"], note: "Moses" },

  // --- Sinai cluster ---
  "ten commandments": { ids: ["sinai-covenant"], note: "The Covenant at Sinai" },
  "the ten commandments": { ids: ["sinai-covenant"], note: "The Covenant at Sinai" },
  decalogue: { ids: ["sinai-covenant"], note: "The Covenant at Sinai" },
  "covenant at sinai": { ids: ["sinai-covenant", "mount-sinai"], note: "The Covenant at Sinai" },
  "mosaic law": { ids: ["sinai-covenant", "moses"], note: "The Covenant at Sinai" },
  torah: { ids: ["sinai-covenant", "moses"], note: "The Covenant at Sinai" },
  "golden calf": {
    ids: ["sinai-covenant"],
    note: "The Covenant at Sinai (no dedicated entry yet)",
  },

  // --- Patriarchs cluster ---
  "abrahamic covenant": { ids: ["covenant-of-abraham"], note: "The Covenant of Abraham" },
  covenant: { ids: ["covenant-of-abraham", "sinai-covenant"], note: "The covenants" },
  akedah: { ids: ["binding-of-isaac", "the-binding-of-isaac"], note: "The Binding of Isaac" },
  "sacrifice of isaac": {
    ids: ["binding-of-isaac", "the-binding-of-isaac"],
    note: "The Binding of Isaac",
  },

  // --- Ark of the Covenant ---
  "ark of the covenant": {
    ids: ["capture-of-the-ark", "return-of-the-ark", "the-ark-in-enemy-hands"],
    note: "The Ark of the Covenant",
  },
  "the ark": {
    ids: ["capture-of-the-ark", "return-of-the-ark"],
    note: "The Ark of the Covenant",
  },

  // --- Conquest cluster ---
  "promised land": { ids: ["conquest"], note: "The Conquest of Canaan" },
  "conquest of canaan": {
    ids: ["conquest", "crossing-the-jordan", "fall-of-jericho"],
    note: "The Conquest of Canaan",
  },
  "walls of jericho": {
    ids: ["the-walls-of-jericho", "fall-of-jericho"],
    note: "The Walls of Jericho",
  },
  "battle of jericho": {
    ids: ["the-walls-of-jericho", "fall-of-jericho"],
    note: "The Walls of Jericho",
  },

  // --- Temple cluster ---
  temple: {
    ids: ["dedication-of-the-temple", "destruction-of-the-temple-70", "fall-of-jerusalem-586"],
    note: "The Temple",
  },
  "the temple": {
    ids: ["dedication-of-the-temple", "destruction-of-the-temple-70"],
    note: "The Temple",
  },
  "first temple": {
    ids: ["dedication-of-the-temple", "fall-of-jerusalem-586"],
    note: "Solomon's Temple",
  },
  "solomon's temple": { ids: ["dedication-of-the-temple"], note: "Solomon's Temple" },
  "second temple": {
    ids: ["rebuilding-the-temple", "herod-rebuilds-the-temple", "return-and-second-temple"],
    note: "The Second Temple",
  },
  "herod's temple": { ids: ["herod-rebuilds-the-temple"], note: "Herod's Temple" },
  "destruction of the temple": {
    ids: ["destruction-of-the-temple-70", "the-temple-falls", "fall-of-jerusalem-586"],
    note: "The Temple's destruction",
  },

  // --- Hanukkah / Maccabees ---
  hanukkah: { ids: ["rededication-of-the-temple"], note: "The Rededication of the Temple" },
  chanukah: { ids: ["rededication-of-the-temple"], note: "The Rededication of the Temple" },
  "festival of lights": {
    ids: ["rededication-of-the-temple"],
    note: "The Rededication of the Temple",
  },
  menorah: { ids: ["rededication-of-the-temple"], note: "The Rededication of the Temple" },
  maccabees: {
    ids: ["the-hammer", "maccabean-revolt", "judah-maccabee"],
    note: "The Maccabean Revolt",
  },
  "maccabean revolt": {
    ids: ["maccabean-revolt", "the-hammer", "hasmonean-independence"],
    note: "The Maccabean Revolt",
  },
  hasmoneans: { ids: ["hasmonean-independence", "hellenistic"], note: "The Hasmoneans" },

  // --- Exile & return ---
  "babylonian captivity": { ids: ["exile", "fall-of-jerusalem-586"], note: "The Exile" },
  "babylonian exile": { ids: ["exile", "fall-of-jerusalem-586"], note: "The Exile" },
  diaspora: { ids: ["exile"], note: "The Exile" },
  "rivers of babylon": { ids: ["by-the-rivers-of-babylon"], note: "By the Rivers of Babylon" },
  "return from exile": {
    ids: ["return-and-second-temple", "edict-of-cyrus", "rebuilding-the-temple"],
    note: "The Return",
  },
  "edict of cyrus": { ids: ["edict-of-cyrus", "cyrus"], note: "The Edict of Cyrus" },

  // --- Kingdoms ---
  "divided kingdom": {
    ids: ["divided-kingdom", "division-of-the-kingdom"],
    note: "The Divided Kingdom",
  },
  "united monarchy": { ids: ["united-monarchy"], note: "The United Monarchy" },
  "fall of samaria": { ids: ["fall-of-samaria"], note: "The Fall of Samaria" },
  "fall of jerusalem": {
    ids: ["fall-of-jerusalem-586", "destruction-of-the-temple-70"],
    note: "The Fall of Jerusalem",
  },

  // --- People-shaped concepts ---
  messiah: { ids: ["jesus", "david"], note: "Jesus and David" },
  christ: { ids: ["jesus"], note: "Jesus" },
  crucifixion: { ids: ["crucifixion-of-jesus", "jesus"], note: "The Crucifixion" },
  "queen of sheba": { ids: ["visit-of-the-queen-of-sheba"], note: "The Queen of Sheba" },
  "witch of endor": { ids: ["witch-of-endor", "the-night-at-endor"], note: "The Night at Endor" },
  "prophets of baal": {
    ids: ["contest-at-mount-carmel", "fire-on-carmel"],
    note: "The Contest at Mount Carmel",
  },
  "absalom's rebellion": { ids: ["absaloms-revolt"], note: "Absalom's Revolt" },
  "josiah's reforms": { ids: ["josiah-reform", "josiah"], note: "Josiah's Reform" },
};

/** All concept keys, normalized. Exposed for the fuzzy "did you mean" tier. */
export const CONCEPT_KEYS: string[] = Object.keys(CONCEPTS);
