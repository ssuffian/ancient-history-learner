# Task E7 report — Map view as basalt survey tablet

## What was built

### `src/lib/map-layout.ts` (new)
Extracted and rebuilt the map geometry as a pure, deterministic, testable module:
- `boundingBox(places)` — padded (~6%) lat/lng box with the **zero-span guards preserved** (single point / shared lat or lng collapse to a safe 0.5° pad).
- `project(p, box)` — lat/lng → SVG x/y within an 820×600 grid, latitude inverted for screen-y, with the same zero-span fallbacks (center the point) as the original.
- `computeLabelLayout(places, box)` — the **deterministic label de-collision** pass. For each marker it generates an ordered candidate list: the four adjacent anchors first (`right`, `left`, `above`, `below`, no leader), then a fixed fan of leader-line offsets (8 compass directions × 7 growing distances). It walks markers in the given deterministic order, checks each candidate's AABB against every marker box **and** every already-placed label box (strict overlap; touching allowed), and takes the first collision-free candidate. If every candidate collided it falls back to the furthest one, so the function is total. No randomness anywhere.

### `src/components/MapView.tsx` (rebuilt presentation, mechanics kept)
- SVG map now lives inside `FigureFrame` (basalt tablet), light `text-limestone` marks on dark stone, faint incised graticule + border, mono/lapidary feel.
- Markers: small light filled circles; **debated** places render dashed-stroke, hollow, with a "?" and are called out in the `FigureFrame` legend slot. `data-place-id`, `data-debated`, `<title>` marker tooltip, and `/places/<id>` links all **preserved**.
- Labels rendered from `computeLabelLayout` with `data-anchor` / `data-label-x` / `data-label-y`; leader-line fallbacks drawn beneath the marks.
- **Place cards** replace the old flat list: responsive grid (`sm:2 / lg:3`), region eyebrow, Fraunces name linking to `/places/<id>`, event count, debated marker, `modernIdentification.statement` in italic when present, deduped `StoryChip`s ("Scenes set here", one chip per storyId), and a Pleiades ↗ external link.

### `src/app/map/page.tsx`
Now uses `PageHeader` (eyebrow "The ground itself", explainer noting debated identifications are marked).

## TDD evidence
Reworked `tests/map.test.tsx`, keeping/reconciling all existing behavioral assertions (names, `/places/<id>` links, debated flag + legend, event counts via `<title>`, pleiades link, zero-span guard). Added the two required tests:
1. **Deduped StoryChip** — Shiloh fixture given 3 scenes across 2 stories asserts exactly one chip per storyId linking `/stories/<storyId>`.
2. **De-collision on a clustered fixture** — 3 near-identical Benjamin-hill-country coords. Asserted mechanism: each label's rounded `(textX, textY)` pair is **distinct** across all labels (documented in-test), plus a second test asserting no label-box/label-box and no label-box/marker-box overlaps.

Tests written before/with the implementation; iterated to green.

## Real-data overlap check (required)
Ran `computeLabelLayout` over the real KB (`buildMap` → 9 coord-bearing places, incl. the Gibeah/Ramah/Mizpah Benjamin cluster):
```
places: 9
label-label overlaps: 0
label-marker overlaps: 0
anchor distribution: {"right":8,"left":1}
leaders used: 0
PASS: no overlaps
```
The bar ("no overlaps for current data") is met; the cluster resolves purely with adjacent anchors, no leader lines needed.

## Verification
- `npx vitest run` → **173 passed (15 files)** (was 170; +3 net from the map suite).
- `npx tsc --noEmit` → **exit 0**.
- `npm run build` → **Compiled successfully** (exit 0). Only pre-existing unrelated warnings (KB `nob` externalIds; Next workspace-root inference).
- `npx eslint` on all changed files → exit 0.

## FIX: genuine cluster fixture

The original "clustered" de-collision fixture (Gibeah/Ramah/Mizpah, deltas of
~0.001-0.002°) was vacuous: with only those three places, `boundingBox` +
`project` auto-fit the tiny lat/lng span across the full 820×600 canvas,
stretching the trio to ~370-730px apart. Every label's first candidate
("right" anchor) was collision-free, so the de-collision branch in
`computeLabelLayout` (alternate anchors, leader-line fan) never executed —
the two tests passed even with de-collision deleted.

**Fix**: added a fourth, far-away anchor place ("Beth-shan", lat 33.5 / lng
37.5, ~2° away) to the fixture. It dominates `boundingBox`, so the trio's
tiny deltas compress into a few pixels after `project()`.

Projected-distance evidence (computed via the exported `boundingBox`/`project`,
asserted in the new first test):
- gibeah  → x≈44.25, y≈567.86
- ramah   → x≈44.57, y≈567.54
- mizpah  → x≈43.93, y≈567.22

Pairwise distances are all well under 1px — far inside the ~50px estimated
label-width for a 6-character name — so any first-candidate ("right" anchor,
label box roughly 50×17px at the marker) necessarily overlaps another trio
member's marker/label box, forcing the walk into `candidatesFor`'s later
candidates.

Added tests:
1. **Collision-forced proof** — asserts trio pairwise projected distances
   are all under a generous 50px label-width estimate (documents *why* the
   fixture collides, independent of the layout implementation).
2. **Distinct-anchor + branch-exercised** — existing distinct-textX/textY
   assertion, plus a new assertion that at least one trio label's chosen
   `anchor` is not the default `"right"`, or a leader line is used —
   provably exercising the de-collision branch rather than just checking a
   side effect of it.
3. **No-overlap** — unchanged AABB overlap check (still valid, now
   meaningful because collisions are actually possible).
4. **End-to-end rendered proof** — renders `<MapView>` with the fixture and
   reads `data-anchor` off the real `<text>` elements (and/or leader
   `<line>` count) to confirm the resolution is visible in the DOM, not just
   in the pure layout function.

No bug found in `map-layout.ts` or `MapView.tsx` — the existing de-collision
algorithm resolves the now-genuine collision correctly (verified: no
overlapping label boxes, no label/marker overlaps, at least one non-default
anchor chosen). No production code changed.

Verification: `npx vitest run tests/map.test.tsx` → 10 passed. `npx vitest
run` → 175 passed (15 files). `npx tsc --noEmit` → exit 0.

## Concerns
- Label widths are **estimated** (`CHAR_W ≈ fontSize·0.56`) since jsdom/SSR has no text metrics. The estimate is deliberately generous and consistent, so de-collision is reproducible and the no-overlap guarantee holds for current data; a much longer future place name or a far denser cluster could in principle force a leader-line/edge-clip that the estimate slightly over- or under-shoots. Bounds-clipping at the tablet edge is not enforced (not a requirement); candidates are accepted purely on non-collision.
- No new dependencies; fully deterministic.
