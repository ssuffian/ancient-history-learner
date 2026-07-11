# Relatability Fix Wave — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Tracks W1–W7 run as parallel workers in isolated git worktrees branched from `ux-overhaul`; each worker gets one track section + Global Constraints; merged sequentially afterward.

**Goal:** Close every issue from the 2026-07-11 fresh UX review: mid-tier relatability (derived edges), in-context temporal orientation, concept search, a geographically real map, badge explainers, structured counter-claims, seeded Meanwhile lanes, breadcrumbs, deity-aware labels, mobile timeline.

**Architecture:** Derived (computed) relationships join authored ones at the graph/projection layer so every entity clears a connection floor without content edits. UI tracks add orientation chrome (time strip, breadcrumbs, badge popovers). The map becomes a real equirectangular-projected Levant with an inline SVG basemap. One content track adds counter-claims, disambiguations, lane-seed events, and fixes leaked jargon.

**Tech Stack:** unchanged — Next.js 16 App Router, Zod, MDX, vitest. **No new npm dependencies.**

## Global Constraints

- **No new npm dependencies.** The map basemap is hand-authored inline SVG path data; fuzzy search is hand-rolled.
- **Engine/content split:** W1–W5, W7 must not edit `content/**`; W6 must not edit `src/**`.
- **Gate at track end:** `npm run lint:kb` (0 errors), `npx vitest run`, `npm run export:rdf`, `npm run build`.
- **House design system** (read globals.css + neighboring components; no new color literals; ink-density/certainty idioms preserved). Plain words in chrome; poetry only in prose.
- **Derived vs authored provenance is sacred:** computed edges must NEVER render as if they were authored claims — they carry no claim badges and are visually/semantically distinct ("appears together in…").
- Commit style: `feat:`/`fix:` + the two trailers used on this branch.
- New/owned test files per track; do not edit another track's test files.

---

### Track W1: Derived connections + connection floor + node-kind-aware labels

**Files:** Modify `src/lib/graph.ts`, `src/lib/projections/build.ts` (buildProfile, buildWeb), `src/lib/projections/peek.ts`, `src/components/RelationshipList.tsx`, `src/components/WebGraph.tsx` (render derived edges distinctly). Test: `tests/derived.test.ts` (new), may extend `tests/web.test.tsx` ONLY in appended describe blocks.

**Behaviors:**
1. `Graph.derivedNeighbors(id)`: computed co-occurrence edges — (a) co-participants of the same event, (b) co-cast of the same story, (c) person↔people via event lane membership. Each carries `{via: {kind: "event"|"story"|"lane", id, title}}`. Exclude pairs already connected by an authored relationship. Deterministic order (importance desc).
2. Profile + peek + web gain a derived section/edges, capped: profile "Appears alongside" section (max 8, each with "in <event/story title>" gloss); web graph shows derived edges dashed/faded with a legend entry and a toggle chip "Shared history" (on by default); peek topConnections may backfill from derived when authored < 3.
3. **Floor check test:** with the real corpus, every person entity must have ≥3 combined (authored+derived) connections; add a corpus test asserting no person has 0 combined and Jeroboam has ≥4 (he shares division-of-the-kingdom with rehoboam/israelites, story cast, lane…).
4. **Node-kind-aware group labels** in RelationshipList: when the OTHER endpoint (or self) is a deity, thread groups render as: covenant→"Worship & cult", conflict→"Contested worship", descent within pantheon→"Pantheon family". People pages listing deity edges use "Gods & cult". Non-deity groups unchanged.
5. Derived rows show NO claim badges; visually quieter (muted color, "via <title>" suffix). Never exported to RDF.

**Required tests:** derived pair from shared-event fixture; authored-suppresses-derived; cap at 8; Jeroboam floor on real corpus; deity label mapping; web toggle hides derived edges.

---

### Track W2: Time-context strip + breadcrumbs

**Files:** Create `src/components/TimeStrip.tsx`, `src/components/Breadcrumbs.tsx`, `src/lib/projections/time-context.ts` (pure). Modify `src/app/people/[slug]/page.tsx`, `src/app/events/[slug]/page.tsx`, `src/app/deities/[slug]/page.tsx` (time strip where dateable), and breadcrumbs on people/events/stories/eras/peoples/places/deities pages. Test: `tests/time-context.test.ts`, `tests/chrome.test.tsx` (new).

**Behaviors:**
1. `timeContext(kb, g, id)` (pure): resolve the entity's active span (from its events / era membership). Returns `{span, era, anchors: [{label, deltaText}], contemporaries: [{id,name}]}` where anchors are computed against FIXED reference points: the Exodus era, the fall of Jerusalem (-586), the Maccabean revolt (-167), and the crucifixion of Jesus (30) — pick the 2 nearest non-self anchors; deltaText like "~160 years before Jesus" / "about 420 years after the fall of Jerusalem". Contemporaries: top-3 by importance whose spans overlap, excluding self and same-family.
2. `TimeStrip` renders one quiet line under the profile header: era chip · anchor deltas · "contemporary with X, Y" · "see this moment on the timeline →" linking `/timeline?at=<midpoint>`. Renders nothing when the entity has no resolvable dates (no fake precision; person spans use event participation years).
3. `Breadcrumbs`: `Home › Eras › <Era> › <Entity>` on entity pages (era = primary membership; entities with no era: `Home › Browse › <Entity>`), `Home › Stories › <Story>`, `Home › Eras › <Era>` on era pages. Small, top of page, real links.
4. Judah Maccabee's strip MUST answer the review's test: shows "~160 years before Jesus" (or equivalent wording) — corpus test.

**Required tests:** anchor math (before/after/rounding to ~decade), nearest-2 anchor selection, no-dates → null, Judah↔Jesus corpus assertion, breadcrumb trails per page type.

---

### Track W3: Concept search + fuzzy + did-you-mean

**Files:** Create `src/lib/concepts.ts`. Modify `src/lib/search.ts`, `src/components/SearchPalette.tsx`. Test: extend `tests/search.test.ts` (owned by this track this wave) + `tests/concepts.test.ts` (new).

**Behaviors:**
1. `concepts.ts`: curated CONCEPTS map — ≥40 layperson terms → target(s) `{ids: string[], note?: string}`. Must include: passover→out-of-egypt story + exodus era; ten commandments/decalogue→covenant-at-sinai; hanukkah/chanukah/hannukah/chanukkah→rededication event; red sea/parting the sea→out-of-egypt; golden calf→covenant-at-sinai (note if no entity); ark of the covenant→capture-of-the-ark + return; promised land→conquest era; temple→dedication-of-the-temple + destruction events; menorah→rededication; babylonian captivity/diaspora→exile era; messiah→jesus + david; holy grail-adjacent nonsense excluded. Every id must exist (test validates against real KB).
2. Search pipeline: (a) exact/prefix/substring/aka tiers as today → (b) if a concept term matches (whole-query, case-insensitive, incl. multiword), splice concept hits at the top with a "concept" group label showing the note; (c) if still empty, fuzzy: edit-distance ≤2 against names/aka/concepts ("hannukah"→Hanukkah) rendered as "Did you mean —"; (d) empty state shows 5 nearest-by-distance suggestions instead of dead "Nothing matches".
3. Palette renders concept hits with a distinct eyebrow ("Concept · Passover → The Exodus").

**Required tests:** every CONCEPTS id exists in the KB (corpus test); "passover" returns exodus content; "hannukah" did-you-mean; "ten commandments" hits Sinai; existing tier tests still pass; fuzzy does not fire when literal results exist.

---

### Track W4: A legit map

**Files:** Rewrite `src/components/MapView.tsx`, `src/lib/map-layout.ts`; create `src/lib/geo/levant.ts` (projection + basemap path data); modify `src/app/map/page.tsx`. Test: `tests/map.test.tsx` (owned), `tests/geo.test.ts` (new).

**Behaviors:**
1. **Real projection:** equirectangular with cos(midLat) x-scale correction, fixed frame ~lon 32.0–37.5 / lat 29.0–34.5 (Goshen→Damascus band). `project(lat,lng)` pure + unit-tested against known cities (Jerusalem ≈ 35.23E/31.78N relative position sanity: south of Beth-shan, east of Gath, west of Dead Sea shore...).
2. **Basemap:** hand-authored inline SVG polylines/polygons in `levant.ts` — Mediterranean coastline (recognizable: Gaza strip curve, Carmel headland, Phoenician coast), Sea of Galilee, Jordan river, Dead Sea, and desert/highland tint bands. Stylize freely (the site's basalt/limestone idiom) but geography must be REAL — a person who knows the region must recognize it instantly. Water gets a distinct tone + subtle label ("The Great Sea", "Dead Sea"). Verify shape plausibility against your knowledge of the coastline; coordinates within ±0.15°.
3. Far-off places outside the frame (babylon, susa if present, nineveh…) render in an "Beyond the frame →" edge gutter with direction arrows + distance ("Babylon · 870 km east") — never silently dropped (corpus test: every place with coordinates renders somewhere).
4. Keep + improve: identified vs debated marker treatment, place labels with collision nudging, click→place page. Add era filter chips (places shown if referenced by events in that era; "All" default).
5. Screenshot before/after via dev server on a spare port (40NN) + agent-browser (session "w4", close after); include in report.

**Required tests:** projection known-point assertions; all-places-rendered corpus test; frame excludes none silently; era filter logic.

---

### Track W5: Provenance badges explained in place

**Files:** Modify `src/components/ClaimBadge.tsx` (+ wherever certainty/assertedBy chips render: ClaimCard/ClaimList/SourceList — inspect), create `src/lib/provenance-copy.ts` (single source of definitions, reused by /sources page if trivially possible without conflicting edits — /sources page is NOT owned by you; import-only changes there are allowed if zero-risk, else skip and note). Test: `tests/badges.test.tsx` (new).

**Behaviors:**
1. Every provenance/certainty/assertedBy badge becomes a focusable element with an accessible popover (CSS/`<details>`/aria-describedby tooltip — no new deps, keyboard reachable): one-sentence plain-English definition + "Full key →" link to `/sources`.
2. Definitions in `provenance-copy.ts`, vocabulary IDENTICAL to /sources page wording ("held by the project", not "project"): audit chip label text and align (e.g. render `held by project` style consistently or add the popover explaining the shorthand).
3. Definitions (write plainly): attested = physical/contemporary evidence; textual = the text says it, written later; traditional = a later tradition holds it; debated = scholars disagree — both sides shown; unattested = no surviving evidence; biblical/extra-biblical/archaeology/scholarly provenance one-liners; assertedBy = who stands behind the reading.

**Required tests:** popover text present + keyboard focusable; every Certainty/Provenance enum value has copy (enum-driven test so new values fail loudly); link to /sources present.

---

### Track W6 (content, Fable): Counter-claims, disambiguations, lane seeds, jargon purge

**Files:** `content/**` only.
1. **Structured counter-claims** (sibling claims with `relatedClaims` + scholar attribution): (a) jezebel.mdx — Baal cult as deliberate Omride statecraft (Finkelstein or similar registered scholar; register source if needed); (b) canaanites.mdx — verify the indigenous-emergence reading exists as a CLAIM (not just prose); add if prose-only (Dever already registered); (c) philistines.mdx — the Genesis-Philistines anachronism claim (patriarchal narratives place Philistines centuries before the Sea Peoples' ~1175 arrival; scholarly/debated).
2. **Jesus↔Hasmonean disambiguation:** claim on jesus.mdx (and a mirrored claim or gloss on judah-maccabee.mdx) stating plainly: no lineal descent — the gospels route his genealogy through David; the real connections are the Temple both dynasties defined and the Roman power that ended both; ~160 years separate Judah's revolt from the crucifixion. Cite gospels + Josephus as appropriate; certainty `textual`/`scholarly` as fits.
3. **Meanwhile lane seeds:** every non-Israelite lane gets ≥2 dated anchor events (new event entities, properly cited, correct lanes): egyptians (Battle of Kadesh -1274, Sheshonq campaign -925 if not already an event), assyrians (fill gaps around existing), babylonians (Nabopolassar rise -626 or Carchemish -605), persians (Cyrus takes Babylon -539, Behistun/Darius -522 or Xerxes), greeks (Ipsus -301 or Panium -200 — Panium is directly relevant: Judea changes hands), romans (Actium -31, census of Quirinius 6 CE), arameans (Hazael's rise -842 / Zakkur), philistines (already has events? verify; add Ashkelon fall -604 if thin), canaanites (Amarna letters -1350), ammonites/amalekites/moabites?? — lanes list: check `graph.lanes()`; seed the thin ones with what's honestly citable (Mesha stele -840 for Moab only if a moabites lane exists). All dates BCE negative; real citations (ANET/COS, Josephus, Herodotus — register sources per house pattern).
4. **Jargon purge:** grep content/ for developer-facing registry notes leaking into user-visible fields (the Hanukkah citation's "Tanakh-scoped book registry" note) — move such text into YAML comments or delete; user-facing strings speak to readers.
5. Gate + spot-check: `meanwhileAt` for -701 should now answer ≥4 lanes (write scratch check, don't commit).

**Required:** lint:kb 0 errors; every new event's lane/participants/place ids exist; no invented citations.

---

### Track W7: Mobile timeline

**Files:** Modify `src/components/TimelineBoard.tsx` (+ small helpers), `src/app/timeline/page.tsx` if needed. Test: extend `tests/timeline.test.tsx` ONLY with appended describe blocks (other tracks don't touch it this wave).

**Behaviors:**
1. Below `md`: replace the horizontal-scroll board with an era-paged vertical layout — era picker chips (spine order) + a vertical event list for the selected era grouped by lane (lane headers), tappable events, year chips left-aligned; Meanwhile works by tapping an event ("what else, then?" sets the cursor to that year and shows the answer panel inline).
2. Desktop layout unchanged (all existing tests must keep passing untouched).
3. Progressive: the vertical variant is CSS/conditional-render off a `matchMedia`/container query with SSR-safe default (desktop markup SSR'd; mobile swap after hydration is acceptable if flash-free, or CSS-only dual render with `hidden md:block` — prefer CSS-only).

**Required tests:** mobile variant renders era chips + vertical list from fixture; desktop DOM unchanged snapshot-ish assertion; cursor-from-tap sets the same state as board click.

---

## Merge order (controller): W1 → W2 → W3 → W4 → W5 → W7 → W6 (content last). Full gate per merge; fresh browser verification pass at the end.
