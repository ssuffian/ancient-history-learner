# The ask pipeline

**Ask a question in a Claude Code session; the site learns the answer permanently.**

```
/ask what was Egypt doing when the Israelites entered Canaan?
```

## How it works

1. **Check** — the agent first looks at what the knowledge base already answers and cites it if so (no duplicates).
2. **Research** — web + the project's vetted open corpora (Pleiades, Wikidata, Oracc/RINAP, Sefaria, OpenBible); external ids verified at source.
3. **Author** — the answer lands as schema-valid content: entities/events with fully-attributed claims (`assertedBy`, `certainty`, citations to registered sources), disputes modeled as parallel claims, prose in the house voice. Era membership is computed from event dates, so new content flows into the era spine, timeline, map, web, and profiles automatically.
4. **Validate** — the strict build gate must pass: `npm run lint:kb` (0 errors), `npx vitest run`, `npm run export:rdf` (the formal nanopub/SHACL core).
5. **Review** — changes are left uncommitted; you review the diff (the project's content-review workflow), then commit or discard.

## Why this design

The original project spec called for "question-driven growth": content grows by answering research questions, not bulk seeding, with git diffs as the review surface. The `/ask` skill (`.claude/skills/ask/SKILL.md`) is that pipeline made executable. No runtime AI answers on the site itself — every answer is vetted, cited, and becomes part of the permanent, formally-validated knowledge graph.

## Guardrails (enforced by the skill)

- No invented citations — unsourceable statements are marked `ai-synthesis`/`unattested` or omitted.
- Content-only: the skill never edits the engine (`src/lib/**`).
- Scope ends at 70 CE (the era model's boundary).
