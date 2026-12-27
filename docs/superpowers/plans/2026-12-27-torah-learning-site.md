# Torah Learning Site (first slice) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Seven working pages that teach the Torah, with the Flood, the Binding of Isaac and the Exodus complete.

**Architecture:** A YAML content layer in `content/torah/` is loaded and validated by `src/lib/torah/`. Server pages load it; small client components handle the voice filter, tree, map and reveals. The existing knowledge base is untouched apart from new sources.

**Tech Stack:** Next.js 16, React 19, Tailwind 4, zod, js-yaml, vitest. No new runtime dependencies.

**Spec:** `docs/superpowers/specs/2026-12-27-torah-learning-site-design.md`

## Global Constraints

- Every content entry has at least one citation to a registered source, with a passage.
- The Torah's count and BCE dates never share an axis; no BCE year is derived from biblical ages.
- Voices, in order: `torah`, `jewish`, `christian`, `islamic`, `neighbors`, `scholars`.
- Scenes are 40-90 words. Plain language; no jokes at a tradition's expense.
- Color is never the only signal. Works at 375px wide, by keyboard, and in dark mode.
- Nothing from the family-history site. Nothing pushed or deployed.

## Review Focus

- `?voice=` or `?person=` with an unknown value: falls back to the default, no crash.
- Choosing a voice a page has nothing for: says so, never a blank section.
- A person with two wives, a cousin marriage or an unknown mother: tree and relationship finder stay correct (Jacob; Amram and Jochebed).
- Two people with no blood link (Zipporah and Noah both descend from Noah in the text, but her line is not given): says no link is given.
- A reader arriving on an old URL (`/web?focus=david`): lands on a working page.

### Task 1: Content layer
**Files:** Create `src/lib/torah/{schema,load,lint,cite}.ts`, `tests/torah-content.test.ts`; modify `scripts/lint-kb.ts`.
**Produces:** `loadTorah(root?): Promise<Torah>` with `{stories, people, names, neighbors, questions, tellers, places}`; `lintTorah(t, kb): LintIssue[]`; `citeHref(sourceId, locus): string | undefined`; `VOICES`.
- [ ] Tests: a missing citation, unknown source, unknown person/story/place id, duplicate story order, and a parent born after a child each give an error; `citeHref("gen","Gen 6:9")` links to Sefaria, `citeHref("quran","Q 11:42")` to the verse, unknown sources give undefined; the real content has no errors.
- [ ] Implement; run; commit.

### Task 2: Kinship and the Torah's count
**Files:** Create `src/lib/torah/kin.ts`, `tests/torah-kin.test.ts`.
**Produces:** `familyOf(people,id)`, `lineTo(people,id)`, `relationship(people,a,b): {phrase, path} | null`, `aliveAt(people, year)`.
- [ ] Tests: Jacob and Esau are brothers; Joseph and Judah are half-brothers; Rebekah is the daughter of Isaac's first cousin; Isaac and Moses give an ancestor phrase; Zipporah and Noah give null; the flood year from the Genesis 5 ages is 1656; at 2000 Noah, Shem and Abraham are alive; people without years never appear in `aliveAt`.
- [ ] Implement; run; commit.

### Task 3: Content
Write the YAML for the tree, three stories, eight places or more, about 20 names, about 8 neighbors, four questions and six tellers; add sources. Fetch each cited passage and compare it with the statement; compare tree ages with Genesis 5, 11, 21, 25, 35, 47, 50 and Exodus 6. Lint clean; commit.

### Task 4: Shell, voice filter, home and stories
**Files:** Create `src/lib/torah/voice-store.ts`, `src/components/torah/*`; modify layout, header, home, `stories/page.tsx`, `stories/[slug]/page.tsx`, search; tests `tests/torah-voice.test.tsx`, `tests/torah-story.test.tsx`.
- [ ] Tests: unknown voice falls back to All; one voice hides the others and keeps the Torah; an absent voice shows the empty line; the story page shows both clocks separately; answers are hidden until opened.
- [ ] Implement; run; commit.

### Task 5: Tree, When & where, Names, Neighbors, Questions, Tellers
**Files:** Create the six routes with components and `src/lib/geo/near-east.ts` (Natural Earth, public domain, clipped to 27-50E, 20-42N); test `tests/torah-pages.test.tsx`.
- [ ] Tests: `?person=nobody` falls back; the finder gives the Task 2 phrases; undated stories show no BCE year; uncertain places list their candidates.
- [ ] Implement; run; commit.

### Task 6: After the Torah, redirects, removal
Create `/after`; add redirects in `next.config.ts`; delete `/web`, `/connections`, `/browse`, `/eras` index with components and tests only they use; rewrite the README; update the `/ask` skill's page list and scope.
- [ ] No internal link points to a removed route (test scans `src`). Commit.

### Task 7: Verify in a browser
Build; open every page at 1280px and 375px, in light and dark; check the console, keyboard use and overflow; one independent review of the branch; fix; commit.
