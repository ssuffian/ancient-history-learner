# Era Spine + Ask Pipeline — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Orchestrator authors complete briefs at dispatch time (`.superpowers/sdd/era-task-*.md`), reviews between tasks, keeps `npm run build` green at every boundary. Engineering = Opus; content = Fable (worktrees).

**Goal:** An era layer (Patriarchs → 70 CE) over the knowledge graph — clickable era spine on home, era pages, timeline era band — with computed membership, seeded starter content for every era, and an `/ask` project skill that turns Claude Code questions into permanent gate-checked content.

**Architecture:** `Era` as an MDX registry (like Story) with framework-aware ranges + `dating` honesty flag; membership computed in the projection layer (events by date overlap, others inherited via events, optional override tag); views consume projections at build time; content seeded by three file-disjoint Fable batches; the ask pipeline is a repo skill, not a site feature.

**Spec:** `docs/superpowers/specs/2026-07-08-era-spine-and-ask-pipeline-design.md` — binding, incl. the 10-era table and batch assignments.

## Global constraints
- Additive at every step: existing content parses, all 187 tests stay green, `npm run build` green at each task boundary, all routes stay static.
- Era membership computed, never hand-tagged (override tag is the exception, not the rule). `dating` drives hatched ink for traditional/debated eras.
- Fable batches file-disjoint (assigned peoples/sources/agents per batch; reuse existing registries); gate-green in worktree before merge; merge only when main tree idle.
- Commits carry the session trailer.

## Tasks
- **G1 — Era schema + loader + linter + RDF** (`schema.ts`, `content.ts`, `linter.ts`, `ontology/compile.ts` + tests). Era zod per spec §2 (incl. `dating` enum, `order`, optional `byFramework`); `eras?: string[]` on entity base; load `content/eras/*.mdx` → `kb.eras`; linter rules per spec §4; `kb:era/<id>` RDF node.
- **F2 (Fable, worktree, after G1) — the 10 era MDX files.** Frontmatter per spec table (ranges refined with scholarly care; early/late-exodus + high/low-chronology byFramework where relevant; register any new framework needed) + genuine "what's going on in this time" essays (prose only; factual claims stay on events). Gate-green.
- **G2 — membership + projections** (`projections/types.ts`, `build.ts`, `scripts/build-projections.ts` + tests). `computeEraMembership(kb, graph, frameworkId?)`; `EraProjection` + `buildEra`; era-band data in `TimelineProjection`; home spine data with counts; era chips data on `Profile`/`StoryProjection`. Pure; framework-aware; tested incl. inheritance + override + empty era.
- **G3 — era surfaces** (`src/app/eras/[slug]/page.tsx`, home spine in `HomeHero`/`page.tsx`, timeline era band + `?era=` zoom in `TimelineBoard`, era chips on profiles/stories + tests). Per spec §3; dating ink treatments; honest thin-era empty state; all static.
- **F3a / F3b / F3c (Fable, parallel worktrees, after G3 merges F2)** — seeding batches per spec §5 (A: patriarchs/exodus/conquest + canaanites; B: judges fill + divided kingdom + assyrians; C: exile→Rome + babylonians/persians/greeks/romans). Each ~10–15 entities + 1–2 stories per era, full factoid rigor, gate-green.
- **G4 — `/ask` project skill** (`.claude/skills/ask/SKILL.md` + a short `docs/ask-pipeline.md`). Per spec §6; includes the validation checklist and the diff-review handoff contract.
- **G5 — consolidated build + final whole-branch review** (controller-led if reviewer agents glitch again; objective gate: tests/tsc/build/lint; triage deferred list).

Sequencing: G1 → (F2 worktree ∥ G2 main) → review G2 → G3 (merge F2 first) → F3a ∥ F3b ∥ F3c (worktrees) → merge serially when idle → G4 → G5.
