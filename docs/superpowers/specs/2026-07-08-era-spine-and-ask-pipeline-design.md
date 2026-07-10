# Era Spine + Ask Pipeline — Design Spec

**Date:** 2026-07-08
**Status:** Approved (user: "go to town")
**Extends:** the formal-core spec (2026-07-06) and editorial-UI spec (2026-07-07). Both remain in force.

## 1. Problem

The site answers questions *within* one narrow window (judges→kings) but the reader's flow starts a level higher: eras ("the Moses stuff," "the Judges," "the Kings") → a period's world → its people → lateral "meanwhile" moves. There is no era layer, the corpus stops at ~1200–930 BCE, and there is no tooling for the original spec's "question-driven growth" — questions asked in a Claude Code session should become permanent, gate-checked content.

## 2. The era spine (full sweep of ancient Judaism)

Ten eras, `content/eras/<id>.mdx` (MDX registry like stories: YAML frontmatter + a "what's going on in this time" prose essay):

| id | title | default range | dating |
|---|---|---|---|
| patriarchs | The Patriarchs | ~-2000 → -1600 | traditional |
| egypt-and-exodus | Egypt & Exodus | -1600 → -1250 (byFramework early/late exodus) | debated |
| conquest | The Conquest | -1250 → -1150 | debated |
| judges | The Judges | -1150 → -1030 | debated |
| united-monarchy | The United Monarchy | -1030 → -930 (byFramework high/low) | debated |
| divided-kingdom | The Divided Kingdom | -930 → -586 | anchored |
| exile | The Exile | -586 → -538 | anchored |
| return-and-second-temple | Return & Second Temple | -538 → -332 | anchored |
| hellenistic | The Hellenistic Age | -332 → -63 | anchored |
| roman | Rome & the Destruction | -63 → 70 | anchored |

Frontmatter: `{ type: era, id, title, hook, from, to, byFramework?, dating: traditional|debated|anchored, order }`. Exact ranges are Fable's call at authoring time with scholarly care; the table is directional. `dating` drives the UI's ink treatment — a `traditional` era wears the hatched/uncertain rendering; the era model never fakes precision (this extends the site's honesty ethos to the eras themselves).

**Membership is computed, never hand-maintained:** events belong to every era their date range overlaps (framework-aware); people/places/stories inherit eras through their events (participation/scene/place); an optional `eras: [id]` override on any entity handles date-less cases. Ask-pipeline content lands in the right era automatically.

## 3. Surfaces

- **Home:** the **era spine** becomes the lead artifact — a clickable horizontal band (Patriarchs→Rome), each segment showing title + entity count; `dating: traditional/debated` segments hatched; thin eras honestly labeled ("2 entries — ask to grow it"). Lenses + stories remain below.
- **`/eras/[slug]`:** the era page — hook, dating badge (+ framework variants), prose essay, cast grouped by type (people/peoples/places), events (chronological, YearChips), stories set in the era, **era-level meanwhile** ("active lanes in this era" + neighbor-era links prev/next), and an honest empty state for thin eras with a pointer to the ask pipeline.
- **Timeline:** an **era band** above the lanes (clickable; `?era=<id>` zooms the visible domain to that era's active-framework range; cursor/meanwhile unchanged within it). Era band segments use the dating ink treatment.
- **Profiles/stories:** each entity/story shows its era chip(s) linking to the era page.

## 4. Data/engineering changes

- Schema: `Era` zod schema (registry like Story, MDX-loaded); `eras?: string[]` on entity base (override tag). Linter: era id==filename, unique, valid `byFramework` keys resolve to frameworks, `from<=to`, override tags resolve; warn on entity whose computed+tagged eras are empty. RDF: one lightweight `kb:era/<id>` node (label, hook, range, dating); membership is derived, not asserted in RDF (it's computable).
- Projections: `computeEraMembership(kb, graph, frameworkId?)`; `EraProjection` (cast/events/stories/lanes/neighbors/counts) + `buildEra`; era band data added to `TimelineProjection`; home spine data (id, title, dating, counts). All pure; views consume at build time.
- New peoples lanes (content): assyrians, babylonians, persians, greeks (Seleucids/Ptolemies), romans, canaanites — so era-level and moment-level meanwhile have lanes across the sweep.

## 5. Content seeding (Fable, parallel worktree batches)

Every era gets a starter cast so the spine is real on day one (~10–15 entities + 1–2 stories per era; the ask pipeline deepens later). Batches are file-disjoint (each creates its own assigned peoples/sources/agents; reuse existing registries where present):
- **Batch A — deep past:** patriarchs, egypt-and-exodus, conquest (Abraham→Joseph, Moses/Aaron/Miriam, pharaohs incl. Ramesses II, Joshua, Rahab, Jericho…; canaanites lane; Merneptah already exists).
- **Batch B — the gap and the kingdoms:** judges-era fill (Deborah, Gideon, Samson, Ehud…), divided-kingdom starter (Jeroboam, Ahab/Jezebel, Elijah, Hezekiah, Josiah, Sennacherib…; assyrians lane).
- **Batch C — exile to Rome:** Nebuchadnezzar/exile, Cyrus/Ezra/Nehemiah, Alexander, Maccabees/Hasmoneans, Herod, destruction of 70 CE (babylonians/persians/greeks/romans lanes).
Every batch: full factoid rigor (ids, assertedBy, citations to registered sources, tradition parallels, contradictions modeled), era essays' claims live on events not eras, gate-green before merge. Era MDX essays themselves are a separate small batch (F2) authored first so era pages render.

## 6. The `/ask` pipeline (Claude Code project skill)

`.claude/skills/ask/SKILL.md` — invoked as `/ask <question>` in a Claude Code session in this repo. The skill instructs the agent to:
1. Parse the question; check what the KB already answers (load projections; cite existing entities).
2. Research the gap (WebSearch/WebFetch; prefer the open corpora already cataloged in `docs/prior-art`: Pleiades, Oracc, Sefaria, OpenBible; verify external ids before adding).
3. Author schema-valid content answering it (entities/events/claims/sources/agents; stories only if warranted), following `docs/crosswalk.md` conventions (assertedBy, certainty, tradition parallels).
4. Validate: `npm run lint:kb` (0 errors) + `npx vitest run` + `npm run export:rdf`.
5. Report: a summary of what was added, which era pages/views now answer the question, and the diff left uncommitted (or committed on request) for human review — the git-diff review workflow from the original spec.
The skill is documentation + workflow (no runtime site feature, no API endpoint).

## 7. Testing & constraints

Era schema/loader/linter tests; membership unit tests (overlap incl. framework variance, inheritance via events, override tag, empty case); EraProjection/buildEra tests; era band + era page + spine render tests (jsdom); all existing 187 tests stay green; `npm run build` green at every task boundary; all routes stay static. YearChip already handles CE years (roman era ends +70). No new runtime deps.

## 8. Out of scope

Runtime AI answering on the site; eras beyond 70 CE (rabbinic and later — the model supports adding more era files); re-architecting existing views beyond the era band/chips; deployment.
