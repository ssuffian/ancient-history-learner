# Overheard search and story timeline: plan

> **For agentic workers:** use superpowers:executing-plans. Steve approved the design and asked for the build and the publish on 2026-12-28. He then added the story timeline, Hanukkah and Purim, and other traditions that rest on stories outside the Torah.

**Goal:** Type what you overheard and read what it is; see every story by when it is set and when it was written, and what people still do because of it.

**Architecture:** `content/torah/cards.yaml` holds new sourced cards, and `traditions.yaml` ties customs to stories. `src/lib/find/build.ts` merges them with what the site already explains into one list of entries. `src/lib/find/match.ts` ranks them in the browser. Two static JSON files are fetched on first use. The story timeline reads the stories’ own `timeline` data, and `when` on cards.

**Spec:** `docs/superpowers/specs/2026-12-28-overheard-search-design.md`

## Constraints
Static export only. No new packages. `docs/style-guide.md` for all copy. Every card and tradition has a source that opens.

## Review focus
- Curly or straight apostrophes, hyphens and accents: same result.
- One or two letters typed: no crash, no wild guesses.
- A short word near a longer name (“Job”): never “Joab”.
- Opening `/search` with no question, or a very long one.
- A story with several set dates (the Flood): all drawn, none off the chart.

## Tasks
1. **Content.** `Card`, `Tradition` in `schema.ts`; load and lint them; `cards.yaml`, `traditions.yaml`, `also.yaml` (other spellings of things already here); new Bible books in `cite.ts`; fetch passages.
2. **Find.** `buildEntries(torah, kb, graph): Entry[]`, `buildScenes(torah): SceneText[]`, `find(entries, q)`, `findScenes(scenes, q)`. Test: the 43 phrases, each with its right answer. Replaces `search.ts` and `concepts.ts`.
3. **Search page, ⌘K box, home box.** `/search?q=`, `/find/answers.json`, `/find/scenes.json`.
4. **Story timeline.** `/timeline/stories`, `storyTimes(torah, kb)`; switch between People and Stories; order by when set or when written; traditions beside their stories. Card-only stories open in place.
5. **Questions.** Cards on question pages; story debates and the 64 calendar questions listed on `/questions`.
6. **Check, build, browser check at phone and desktop width, publish, check live.**
