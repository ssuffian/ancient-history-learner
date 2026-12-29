---
name: ask
description: Turn a historical question into permanent, gate-checked knowledge-base content. Use when the user asks a question about ancient Israel/Judaism history in this repo (e.g. "/ask what was Egypt doing when Israel entered Canaan?") — research the answer, author schema-valid entities/claims/sources, validate against the build gate, and present the diff for review.
---

# /ask — question-driven knowledge growth

The user asked a historical question. Your job is NOT just to answer it in chat — it is to make the **site** able to answer it forever, by landing the answer as schema-valid, cited content that flows into the periods on When & where, the profiles, and the stories automatically. A new story starts from `docs/story-template.yaml`. One set after Moses also needs a line in `content/torah/later.yaml`.

## The contract

1. **Check what the KB already answers.** Load the corpus (`content/**`) and projections (`npx tsx scripts/build-projections.ts`, or read `src/lib/projections/build.ts` helpers). If existing entities/claims already answer the question, say so, cite them (ids + view links like `/when-where/<era id>`, `/stories/<id>`), and STOP — do not author duplicates.

2. **Research the gap.** Use WebSearch/WebFetch. Prefer the open corpora this project has vetted (see `docs/` research notes): Pleiades (place ids), Wikidata (entity ids), Oracc/RINAP (Assyrian/Babylonian inscriptions), Sefaria (Jewish texts), OpenBible (geodata). Verify every external id against its source before recording it — a wrong id is worse than none. Where scholarship disputes the answer, collect BOTH positions with their holders.

3. **Author the answer as content.** Follow the house conventions exactly (study `content/people/david.mdx`, `content/events/battle-of-gilboa.mdx`, `docs/crosswalk.md`):
   - New entities/events/stories as MDX with full frontmatter; every claim carries unique kebab `id`, `statement`, `provenance`, `certainty`, `assertedBy` (`biblical` | `tradition:jewish|christian|islamic` | `scholar:<agentId>` | `project` | `ai-synthesis`), `citations` to registered sources.
   - Register new sources in `content/sources/` and scholar agents in `content/agents/` as needed; reuse existing registries first.
   - Model disagreement with parallel tradition-tagged claims and `relatedClaims` (contradicts/supports/refines). Honesty about uncertainty is the site's soul — never flatten a dispute.
   - Events need `date` (negative = BCE; `byFramework` for early/late-exodus or high/low-chronology when genuinely relevant), `lane` (a peoples id), `participants`, `place?`. Era membership is COMPUTED from dates — do not hand-tag `eras` unless the entity is genuinely date-less.
   - Write all prose by `docs/style-guide.md`: plain, short sentences for a reader who knows no ancient history, and no name drops.
   - Prefer enriching an existing entity (adding claims) over creating near-duplicates.

4. **Validate — the gate is strict and non-negotiable.**
   - `npm run lint:kb` → 0 errors (warnings acceptable).
   - `npx vitest run` → green.
   - `npm run export:rdf` → compiles.
   Fix until clean. Never leave the tree failing.

5. **Hand off for review.** Leave the changes UNCOMMITTED (the human reviews content as a git diff — this is the project's review workflow) unless the user explicitly asks you to commit. Then report:
   - The direct answer to the question (with the honest uncertainty).
   - What you added/changed (entities, claims, sources, agents) and why.
   - Where it now lives on the site: which periods (`/when-where/<era id>`), profiles, and stories now answer the question.
   - Any external ids added, each with the URL you verified it against.

## Questions about the Torah (Genesis to Deuteronomy)

These belong in the Torah layer, `content/torah/`, not in entity claims.

- An open question goes in `questions.yaml`, with one position per voice that has something to say. People, places, names and neighbors have their own files; stories are in `stories/`.
- The shapes are in `src/lib/torah/schema.ts`. Cite as `"source|passage"`, for example `"genesis|22:1-19"`. New sources go in `content/sources/`.
- Read each passage before you cite it. State each voice's view fairly, in its own terms.
- Keep the Torah's own count of years apart from BCE dates.

## Guardrails

- Never invent citations. If you cannot find a real source for a claim, mark it `provenance: ai-synthesis, assertedBy: ai-synthesis` with `certainty: unattested` or `debated` — or leave it out.
- Never edit the formal-core engine (`src/lib/**`) from this skill; it is content-only. If the question exposes an engine gap, note it in the report instead.
- Respect self-containment: every reference must resolve (the linter will catch you).
- If the question is out of the site's scope (post-70 CE, non-historical theology, modern politics), say so and stop — the era model ends at the destruction of the Second Temple by design.
