# Task F3a report — deep past: patriarchs, egypt-and-exodus, conquest

Branch: `worktree-agent-a28e6ae23ddde6729`, fast-forwarded from stale `main` (d447180) to the intended base `editorial-ui` tip (6a7c62c, "Jerusalem + 2 Kings as shared anchors for era seeding") before authoring — the stale base lacked eras, stories, exodus frameworks, jerusalem, and 2kgs that the brief presumes.

## Entities by era (20 entities + 3 stories)

### patriarchs
- people: `abraham`, `sarah`, `isaac`, `jacob`
- events: `covenant-of-abraham` (place: hebron), `binding-of-isaac` (place: jerusalem via the traditional Moriah identification, modeled as a tradition-tagged claim citing 2 Chr 3:1), `descent-into-egypt` (place: goshen; byFramework early/late sojourn math)
- story: `the-binding-of-isaac` (scenes: covenant-of-abraham, binding-of-isaac)

### egypt-and-exodus
- people: `joseph`, `moses`, `ramesses-ii`
- places: `goshen`, `mount-sinai`
- events: `the-exodus` (byFramework early-exodus -1446 / late-exodus -1270..-1250, place: goshen), `sinai-covenant` (place: mount-sinai, byFramework)
- story: `out-of-egypt` (scenes: descent-into-egypt, the-exodus, sinai-covenant)

### conquest
- peoples: `canaanites`
- people: `joshua`, `rahab` (checked base — did not exist)
- places: `jericho`
- events: `crossing-the-jordan` (place: gilgal — base reuse; byFramework), `fall-of-jericho` (place: jericho; byFramework)
- story: `the-walls-of-jericho` (scenes: crossing-the-jordan, fall-of-jericho)

Era membership verified via `build:projections`: patriarchs cast = {abraham, isaac, jacob, joseph, sarah}, egypt-and-exodus = {moses, ramesses-ii}, conquest = {joshua, moses, rahab, ramesses-ii} + canaanites lane; stories attach to the right eras.

## Sources & agents registered
- `num` (Numbers), `2chr` (2 Chronicles) — biblical texts (2chr needed for the Moriah/temple-mount claim)
- `amarna-letters` — inscription (EA corpus, cited on canaanites)
- `kenyon-1957` — scholarly-work **+ agent** (Digging Up Jericho)
- `dever-2003` — scholarly-work **+ agent** (Who Were the Early Israelites)
- `hoffmeier-1996` — scholarly-work **+ agent** (Israel in Egypt)
- Reused from base: gen, exod, deut, josh, judg, num? (new), 1kgs, 2chr? (new), quran, talmud-bavli, josephus-antiquities, merneptah-stele, finkelstein-silberman-2001, kitchen-2003, mccarter (untouched)

## externalIds verified (web lookups, 2026-07-10)
Wikidata via wbsearchentities / Wikipedia pageprops API:
- abraham Q9181, sarah Q194808, isaac Q671872, jacob Q289957, joseph Q145746, moses Q9077, ramesses-ii Q1523, joshua Q7734, rahab Q1135632
- jericho: wikidata Q2402267 (Tell es-Sultan) + pleiades 687917 (confirmed via https://pleiades.stoa.org/places/687917/json — title "Jericho", reprPoint 35.444/31.871)
- mount-sinai Q169924 (Mount Sinai (Bible) — the biblical mountain, not the modern peak), goshen Q1261081 (Land of Goshen)
- canaanites: none added (people-entity, no warning)

## Disputes modeled (contradicts/refines wiring)
1. **Jericho** (marquee): Kenyon's 1550 BCE wall dating + no-LB-city verdict `contradicts` Josh 6; conservative rebuttal (erosion / Wood re-dating, framework: early-exodus) `contradicts` Kenyon; etiological-legend reading `refines` Kenyon. On both `jericho` and `fall-of-jericho`.
2. **Exodus dating**: framework-scoped claims — early (1 Kgs 6:1 literal) vs late (Exod 1:11 Pi-Ramesses + Merneptah ceiling), wired `contradicts`; era timeline carries byFramework dates.
3. **Exodus historicity**: F&S no-Egyptian-record/unhistorical `contradicts` the biblical account; Hoffmeier historical-core `contradicts` F&S and `refines` the account.
4. **Aqedah son**: Genesis names Isaac; Qur'an leaves son unnamed; later Islamic tradition (Ismail, Eid al-Adha) modeled as `contradicts` the Genesis claim — tradition-tagged both ways.
5. **Patriarchal historicity**: no-external-evidence + anachronisms (F&S) vs Kitchen's second-millennium defense, `contradicts` both directions; echoed on sarah/isaac/jacob (name-type claim vs eponym reading).
6. **Conquest vs settlement**: Joshua's blitzkrieg `contradicts` archaeology-mismatch claim (Dever/F&S); indigenous-emergence claims on canaanites `contradict` the Deuteronomic ban; Judges 1 modeled as the Bible's own inner dissent; all anchored to merneptah-stele claims (`supports` egyptians-merneptah-mention in base).
7. **Sinai location**: Jebel Musa identification modeled as debated modernIdentification (devotional, not evidential); Sinai/Horeb double-name as source-critical refines.

## Gate results
- `npm run lint:kb`: **0 errors** (2 pre-existing warnings: nob externalIds, 2kgs uncited — both from base)
- `npx vitest run`: **218/218 passed** (18 files)
- `npm run export:rdf`: compiles — 65 entities, 11 agents, 4 frameworks, 37 sources, 437 nanopubs; SHACL conforms

## Commits
1. `content: register deep-past sources and scholar agents`
2. `content: seed the patriarchs era`
3. `content: seed the egypt-and-exodus era`
4. `content: seed the conquest era`
5. report (this file)
