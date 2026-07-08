# Editorial UI + Stories — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Orchestrator authors complete briefs per task at dispatch time (`.superpowers/sdd/ed-task-*.md`), reviews between tasks, keeps `npm run build` green at every boundary.

**Goal:** Production-grade editorial UI for the five surfaces + the two question-axes (moment-cursor "Meanwhile" on the timeline; Story registry across web/profiles/map + `/stories`).

**Architecture:** Additive schema/projection extensions (Story, tagline, meanwhileAt) → design-system foundation → per-view rebuilds consuming projections at build time. Story content authored by Fable in a parallel worktree once the schema lands.

**Tech stack:** Existing (Next 16 App Router, Zod, MDX, Tailwind 4, vitest + jsdom/@testing-library). `next/font` for the serif display face. No new runtime visualization/font libraries beyond next/font.

## Global constraints
- Spec: `docs/superpowers/specs/2026-07-07-editorial-ui-and-stories-design.md` — binding.
- Every task boundary: `npx vitest run` green, `npx tsc --noEmit` exit 0; UI tasks also `npm run build` green (lint:kb + SHACL + next build).
- Schema/loader/linter/RDF changes are ADDITIVE (existing content keeps parsing; existing tests keep passing).
- Stories are editorial framing: no new factual claims; linter enforces cast/scene resolution (scenes must be events).
- Views stay dependency-free (SVG/React); label-collision and density fixes are layout work, not new libs.
- Engineering = Opus subagents; story/tagline authoring = Fable (worktree).
- Commits end with the session Co-Authored-By/Claude-Session trailer.

## Tasks
- **E1 — Story schema + tagline, loader, linter, RDF** (`src/lib/schema.ts`, `content.ts`, `linter.ts`, `ontology/compile.ts` + tests). Story zod schema per spec §3; `tagline?` on entity base; load `content/stories/*.mdx` into `kb.stories`; linter: unique story ids, cast/scene refs resolve, scenes are events, warn <2 cast or <1 scene; compile `kb:story/<id>` node (title, hook, ordered scenes, cast) — not nanopubs.
- **E2 — Projections + meanwhileAt** (`projections/types.ts`, `build.ts` + tests). `Profile.tagline?/stories[]`, `WebEdge.stories[]` (both endpoints in cast), `MapPlace.scenes[]`, `StoryProjection` + `buildStory`, pure `meanwhileAt(timeline, atYear, frameworkId?)` → per-lane `{state: 'during'|'before-after'|'quiet', ...}`; unit tests for during/nearest/empty-lane.
- **F1 (Fable, worktree, parallel after E1)** — 8–12 stories + taglines over the existing corpus per spec §7; gate-green before merge.
- **E3 — Design system + shell + home** (`src/app/layout.tsx`, `globals.css`, `src/app/page.tsx`, new `src/components/{SiteHeader,PageHeader,FigureFrame,Drawer,ClaimCard,StoryChip,EntityCard}.tsx` + tests). Fonts via next/font; tokens; header nav; editorial home landing (question cards + featured stories, graceful when stories not yet merged).
- **E4 — Profiles rebuild** (4 `[slug]` pages + profile components). Two-column editorial longread, taglines, In-the-stories, relationships-as-sentences, ClaimCards, sticky rail.
- **E5 — Timeline rebuild** (`timeline/page.tsx`, `TimelineBoard.tsx`, new `MeanwhilePanel.tsx`). FigureFrame treatment, readable labels/sticky lane heads, moment cursor + URL state (`?at=`), MeanwhilePanel via meanwhileAt, event Drawer with "set cursor/meanwhile" CTAs.
- **E6 — Web rebuild** (`WebGraph.tsx` + page). Larger canvas, relationship phrasing, StoryChips on edges, hover/entity cards, styled filters.
- **E7 — Map rebuild** (`MapView.tsx` + page). Label collision (offsets/leader lines), hover cards, "scenes set here" chips, editorial frame.
- **E8 — Stories surfaces** (`src/app/stories/page.tsx`, `stories/[slug]/page.tsx`). Index + longread story page per spec §5 (scene cards with evidence/meanwhile links); graceful with any story count.
- **E9 — Consolidated build + final whole-branch review** (requesting-code-review over editorial-ui branch; fix wave; merge decision via finishing-a-development-branch).

Sequencing: E1 → (launch F1 in worktree) → E2 → E3 → E4 → E5 → E6 → E7 → merge F1 when main tree idle → E8 → E9.
