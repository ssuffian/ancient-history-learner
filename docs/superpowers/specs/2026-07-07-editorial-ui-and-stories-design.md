# Editorial UI + Stories — Design Spec

**Date:** 2026-07-07
**Status:** Approved (user-confirmed design, this session)
**Extends:** `2026-07-06-formal-rdf-knowledge-core-design.md` (formal core, projections, and the four views are built; this spec makes the UI production-grade and wires the two question-axes into the existing views)

## 1. Problem

The four views work but read as debug harnesses: cramped `max-w-2xl` layouts, squished SVG labels, data-structure framing (Gantt bars, radial spokes, badge rows). And they cannot answer the questions a curious reader actually asks:
1. **"While X was happening, what was happening over in Y?"** (synchronicity)
2. **"How does this person relate to other people in famous stories?"** (story-anchored relationships)

Decision: keep the views conceptually; rebuild their UI to production quality in an **editorial/longread** design language, and answer both questions *inside* the views via a **moment cursor** (timeline) and a **Story registry** (web/profiles/map + a new `/stories` surface).

## 2. Design system — editorial longread

- **Typography:** serif display via `next/font` (Fraunces or Newsreader — implementer verifies availability/rendering) for headlines and entity names; body prose ≥1.125rem with generous line-height; sans (existing Geist) for UI chrome. Entity pages show an epithet-style **tagline** under the name (new optional one-line field, e.g. David — *"Shepherd. Outlaw. King."*).
- **Layout:** site-wide header nav (Stories · Timeline · Map · Web · Browse). Reading pages: ~65ch prose column + sticky right rail (claims/sources/mini-timeline) on `lg:`, stacking on mobile. Figure views: full-bleed `FigureFrame` with caption + legend, horizontal scroll contained, sticky lane/axis labels where applicable.
- **Components:** `SiteHeader`, `PageHeader`, `FigureFrame`, `Drawer` (real side panel replacing squished asides; bottom sheet on mobile), `ClaimCard` (statement-first readable card; badges after), `StoryChip`, `MeanwhilePanel`, `EntityCard`. Warm neutral palette; coherent provenance/certainty badge colors; deliberate dark mode.

## 3. Data model — `Story` (curated narrative layer)

`content/stories/<id>.mdx`:
```
type: story
id, title            # "David & Goliath"
hook                 # one line: "A shepherd, a giant, one stone."
cast: [{ entity, role }]   # role IN THIS STORY: "Saul's daughter, David's first wife"
scenes: [eventId, ...]     # ordered; each must resolve to an event entity
# prose body: the story told as a short longread
```
Also: optional `tagline` (one line) on all entities.

Stories are **editorial framing, not evidence**: they introduce no new factual claims; citations/certainty stay on events/claims. Linter (build-gate) rules: story ids unique; every `cast.entity` resolves; every `scenes` id resolves **to an event**; warn on a story with <2 cast or <1 scene. RDF: compile each story to a lightweight `kb:story/<id>` node (title, hook, ordered scene refs, cast refs) — not nanopublications.

## 4. Question-axes inside the views

- **Meanwhile (timeline):** clicking the axis or an event sets a **moment cursor** (vertical line), state in URL (`/timeline?at=-1010`, plus existing framework/filter state). A `MeanwhilePanel` answers per lane: the event in progress at that moment, else nearest before/after with hook text, else an honest empty state ("the sources go quiet in Ammon around now"). Event drawers and story scenes deep-link here ("Meanwhile, elsewhere →"). Pure helper `meanwhileAt(projection, atYear, frameworkId)` drives it (unit-tested: in-progress, nearest-before/after, empty lane).
- **Stories (web/profiles/map):** web edges show relationship phrasing + `StoryChip`s for stories where both endpoints are cast ("Michal ↔ David · *The Bride-Price*"); profiles gain **In the stories** (story cards with this entity's role); map places gain "scenes set here" (story+event chips).

## 5. Surfaces

- **`/stories`** index: hook lines + cast strips. **`/stories/[slug]`**: longread — hook, cast strip (linked, with roles), scene-by-scene event cards (date, place link, "read the evidence →" to the event profile, "meanwhile →" to the timeline cursor), prose body.
- **Timeline / Map / Web:** rebuilt in the design system; same conceptual views, uncramped (label collision handling on the map, staggered/readable labels on the timeline, larger canvas + hover cards on the web), plus the question features above.
- **Profiles:** two-column editorial longread (prose + In-the-stories + relationships-as-sentences left; sticky rail with ClaimCards grouped, sources, mini-timeline right).
- **Home:** editorial landing — hero, question entry cards (Meanwhile → timeline; Connections → web; Stories → index), featured stories, browse.

## 6. Projections (extend, stay pure)

`Profile.tagline?`, `Profile.stories: [{id,title,hook,role}]`; `WebEdge.stories: [{id,title}]` (both endpoints in cast); `MapPlace.scenes: [{storyId,storyTitle,eventId,eventName}]`; new `StoryProjection` + `buildStory(kb, graph, id)`; `meanwhileAt(...)` helper. Views keep consuming projections at build time; no runtime RDF.

## 7. Content (Fable lane)

8–12 stories over the existing 40-entity corpus (candidates: David & Goliath, Witch of Endor, Capture of the Ark, the Bride-Price, Saul Made King, Michmash, Nob Massacre, Gilboa, Hannah's Vow, Saul Rejected) + `tagline` lines for major entities. Cast/scenes reference existing ids (author a missing event only if a story needs it); same build gate; authored in a worktree, merged after gate passes.

## 8. Split, testing, scope

- Engineering (schema/loader/linter/RDF/projections/design system/all view rebuilds/story surfaces) = Opus subagents; story + tagline authoring = Fable.
- Tests: extend schema/linter/projection suites for Story + meanwhileAt; component tests for MeanwhilePanel, story chips, story page; all existing tests stay green; `npm run build` (lint:kb + SHACL + next build) green at every task boundary.
- Out of scope: global Ask bar (fast follow), deployment, periods beyond the current corpus.
