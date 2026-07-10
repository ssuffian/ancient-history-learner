# Task F2 Report — The Ten Era Files

**Date:** 2026-07-09
**Author:** Fable (era spine content batch F2)
**Worktree branch:** `worktree-agent-a79e40d19f8c90a6f` (fast-forwarded onto `editorial-ui` @ 5fea071, which carries the Era schema layer)

## Eras authored (`content/eras/*.mdx`)

| order | id | title | range | dating | byFramework |
|---|---|---|---|---|---|
| 1 | patriarchs | The Patriarchs | -2000 → -1600 | traditional | — |
| 2 | egypt-and-exodus | Egypt & Exodus | -1600 → -1250 | debated | early-exodus: -1600 → -1446; late-exodus: -1600 → -1250 |
| 3 | conquest | The Conquest | -1250 → -1150 | debated | — |
| 4 | judges | The Judges | -1150 → -1030 | debated | — |
| 5 | united-monarchy | The United Monarchy | -1030 → -930 | debated | high-chronology: -1030 → -930; low-chronology: -1000 → -930 |
| 6 | divided-kingdom | The Divided Kingdom | -930 → -586 | anchored | — |
| 7 | exile | The Exile | -586 → -538 | anchored | — |
| 8 | return-and-second-temple | Return & Second Temple | -538 → -332 | anchored | — |
| 9 | hellenistic | The Hellenistic Age | -332 → -63 | anchored | — |
| 10 | roman | Rome & the Destruction | -63 → 70 | anchored | — |

All ten default ranges match the directional table exactly; adjacent eras touch only at boundaries (no overlap warnings). Each essay is 5 paragraphs in house voice: period shape, regional power map, biblical claim, evidence/scholarship stated honestly, tradition's afterlife. No formal claims blocks (per spec, factual claims live on events, not eras).

## Range rationale (deviations = the framework variants, which were mine to set)

- **patriarchs -2000 → -1600, `traditional`:** this is tradition's own arithmetic (1 Kgs 6:1's 480 years + the 430-year sojourn puts Abraham ~2000 BCE), and the essay says so plainly — academic scholarship treats the narratives as later tradition (Thompson/Van Seters vs. the Albright school), so the range is a courtesy to tradition, flagged for the UI's hatched treatment.
- **egypt-and-exodus byFramework (new):** `early-exodus` ends **-1446** (1 Kgs 6:1 read literally: 480 years before Solomon's temple ~966); `late-exodus` ends **-1250** (Pi-Ramesses of Exod 1:11 under Ramesses II; Merneptah ~1208 as terminus). Default range = late-exodus (majority position). Both start -1600 (Hyksos/New Kingdom sojourn window).
- **united-monarchy byFramework:** `high-chronology` = the full default -1030 → -930 (Saul's accession through the Shechem split, 10th-c. monumental strata Solomonic per Mazar). `low-chronology` = **-1000 → -930**: Finkelstein's revision doesn't move David/Solomon as figures so much as shrink the polity — a ~10th-c. chiefdom without the Saulide state horizon — so the low variant starts at David's conventional floruit rather than Saul's traditional accession. This variant range was a judgment call (the framework is about strata reassignment, not regnal dates); documented here for review.
- **divided-kingdom onward, `anchored`:** synchronisms with Assyrian/Babylonian records (Qarqar 853, Black Obelisk 841, fall of Samaria 722, Sennacherib 701, deportations 597/586) and Persian/Greek/Roman fixed points (Cyrus 539/538, Alexander 332, Pompey 63, destruction 70 CE) — ranges taken as-is from the table. -930 (rather than -931) kept for the split so the boundary meets united-monarchy's `to` exactly.

## Frameworks registered (`content/frameworks/`)

- **early-exodus.yaml** — "Early Exodus (15th century)": 1 Kgs 6:1 literal, ~1446 under Amenhotep II; conservative scholarship; treats "Rameses" in Exod 1:11 as anachronistic updating.
- **late-exodus.yaml** — "Late Exodus (13th century)": Pi-Ramesses + Merneptah Stele; ~1270–1250 under Ramesses II; majority position among scholars positing a historical exodus.

(high-chronology / low-chronology were already registered.)

## Gate results

- `npm run lint:kb` — **0 errors** (1 pre-existing warning: `nob` lacks externalIds). 44 entities, 30 sources; SHACL conforms, 0 invariant violations.
- `npx vitest run` — **206/206 passed** (17 files).
- `npm run export:rdf` — compiles; dataset now carries **4 frameworks**, 302 nanopubs.

## Notes for the merger

- The worktree branch was behind `editorial-ui` when work began (pre-Era-schema); it was fast-forwarded to 5fea071 before authoring. Merge should be clean: all changes are new files (10 era MDX + 2 framework YAML + this report).
