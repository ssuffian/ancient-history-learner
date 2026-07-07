# Ancient Israel Knowledge Site — Design Spec

**Date:** 2026-07-06
**Status:** Approved design, pending implementation plan
**Scope:** Slice 1 (knowledge graph + thin versions of all four views), with roadmap for later phases

---

## 1. Vision

A personal website for exploring the historical narrative of ancient Israel (Joshua → Judges → Samuel → Kings) alongside its anthropological and archaeological context. The driving question pattern: *"During the transition from judges to kings, what was happening with the other tribes, with Egypt, with the Philistines? How do the biblical names and stories line up with historical understandings?"*

The site's intellectual posture:

- **Multiple traditions side by side** — Jewish, Christian, Islamic, and academic readings presented as distinct, never flattened.
- **Honest about uncertainty** — clearly distinguish what the text says, what tradition adds, and what evidence supports.
- **Careful with the modern edge** — keep ancient genealogy and modern political claims separate.
- **Connections over isolated facts** — the value is in how people, places, events, and traditions link.

## 2. Core architectural idea: the knowledge graph is the spine

Everything the site does is a **projection of one knowledge graph**:

| View | Projection |
|---|---|
| Timeline | events onto time (multi-lane by nation/actor) |
| Map | events and places onto space |
| Network web / address book | entities onto their typed relationships |
| Profile pages | one node in full detail |

The graph — nodes, typed edges, events, claims, sources — is the product. Views are consumers. The expensive work is authoring well-cited content; rendering it is cheap. Adding a view never requires touching data.

## 3. Data model

### 3.1 Entities (nodes)

All entities share: `id` (stable slug), `type`, `name`, `aka[]`, `summary`, MDX narrative body.

- **Person** — tribe, relationships (via edges), tradition affiliations.
- **People/Nation** — origin, relationship to Israel. Also serves as a timeline **lane** (lanes are derived from the graph, never hand-authored per event).
- **Place** — coordinates, region, modern identification (identification itself can be a `Debated` claim).
- **Event** — participants (refs), place (ref), date (see §3.4), the connective tissue between nodes.

### 3.2 Relationships (typed edges)

`{ from, to, type, claims[] }` where type ∈ `descent | marriage | tribal-membership | conflict | alliance | covenant | succession`. The family tree is the network web filtered to `descent`; the address book is the ego-graph of any node.

### 3.3 Claims (the atomic unit)

Every fact — an event's occurrence, a date, a relationship, a location identification — is backed by a **Claim**:

```
{
  statement: string,
  provenance: Biblical | Extra-biblical text | Archaeology | Scholarly | AI synthesis,
  certainty: Attested | Textual | Traditional | Debated | Unattested,
  citations: SourceRef[],        // must resolve to the source registry
  tradition?: Jewish | Christian | Islamic | Academic,   // for parallel readings
  relatedClaims?: ClaimRef[]     // e.g. "contradicts", "supports"
}
```

Where traditions diverge (Queen of Sheba's identity, Rahab's marriage), multiple parallel claims coexist, each tagged with its tradition. AI-synthesized statements are always explicitly `provenance: AI synthesis`.

### 3.4 Dates and chronology frameworks

Biblical chronology disputes are systematic, not random. The schema models **named chronology frameworks** (e.g. `early-exodus`, `late-exodus`, `high-chronology`, `low-chronology`, `academic-consensus`). An event's date is a range, optionally varying per framework:

```
date: {
  default: { earliest, latest },              // years BCE
  byFramework?: { [frameworkId]: { earliest, latest } }
}
```

The timeline exposes a **chronology toggle**; switching frameworks shifts the whole board coherently.

### 3.5 Sources (first-class registry)

`{ id, type: biblical-text | inscription | archaeological-report | scholarly-work | tradition, reference, url? }`. Citations must point at registry entries — never loose strings. Biblical citations carry book chapter:verse.

## 4. Content format & integrity

- **One file per entity**: `content/people/david.mdx`, `content/events/battle-of-ebenezer.mdx`, `content/places/shiloh.mdx`, `content/peoples/philistines.mdx`, plus `content/sources/*.yaml`. YAML frontmatter holds structured data (claims, relationships, dates); the MDX body holds narrative prose.
- **Zod schemas** validate every file at build time.
- **KB linter** (build-time, failing): every ref resolves; every citation points to a registered source; every claim carries provenance + certainty; no orphaned entities.
- Git is the review workflow: AI-generated content lands as diffs the user reviews before merge.

## 5. Content pipeline: question-driven growth

Content grows by **answering research questions**, not bulk seeding. Each question → a research task → a batch of schema-validated entities/claims/events → reviewed as a git diff → merged. A lightweight `questions/` log links each question to the entities it spawned.

Seed content = answers to the six threads in the user's learning brief:
1. Tribal confederation → kingship transition (Samuel, Saul, the Philistine pressure)
2. Peoples of the ancient Near East and their interrelations
3. Genealogy as a structuring key (Rachel/Leah → Judah/Ephraim; Abraham's branching)
4. Tradition vs. archaeological evidence (Tel Dan, Merneptah, 4QSamuel)
5. Sacred space and its movement (Shiloh → Nob/Gibeon → Jerusalem; illegitimate shrines)
6. Geography of key sites (Shiloh, Dan, Gibeah, Jabesh-Gilead, hill country, Edom, Kush, Sheba)

Target seed scale: ~30–50 events, ~15–25 people, ~8–12 places, ~6–8 peoples covering conquest → united monarchy (~1400/1250–930 BCE, spanning rival chronologies).

**Model usage:** content research/generation uses Fable (historical synthesis, tradition-weighing, citation tagging); engineering uses Opus.

## 6. Views (slice 1: all four, thin)

Breadth-first: simple-but-working versions of all views ship together, so cross-view linking — the point of the site — works from day one.

- **Timeline** (`/timeline`) — horizontal time axis (BCE), parallel lanes derived from peoples/actors. Events as points/bars sized by date-range uncertainty; certainty encoded visually (solid vs. faded/hatched) with a legend. Chronology-framework toggle. Filters by provenance/certainty. Click → side panel with claims, badges, citations, profile links.
- **Map** (`/map`) — pins for places (thin v1: static map layer, markers, event links per place; debated identifications visually flagged).
- **Network web** (`/web`) — ego-graph focus mode: pick an entity, see immediate typed connections, expand outward. Edge-type filters (descent only = family tree; conflict only = war map, etc.). No all-at-once hairball.
- **Profiles** (`/people/[id]`, `/peoples/[id]`, `/places/[id]`, `/events/[id]`) — header, narrative body, claims table with provenance/certainty badges, relationships, mini timeline strip, sources list.

## 7. Tech stack

- **Next.js (App Router) + TypeScript + React**, deployed on **Vercel**. Static generation — no database, no auth in v1.
- **Tailwind + shadcn/ui**; warm, scholarly, readable design.
- **Zod** for schema validation; MDX for narrative content.
- Visualization libraries chosen at implementation time per view (candidates: custom SVG/D3 for timeline, MapLibre/Leaflet for map, a force/dag layout lib for the web) — the plan will evaluate against the thin-view requirements.

## 8. Error handling & testing

- Build fails on any KB-linter violation (broken ref, unregistered citation, untagged claim, invalid schema).
- Unit tests for schema validation and the linter; representative fixture entities.
- Rendering smoke tests for each view over fixture data.
- Content correctness is handled by the human-review-of-diffs workflow, not automated tests.

## 9. Roadmap (post-slice-1)

- **Deepen views**: richer timeline interactions, regional overlays on the map, multi-hop web exploration.
- **Themes/essays**: MDX essays citing graph entities (worship centralization, Judah/Ephraim rivalry).
- **Evidence layer surfacing**: dedicated "text vs. evidence" panels per major claim.
- **Live AI layer** (optional, later): "ask anything" over the corpus; vetted answers feed back into the graph via the question pipeline.
- Data model already supports all of the above; no re-architecture anticipated.

## 10. Out of scope for slice 1

Database, authentication, live AI answering, essays, mobile-specific polish, periods outside conquest → united monarchy (data model supports them; content comes later via the question pipeline).
