# F3c report — exile → Rome seeding

Branch `worktree-agent-a090d3f7514471c9d`. Note: the worktree was checked out at
`d447180` (pre-era-schema); the brief's stated base ("jerusalem + 2kgs exist in
base," stories/eras schema) matched `editorial-ui` HEAD `6a7c62c`, so the
worktree was fast-forwarded to it before authoring. No pre-existing files were
edited.

## Entities by era (24 entities, 3 stories)

**exile (586-538):** peoples/babylonians, people/nebuchadnezzar-ii,
people/jeremiah, places/babylon, events/fall-of-jerusalem-586,
stories/by-the-rivers-of-babylon

**return-and-second-temple (538-332):** peoples/persians, people/cyrus,
people/ezra, people/nehemiah, events/edict-of-cyrus,
events/rebuilding-the-temple. (ezra & nehemiah carry `eras:` override tags —
their careers post-date the seeded events, so computed membership alone would
strand them.)

**hellenistic (332-63):** peoples/greeks (one entity for Alexander +
Ptolemies/Seleucids; the internal splits are modeled in claims per brief),
people/alexander-the-great, people/antiochus-iv, people/judah-maccabee,
places/modiin (chosen over masada: it anchors the revolt event and story;
Masada's fall in 73/74 CE also lies past the roman era's 70 CE terminus),
events/alexander-conquers-the-levant, events/maccabean-revolt,
events/rededication-of-the-temple, stories/the-hammer

**roman (63 BCE-70 CE):** peoples/romans, people/herod, people/titus,
events/herod-rebuilds-the-temple, events/destruction-of-the-temple-70 (dated
`{from: 70, to: 70}` — CE-positive per brief), stories/the-temple-falls

Prophet choice: jeremiah (id `jeremiah`, matching the existing `jer` source)
over ezekiel.

## Sources registered (16) & agents (5)

Inscriptions: babylonian-chronicle, cyrus-cylinder, al-yahudu-tablets,
arch-of-titus. Biblical texts: ezra, neh, dan (matching the corpus's
book-abbreviation style; `kb:ezra` person vs `kb:source/ezra` IRIs don't
collide). Tradition: 1-maccabees, 2-maccabees, josephus-wars, arrian.
**Scholarly call on 1 Maccabees:** registered as `tradition`, not
`biblical-text` — deuterocanonical, outside the Tanakh, and the corpus's
biblical-text registry is Tanakh-scoped (precedent: Josephus as `tradition`);
the call is documented in the source's reference field. Scholarly works +
scholar agents: albertz-2003, kuhrt-1983, grabbe-2004, hengel-1974,
goodman-2007. All 16 are cited by at least one claim.

## externalIds verified (all via Wikidata API / Pleiades JSON lookups)

- nebuchadnezzar-ii Q12591 · cyrus Q8423 · alexander-the-great Q8409 ·
  herod Q51672 · titus Q1421 · antiochus-iv Q3356 · judah-maccabee Q111559 ·
  ezra Q191787 · nehemiah Q1025598 · jeremiah Q158825
- babylon: wikidata Q5684 + pleiades 893951 (https://pleiades.stoa.org/places/893951)
- modiin: wikidata Q12408891 (Modi'im, "ancient city, home of the Maccabees");
  no verified Pleiades id, omitted per rules
- Lookup endpoint: https://www.wikidata.org/w/api.php?action=wbsearchentities

## Disputes modeled (relatedClaims wiring)

1. **597 vs 586 evidence asymmetry:** Babylonian Chronicle corroborates the
   597 capture (supports), but breaks off before 586 — destruction attested
   only biblically + burn-layer archaeology (albertz). 587-vs-586 date debate
   as a `debated` claim.
2. **Cyrus Cylinder vs Ezra 1:** cylinder attests the policy, never mentions
   Judah — kuhrt-1983 claim `refines` both the cylinder and the edict claims
   (on cyrus, persians, and the event).
3. **Ezra's date (458 vs 398) and historicity** (grabbe `refines` /
   `contradicts` his commission claim); Nehemiah-Ezra overlap doubt refines
   the date debate.
4. **Alexander's Jerusalem visit:** Josephus legend (tradition:jewish)
   `contradicts` the no-battle-for-Judea scholarly claim; hengel assessment
   `refines` the legend (Talmud's Simon-the-Just variant cited).
5. **Revolt as civil war** (hengel) refines 1 Macc's persecution-only cause;
   Daniel's composition timestamp modeled on antiochus-iv and the event.
6. **Hanukkah's layered sources:** 1 Macc (no miracle) ← 2 Macc Sukkot
   explanation (refines) ← Talmud oil miracle, first attested ~6 centuries
   later (refines, tradition:jewish) ← rabbinic-reframe reading (goodman).
7. **Antiochus's three deaths** (1 Macc vs 2 Macc vs Dan 11:45) in one
   `debated` claim.
8. **Who burned the temple:** Josephus's exculpation of Titus `contradicted`
   by the Sulpicius Severus/Tacitus tradition (goodman), on both titus and
   the 70 CE event; Rome's account (arch-of-titus) vs Jewish memory (Ninth of
   Av, Yoma 9b "baseless hatred", Gittin 56b gnat legend) side by side.

## Gate results

- `npm run lint:kb`: **0 errors**, 1 warning (pre-existing: base entity `nob`
  lacks externalIds). KB: 69 entities, 47 sources.
- `npx vitest run`: **218/218 passed** (18 files).
- `npm run export:rdf`: compiles — 454 nanopubs, 13 agents, 47 sources.
- `npm run build:projections` (extra sanity): 69 profiles, 13 stories, 10 eras.

## Commits

- 96aaeb8 feat: register exile-to-Rome sources and scholar agents
- b625fcf feat: seed the exile era — Babylon burns Jerusalem, hosts the Bible
- f64aa59 feat: seed return & second temple — Persia says go home
- f36a1d8 feat: seed the hellenistic era — Alexander, Antiochus, and the Hammer
- d909837 feat: seed the roman era — Herod builds it, Titus burns it
- 88bb61a feat: add three exile-to-Rome stories
