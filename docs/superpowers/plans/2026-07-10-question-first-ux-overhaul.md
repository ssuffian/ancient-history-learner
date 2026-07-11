# Question-First UX Overhaul — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **Execution note (this run):** tracks T0–T8 are dispatched to parallel worker agents in isolated git worktrees, one branch per track (`ux/t<N>-<slug>`), merged sequentially by the orchestrator in T9. Each worker receives exactly one track section plus the Global Constraints. Within a track, workers follow TDD (test first, watch it fail, implement, watch it pass) using the explicit test cases listed in the track; micro-step checkboxes are collapsed into per-track acceptance gates because workers are competent agents with the full track in context.

**Goal:** Turn a tool-first scholar's site into a question-first knowledge base — search everywhere, progressive era→story→person zoom, lateral hops that answer "who was his son?", "how do Maccabees relate to Jesus?", "what were the Canaanite gods?" without dead ends.

**Architecture:** One schema wave (kinship direction, `deity` entity type, computed importance) unlocks five parallel UI tracks (search/nav, profiles, timeline, network, eras) and three parallel content tracks (Solomon court, Hasmonean bridge + Jesus, Canaanite deities). Everything flows through the existing KB → graph → projections pipeline; no runtime AI, no new services.

**Tech Stack:** Next.js 16 App Router (RSC + a few client components), Zod 4 schemas, gray-matter MDX content, vitest + @testing-library/react, existing design tokens (basalt/limestone/bronze/lapis, Spectral/display fonts). **No new npm dependencies.**

## Global Constraints

- **No new npm dependencies.** Fuzzy search, drawers, palettes: hand-rolled with existing deps only.
- **Engine/content split is sacred:** UI tracks (T1–T5) must not edit `content/**`; content tracks (T6–T8) must not edit `src/**` and must follow `docs/ask-pipeline.md` guardrails (no invented citations; unsourceable statements are `ai-synthesis`/`unattested` or omitted; scope ends at 70 CE).
- **The build gate must pass at every track's end:** `npm run lint:kb` (0 errors), `npx vitest run` (all green), `npm run export:rdf`, `npm run build`.
- **Match the house design system** — read `src/app/globals.css`, `tests/design-system.test.tsx`, and neighboring components before writing UI. Reuse `PageHeader`, `Drawer`, `EntityCard`, chip/eyebrow idioms. No new color literals; use existing CSS vars/utility names.
- **Match the house voice** in content: read 3 existing entities of the same type first; claims carry `id`, `provenance`, `certainty`, `citations` with real loci, `assertedBy`; disputes are parallel claims with `relatedClaims`.
- **Kill the private dialect in chrome, keep it in prose:** navigation and control labels use plain words (Connections, Eras, Search, Dating debates). Poetic register stays in essays/hooks.
- **Every page keeps working with zero JS** where it does today (RSC pages); client components are leaves.
- Commit style: `feat:`/`fix:`/`docs:` + the existing `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>` trailer convention used in this repo, plus session link trailer.

---

### Task T0: Schema + graph plumbing (kinship, deity, importance)

**Files:**
- Modify: `src/lib/schema.ts`
- Modify: `src/lib/graph.ts`
- Modify: `src/lib/linter.ts`
- Modify: `src/lib/content.ts` (only if deity needs loader wiring — inspect first; entities are discriminated-union parsed, so adding the variant to `Entity` should flow through)
- Modify: `src/lib/ontology/compile.ts`, `src/lib/ontology/context.ts`, `src/lib/ontology/shacl.ts`, `shapes/entity.ttl` (map `deity` to a class, e.g. `kb:Deity`; extend SHACL type enumeration; extend JSON-LD context)
- Modify: `src/components/EntityLink.tsx` (ROUTE map gains `deity: "deities"`)
- Create: `src/app/deities/[slug]/page.tsx` (clone `src/app/peoples/[slug]/page.tsx` structure: ProfileHeader + claims rail + relationships + stories; omit map/tribe specifics; eyebrow "DEITY · <pantheon>")
- Test: `tests/schema.test.ts`, `tests/graph.test.ts`, `tests/linter.test.ts`, `tests/compile.test.ts`, `tests/shacl.test.ts` (extend existing files, follow their fixture patterns in `tests/fixtures/`)

**Interfaces (later tracks rely on these exact names):**
- `schema.ts`: `Kinship = z.enum(["father","mother","son","daughter","ancestor","descendant","sibling"])`; `Relationship` gains `kinship: Kinship.optional()` (only meaningful when `type === "descent"`; linter warns if set on other types). Semantics: **`kinship` describes the `to` entity relative to the declaring entity** — `david.mdx` declaring `{to: jesse, type: descent, kinship: father}` means "Jesse is David's father."
- `schema.ts`: `Deity = z.object({ type: z.literal("deity"), ...base, domain: z.string().optional(), pantheon: z.string().optional() })`; added to `Entity` union and `EntityType` enum.
- `schema.ts`: base gains `prominence: z.number().int().min(1).max(5).optional()` (editorial override; optional everywhere, no backfill required).
- `graph.ts`: `Graph` gains:
  - `importanceOf(id: string): number` — `(prominence ?? 0) * 100 + degree(id) * 2 + storyCastCount(id)` where degree counts unique neighbor ids (both directions) and storyCastCount counts stories whose cast includes the id. Deterministic, cheap, memoized.
  - `byTypeRanked(type: EntityType): LinkedEntity[]` — `byType` sorted by `importanceOf` desc, then name asc.
  - `kin(id: string): { parents: LinkedEntity[]; children: LinkedEntity[]; siblings: LinkedEntity[] }` — from descent edges with kinship, both directions, using the inversion map father/mother→child, son/daughter→parent, sibling↔sibling, ancestor/descendant excluded from strip (they're not immediate family).
- Inversion map exported: `INVERT_KINSHIP: Record<Kinship, Kinship | "child" | "parent">` (document that rendered inverse of father/mother is the ungendered "child", of son/daughter is "parent").

**Required test cases (write first, watch fail):**
1. `schema.test.ts`: a deity entity parses; kinship field parses on descent; prominence bounds enforced (0 and 6 rejected).
2. `graph.test.ts`: fixture with david/jesse/solomon kinship edges → `kin("david").parents` = [jesse], `kin("david").children` = [solomon]; `importanceOf` ranks a 5-edge node above a 1-edge node; `byTypeRanked` puts it first.
3. `linter.test.ts`: kinship on a `marriage` edge yields a **warning** (not error); deity with dangling relationship target still errors.
4. `compile.test.ts` / `shacl.test.ts`: deity round-trips to RDF and passes SHACL.

**Acceptance:** full gate green; `npm run export:rdf` emits deity class without SHACL violations. Commit per logical unit (schema, graph, linter, ontology, route).

---

### Task T1: Search (⌘K), nav truth, /browse, 404 recovery

**Files:**
- Create: `src/components/SearchPalette.tsx` (client) + `src/lib/search.ts` (pure scoring, testable)
- Create: `src/app/browse/page.tsx`
- Create: `src/app/not-found.tsx`
- Modify: `src/components/SiteHeader.tsx` (nav items + search trigger), `src/app/layout.tsx` (mount palette with server-built index), `src/app/web/page.tsx` (title/eyebrow → "Connections"), `src/components/ProfileHeader.tsx` (aka spacing), `src/app/page.tsx` (drop the 115-card dump; curated start grid + link to /browse)
- Test: `tests/search.test.ts` (new), `tests/home.test.tsx`, `tests/components.test.tsx` (extend)

**Interfaces:**
- `src/lib/search.ts`: `buildSearchIndex(kb, graph): SearchDoc[]` where `SearchDoc = { id, href, name, aka: string[], type: "person"|"people"|"place"|"event"|"deity"|"story"|"era", tagline?: string, importance: number }`; `searchDocs(docs, query): SearchDoc[]` — case/diacritic-insensitive; rank: exact name prefix > word prefix > substring > aka match; ties by importance desc. Pure function, no React.
- `SearchPalette` behavior: ⌘K / Ctrl-K / `/` opens; also a visible "Search" button in SiteHeader (magnifier + "Search ⌘K"); arrow keys + Enter navigate; Escape closes; renders grouped by type with taglines; zero-state shows the 8 highest-importance docs as suggestions. Use existing Drawer-like overlay idiom or a centered dialog styled with house tokens; focus-trapped, `role="dialog"`, `aria-label="Search"`.
- Index is built server-side in `layout.tsx` (KB already loads there or can) and passed as a prop — ~150 docs, fine to inline in HTML.
- Nav becomes: **Stories · Timeline · Map · Connections · Eras · Browse · Sources** (Eras route lands in T5; use `/eras` href now — T5 provides the page; if T5 hasn't merged when you test, it's acceptable for the link to 404 in this worktree, note it in the final report). "Browse" points to `/browse` (real page: type-tabbed, importance-ranked grid reusing `EntityCard`, with client-side type filter chips; include deities section when present). `/#browse` anchor dies; home keeps a trimmed curated grid (top 8 people by `byTypeRanked`, 6 stories) + "Browse everything →".
- `not-found.tsx`: house-styled, "Nothing at this address." + top-8 importance suggestions + link to /browse and home. (Era-slug-specific suggestions are T5's; this is the global net.)
- `ProfileHeader.tsx` fix: ensure a literal space/text separation so textContent reads "David aka Dawud" — e.g. `{profile.name}{" "}<span…>`.

**Required tests:** scoring order (prefix beats substring; aka hits; importance tiebreak); palette opens on keydown and lists results (jsdom, fire ⌘K); /browse renders all types grouped; not-found renders suggestions; ProfileHeader textContent contains "David aka" with space. Home no longer renders 46 person cards (assert curated count).

**Acceptance:** gate green; keyboard-only walkthrough works (document in commit message).

---

### Task T2: Profile redesign — grouped connections, family strip, peek drawer

**Files:**
- Modify: `src/components/RelationshipList.tsx`, `src/components/EntityLink.tsx`, `src/components/ProfileRail.tsx` (if it lists relationships too), `src/app/people/[slug]/page.tsx`
- Create: `src/components/FamilyStrip.tsx`, `src/components/PeekDrawer.tsx` (client) + `src/app/peek/[id]/route.ts` (GET → JSON mini-profile)
- Test: `tests/components.test.tsx` (extend), `tests/peek.test.ts` (new — route handler unit: call GET with a kb fixture… follow how other tests build fixtures; if route testing is awkward, factor `buildPeek(kb, graph, id)` into `src/lib/projections/build.ts` and unit-test that, route stays a thin shell)

**Interfaces:**
- `buildPeek(kb, g, id): Peek | null` where `Peek = { id, href, name, tagline?, type, eraChips: {id,title}[], topConnections: {id, name, gloss}[] (≤3, by importanceOf of target), stories: {id, title}[] (≤3), summary }`.
- `RelationshipList` groups by thread with plain-English headers in this order: **Family** (descent+marriage), **Rivals & wars** (conflict), **Allies & covenants** (alliance+covenant), **Succession** (succession), **Tribe & people** (tribal-membership). Within a group, **one row per target entity** — merge multi-edges; stack each edge's gloss/claims under the single row (claims remain expandable exactly as today). Empty groups don't render.
- `FamilyStrip`: horizontal strip on person pages above Connections: `parents → SELF → children` (names clickable, spouses inline after self, e.g. "m. Michal"); renders only if `kin()` returns anything. Uses `g.kin(id)` from T0.
- `EntityLink` becomes a client "peek link": click opens `PeekDrawer` (reuses `Drawer`) fetching `/peek/[id]`; drawer footer "Open full page →". Modified-click / middle-click / keyboard "Enter" still navigate directly (progressive enhancement: it stays an `<a href>`; intercept plain left-click only). Non-JS: plain link.
- Duplicate-row bug: David currently shows Saul twice, Nahash twice (one row per edge). The merge-by-target fix must kill this — add a regression test with a two-edges-same-target fixture asserting one row.

**Required tests:** grouping order + headers; merge-by-target (regression); FamilyStrip renders Jesse→David→Solomon chain from kinship fixture; peek payload shape + top-3 ranking; EntityLink still renders `<a href>` (SSR snapshot).

**Acceptance:** gate green. Note: content with kinship lands in T6–T8; FamilyStrip must degrade to nothing when kinship is absent (assert with kinship-free fixture).

---

### Task T3: Timeline — never open empty, honest Meanwhile, dating behind disclosure

**Files:**
- Modify: `src/components/TimelineBoard.tsx`, `src/components/MeanwhilePanel.tsx`, `src/app/timeline/page.tsx`, `src/lib/projections/build.ts` (only if the default-window computation belongs there — export `densestWindow(timeline): {from,to}`)
- Test: `tests/timeline.test.tsx`, `tests/projections.test.ts` (extend)

**Interfaces & behaviors:**
- **Default viewport:** full corpus extent (first event start → last event end) fitted to width, NOT a fixed 2000 BCE window. `?at=YEAR` still zooms/centers as today.
- **Lane collapse:** lanes with zero events in the visible window collapse to a single stacked row: "7 quiet lanes — Amalekites, Ammonites, … (expand)". Expandable client-side. Lanes with events sort by event count desc.
- **In-lane label collision:** events in one lane that overlap in time stack into sub-rows (simple greedy interval-partitioning) instead of overprinting labels.
- **Meanwhile placement:** the answer panel renders directly under the cursor line inside/adjacent to the board (sticky within the board container), not 700px below; dropping a cursor visibly highlights + scrolls the panel into view if needed.
- **Honesty threshold:** per lane, only report an event within ±75 years of the cursor; otherwise the lane says "sources quiet here" — never "X, 648 years later." Panel headline states the year and how many lanes answered.
- **Dating debates disclosure:** chronology framework pills + provenance/certainty checkboxes move into a collapsed `<details>`-style section labeled "Dating debates & filters" with one plain sentence per framework (descriptions already exist in `content/frameworks/*.yaml` — pass them through). Collapsed by default; a chip shows when non-default filters are active.
- Copy: page title stays "Timeline"; kill "Every lane at once" / "tablet" from UI chrome (fine in the intro prose italics if desired, but controls/board headers use plain words).

**Required tests:** default window equals corpus extent (fixture); ±75y threshold (event at 80y → "quiet", at 60y → shown); lane collapse partitions correctly; overlap stacking assigns non-colliding rows; frameworks disclosure renders descriptions.

**Acceptance:** gate green; screenshot before/after in the track report (use agent-browser if a dev server is available in the worktree — `npx next dev --port 40NN`, unique port, close after).

---

### Task T4: Connections (né Web) — sane default, honest filters, merged edges

**Files:**
- Modify: `src/components/WebGraph.tsx`, `src/app/web/page.tsx`, `src/lib/graph.ts` (`buildWeb` in `src/lib/projections/build.ts` — inspect where web nodes/edges assemble)
- Test: `tests/web.test.tsx` (extend)

**Behaviors:**
- **Default focus:** no `?focus=` → highest `importanceOf` node (David today), not alphabetical-first Abner.
- **Merge duplicates:** one node per entity id (kill the two-Sauls bug); parallel edges between the same pair merge into one edge whose label is the highest-signal gloss (shortest label) with "+N more" affordance; all glosses visible in the edge tooltip/detail.
- **Thread chips = isolate, matching copy:** default all-on; clicking a chip isolates that thread (all others fade/hide); clicking again returns to all. Intro copy rewritten to match exactly: "Tap a thread to see only those ties — descent draws the family tree." Add regression test: clicking "Descent" keeps descent edges visible.
- **Edge labels:** hide labels by default on nodes with >5 edges; show on hover/focus of an edge; never draw a label across the focus node (offset along the edge, at 40% length, with background halo). If true collision-free layout is out of scope, hover-only labels are the accepted fallback — no overprinting ever.
- **Retitle:** page title/eyebrow "Connections · who stands around whom". (Nav label handled in T1; route stays `/web` — add `/connections` as an alias only if trivial: a `redirect()` page file.)
- Re-center buttons get visible affordance (small labeled "focus" button on node hover, not a bare icon).

**Required tests:** default focus = max importance (fixture); node dedupe (two edges same pair → 1 node each, 1 merged edge); isolate semantics; page has "Connections" heading.

**Acceptance:** gate green; before/after screenshots in track report.

---

### Task T5: Eras as the zoom hub

**Files:**
- Create: `src/app/eras/page.tsx` (index: the spine, vertically, each era with hook, date band + dating badge, top-4 cast by importance, story count — the "level 1" zoom surface)
- Modify: `src/app/eras/[slug]/page.tsx` + `src/components/EraView.tsx`: cast sections ranked by `importanceOf` (not alphabetical) with the top 3 visually larger (existing card grid, first 3 span wider / larger type per house idiom); embedded **era event strip** (simple horizontal RSC strip of the era's events in date order with year chips, linking to event pages — reuse `YearChip`/`EventDate` formatting, no client JS needed); "Stories set here" stays; prev/next era stays.
- Modify: era `notFound` → suggestions page listing all 10 eras (use Next's `not-found.tsx` in the eras segment).
- Test: `tests/eras.test.tsx` (extend)

**Required tests:** /eras index renders 10 eras in spine order; era cast first item = highest importance (fixture); event strip in date order; unknown slug renders era suggestions (not the black 404).

**Acceptance:** gate green.

---

### Task T6 (content): Solomon and the Davidic court

**Files (create in `content/people/` unless noted):** `solomon.mdx`, `bathsheba.mdx`, `nathan.mdx`, `absalom.mdx`, `adonijah.mdx`, `joab.mdx`; events in `content/events/`: `davids-census.mdx`? — no: keep to four: `absaloms-revolt.mdx`, `succession-of-solomon.mdx`, `dedication-of-the-temple.mdx`, `visit-of-the-queen-of-sheba.mdx`; story in `content/stories/`: `the-succession.mdx` (Adonijah's feast vs Nathan+Bathsheba's palace coup, 1 Kgs 1–2). Modify: `david.mdx` (add kinship edges: jesse kinship father — update existing edge; children solomon/absalom/adonijah via their files' edges is enough — declare on the child side: each child declares `{to: david, type: descent, kinship: father}`; add `{to: bathsheba, type: marriage}` on solomon? no — bathsheba declares marriage to david), `rehoboam.mdx` (replace the skip-generation edge with `{to: solomon, type: descent, kinship: father}`; keep a Davidic-line claim on it), `michal.mdx` untouched.
- **Kinship convention:** declare descent child→parent with `kinship: father|mother` (matches "Jesse is David's father" pattern); linter requires targets exist, so order file creation accordingly.
- **Prominence:** solomon `prominence: 5`; bathsheba/absalom 3; nathan/adonijah/joab 2.
- **Claims discipline:** temple construction/dedication dated ~-966 to -959 `byFramework` where the exodus frameworks disagree is NOT needed (those frameworks date the exodus) — use default range with a `debated` scholarly claim on the chronology (cite kitchen-2003 / finkelstein-silberman-2001, both registered). Tel-limits honesty: Solomon has zero direct extrabiblical attestation — say so in a headline claim (`scholarly`/`debated`), mirroring the David Tel Dan treatment. Sheba visit: `textual` + a `traditional` Ethiopian/Islamic tradition claim (Qur'an source is registered as quran? check `content/sources/`; if absent, register `quran.yaml` following existing tradition-source pattern).
- Story cast roles in-story ("the mother who worked the palace", etc.); scenes reference the new events; hooks one line.
- Every person: `externalIds.wikidata` (real Q-ids: Solomon Q37085, Bathsheba Q212458, Nathan Q471247, Absalom Q212604, Adonijah Q518715, Joab Q380792 — verify each on Wikidata before writing; if you cannot verify, omit and accept the linter warning).
- Prose essays in house voice, 2–4 paragraphs, data-over-dogma framing.

**Acceptance:** `npm run lint:kb` 0 errors, warnings only where accepted; `npx vitest run` green; `npm run export:rdf` clean; the David page (dev render) shows Family strip Jesse → David → Solomon… (verify with T2 merged if available; otherwise assert via `kin()` in a scratch test — do not commit scratch).

---

### Task T7 (content): From the Maccabees to Rome to Jesus

**Files:** people `simon-thassi.mdx`, `john-hyrcanus.mdx`, `alexander-jannaeus.mdx`, `salome-alexandra.mdx`, `hyrcanus-ii.mdx`, `aristobulus-ii.mdx`, `pompey.mdx`, `mariamne.mdx`, `jesus.mdx`; events `hasmonean-independence.mdx` (-142), `pompey-takes-jerusalem.mdx` (-63), `herod-takes-jerusalem.mdx` (-37, includes Mariamne marriage context), `crucifixion-of-jesus.mdx` (~30 CE, `date.default {from: 30, to: 33}` — positive years are CE); story `the-last-hasmonean.mdx` (Mariamne: the dynasty Herod married, crowned, and killed) OR `the-roman-handshake.mdx` (Pompey in the Holy of Holies) — pick ONE, the strongest. Modify: `judah-maccabee.mdx` (add sibling edge to simon-thassi `kinship: sibling`, succession edge), `herod.mdx` (marriage → mariamne; alliance → rome exists), `titus.mdx` untouched.
- **The chain must be walkable:** judah —sibling→ simon —(son)→ john-hyrcanus —(son)→ jannaeus —marriage→ salome-alexandra —(sons)→ hyrcanus-ii & aristobulus-ii —conflict→ pompey; herod —marriage→ mariamne (granddaughter of both rivals — descent edges to hyrcanus-ii/aristobulus-ii per Josephus); jesus: no fabricated genealogy edges — connect via claims + events (born under Herod's reign claim citing gospels-source if registered — check `content/sources/` for gospel/NT sources; if absent register `gospel-matthew.yaml`, `gospel-luke.yaml` as `biblical-text` or `tradition` per existing NT handling — inspect how quran/other tradition sources are typed first) and the crucifixion event on the `romans` lane (or `israelites`? use the lane whose people the event narratively belongs to — Pompey/crucifixion events: lane `romans`).
- Jesus entity: person, prominence 4, traditions `[christian, jewish]`? — inspect Tradition enum usage on existing figures (david has islamic-tradition claims); claims: existence (Josephus Antiquities 18.63 Testimonium — `debated`, scholar-attributed; Tacitus if a source exists, else omit), crucifixion under Pilate (`textual`), relation to Hasmonean/Herodian timeline (project-asserted `ai-synthesis`? NO — use biblical/textual citations to gospels + Josephus). Tone: strictly historical-critical, same register as the David minimalism/maximalism treatment. Scope ends 70 CE — no church history.
- Sources: `josephus-antiquities`, `josephus-wars`, `1-maccabees` already registered. Add scholar agents only if citing a scholarly work not yet registered (check `content/agents/`).
- Wikidata ids for all (Pompey Q125414, John Hyrcanus Q312595, Jannaeus Q310950, Salome Alexandra Q260648, Simon Q329141, Mariamne Q253896, Hyrcanus II Q436290, Aristobulus II Q535677, Jesus Q302 — verify each; omit if unverifiable).
- Prominence: jesus 4? No — jesus 5 (highest-recognition figure in the corpus for laypeople), pompey 3, salome-alexandra 3, others 2.

**Acceptance:** gate green; a graph-path scratch check confirms judah-maccabee → … → herod path exists via `neighbors()` hops (≤6); "how do Maccabees relate to Jesus" answerable: Hanukkah event → Judah → succession chain → Herod → "born under Herod" claim + crucifixion event visible on timeline's right edge.

---

### Task T8 (content): The gods of Canaan and the God of Israel

**Depends on T0's deity type.** **Files:** deities `content/deities/el.mdx`, `baal.mdx`, `asherah.mdx`, `dagon.mdx`, `yhwh.mdx`; modify people/peoples: `elijah.mdx` (+conflict → baal, gloss "Carmel was a duel between rain-gods — and YHWH answered by fire"), `jezebel.mdx` (+covenant → baal patronage), `israelites.mdx` (+covenant → yhwh), `philistines.mdx` (+covenant → dagon), `canaanites.mdx` (+covenant → el, baal, asherah); story `fire-on-carmel.mdx` cast gains baal (role: "the rain franchise that didn't answer").
- Deity entities: `pantheon` ("canaanite", "philistine — adopted canaanite", "israelite"), `domain` ("high god, father of the council", "storm & rain", "mother goddess, consort", "grain — reassigned to fishing by later readers", "covenant god of Israel — origins debated").
- **This is the flagship data-over-dogma content — treat it like the David entry:** El/YHWH merger scholarship (Mark S. Smith, *The Early History of God* — register `smith-2002.yaml` source + `content/agents/smith-2002.yaml`? follow agent file conventions in `content/agents/` exactly — inspect two first), Kuntillet Ajrud "YHWH and his Asherah" inscriptions (`archaeology`/`debated`, real citation: Meshel excavation reports or Smith), Ugarit/Ras Shamra tablets for the pantheon (register `ugaritic-texts.yaml` as `inscription` type source; CTA/KTU loci), Deut 32:8-9 Most High / sons of God text-critical claim (DSS 4QDeut^j vs MT — `textual`/`debated`), bull iconography, Elephantine? (skip — post-586, thin). Every claim real-cited or omitted; NO invented loci.
- yhwh.mdx must be written with care and respect in strictly academic register: origins claims marked `debated`+scholar-attributed, biblical self-presentation claims marked `biblical`/`textual`, and the entity summary framed as "how the Hebrew Bible presents" + "what scholarship reconstructs". No claims about theological truth either way — same epistemic humility the site's David entry models.
- Relationship claims cite: 1 Kgs 18 (Carmel), Judg 16 / 1 Sam 5 (Dagon), 2 Kgs 23 (Josiah purging Asherah/Baal from the Temple — add conflict edge josiah → baal + asherah in `josiah.mdx` — yes, include josiah).
- Prominence: yhwh 5, baal 4, el 4, asherah 3, dagon 2.

**Acceptance:** gate green including RDF export with deity class; /deities/baal renders (T0's route); canaanites page links gods; fire-on-carmel cast includes Baal.

---

### Task T9: Integration, gate, harsh re-review, fixes, report

Orchestrator-run (not a worker):
1. Merge order: T0 → T1 → T2 → T3 → T4 → T5 → T6 → T7 → T8 (schema first, UI next, content last so linter validates against final engine). Full gate after every merge; fix conflicts at merge time.
2. Full-gate + `npm run build` on the integrated branch.
3. Fresh harsh usability agent re-runs the three canonical questions in a browser against the integrated build + a design-consistency pass (screenshots: home, browse, search open, david, solomon, timeline default, connections default, era index, deity page, mobile home/timeline).
4. Orchestrator fixes P0/P1 findings (spot agents for parallelizable fixes).
5. Final commit(s); report to user: what shipped, what the re-review still flags, content coverage deltas, before/after on the three questions.

---

## Self-Review (run after writing)

- Spec coverage: search ✓ (T1), nav dialect ✓ (T1/T3/T4), progressive zoom ✓ (T5 hub + T1 home + T2 peek), lateral hops ✓ (T2 + T6–T8 content), timeline honesty ✓ (T3), network bugs ✓ (T4), Solomon ✓ (T6), Maccabees→Jesus ✓ (T7), Canaanite gods ✓ (T8), importance ranking ✓ (T0 + consumers), 404s ✓ (T1/T5), aka bug ✓ (T1), filter inversion ✓ (T4), duplicate edges ✓ (T2/T4).
- Type consistency: `importanceOf`/`byTypeRanked`/`kin` names used identically in T0/T1/T2/T4/T5. `Kinship` enum spelled identically in T0/T6/T7.
- Known deliberate deviation: track-level granularity instead of 2–5-minute steps — workers are full agents with the complete track brief; each track carries explicit test cases and acceptance gates instead.
