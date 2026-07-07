# Ancient Israel Knowledge Site — Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A statically-generated Next.js site that loads a git-versioned MDX knowledge base, validates it with Zod schemas and a build-time KB linter, and renders cross-linked entity profile pages with provenance/certainty-tagged claims.

**Architecture:** One knowledge graph is the product; views are projections of it. This foundation plan builds the graph layer (schemas → loader → graph → linter) and the first projection (profile pages + a home index). The three visualization views (timeline, map, network web) are separate follow-on plans that consume `buildGraph()` without changing the data layer.

**Tech Stack:** Next.js 16 (App Router, Turbopack, `src/` dir), React 19, TypeScript, Tailwind v4, shadcn/ui, Zod v4, MDX via `next-mdx-remote/rsc` + `gray-matter`, YAML sources via `js-yaml`, Vitest for tests, `tsx` for the linter CLI.

## Global Constraints

- **Node.js ≥ 20.9**, TypeScript ≥ 5.1. (Next.js 16 requirement.)
- **Tailwind v4** CSS-first setup — `@import "tailwindcss";` in globals, `@tailwindcss/postcss` plugin. No `tailwind.config.js`, no `@tailwind base/components/utilities` directives.
- **shadcn** package is `shadcn` (NOT the deprecated `shadcn-ui`). Init: `npx shadcn@latest init`.
- **Zod v4** — `import { z } from "zod"`.
- **Years are signed integers**: negative = BCE (e.g. `-1000` means 1000 BCE), positive = CE. A `DateRange` is `{ from, to }` with `from <= to` (`from` is the earlier/older point).
- **Content directories mirror routes**: `content/people/*.mdx` holds `type: person` entities, `content/peoples/*.mdx` holds `type: people`, `content/places/*.mdx` holds `type: place`, `content/events/*.mdx` holds `type: event`. `content/sources/*.yaml` holds sources.
- **Every entity's `id` MUST equal its filename** (without extension). The linter enforces this.
- **Every claim carries `provenance` + `certainty`.** AI-generated statements MUST use `provenance: "ai-synthesis"`.
- **`next build` does not lint content** — the KB linter runs as a prebuild gate: `"build": "npm run lint:kb && next build"`.
- Commit after every task. Conventional-commit messages. End commit messages with the Co-Authored-By trailer.

---

## File Structure

```
content/                         # the knowledge base (git-versioned, human-reviewed)
  people/*.mdx     peoples/*.mdx     places/*.mdx     events/*.mdx
  sources/*.yaml
scripts/
  lint-kb.ts                     # CLI: load KB, run linter, exit 1 on error (build gate)
src/
  app/
    layout.tsx  page.tsx  globals.css
    people/[slug]/page.tsx
    peoples/[slug]/page.tsx
    places/[slug]/page.tsx
    events/[slug]/page.tsx
  lib/
    schema.ts                    # Zod schemas + inferred types (single source of truth)
    content.ts                   # loadKnowledgeBase(): read + validate MDX/YAML
    graph.ts                     # buildGraph(): resolve refs, neighbors, lanes
    linter.ts                    # lintKnowledgeBase(): referential integrity + citations
    format.ts                    # formatYear(), date helpers
    utils.ts                     # cn() from shadcn
  components/
    ui/*                         # shadcn primitives
    ClaimBadge.tsx  ClaimList.tsx  EntityLink.tsx  RelationshipList.tsx  SourceList.tsx
tests/
  schema.test.ts  content.test.ts  graph.test.ts  linter.test.ts  format.test.ts
  fixtures/                      # a tiny valid + invalid KB for tests
```

---

### Task 1: Scaffold the app, tooling, and test harness

**Files:**
- Create: whole Next.js project at repo root (`package.json`, `next.config.ts`, `tsconfig.json`, `postcss.config.mjs`, `src/app/*`, `components.json`, `vitest.config.ts`)
- Create: `src/lib/format.ts`, `tests/format.test.ts`

**Interfaces:**
- Produces: `formatYear(year: number): string` — e.g. `formatYear(-1000) === "1000 BCE"`, `formatYear(70) === "70 CE"`. Used by every view that shows dates.

- [ ] **Step 1: Scaffold Next.js** (run from the repo's parent so the tool populates the existing `judaism/` dir; if it refuses on a non-empty dir because git was already init'd, scaffold into a temp dir and move files in, preserving `.git` and `docs/`).

```bash
cd /Users/steve/projects && npx create-next-app@latest judaism \
  --yes --ts --tailwind --app --src-dir --eslint \
  --import-alias "@/*" --use-npm --no-agents-md --disable-git
```

Expected: creates `src/app/{layout.tsx,page.tsx,globals.css}`, `next.config.ts`, `postcss.config.mjs` (with `@tailwindcss/postcss`), `tsconfig.json`. `globals.css` begins with `@import "tailwindcss";`.

- [ ] **Step 2: Verify dev boots**

```bash
cd /Users/steve/projects/judaism && npm run build
```
Expected: build succeeds (default starter page).

- [ ] **Step 3: Init shadcn/ui**

```bash
npx shadcn@latest init --yes --base-color slate
npx shadcn@latest add button card badge separator
```
Expected: creates `src/lib/utils.ts` (with `cn`), `components.json`, and `src/components/ui/{button,card,badge,separator}.tsx`.

- [ ] **Step 4: Install runtime + dev deps**

```bash
npm i zod gray-matter next-mdx-remote js-yaml
npm i -D vitest @types/js-yaml tsx
```

- [ ] **Step 5: Add Vitest config and test script**

Create `vitest.config.ts`:
```ts
import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
});
```
In `package.json` `"scripts"`, add:
```json
"test": "vitest run",
"lint:kb": "tsx scripts/lint-kb.ts",
"build": "npm run lint:kb && next build"
```

- [ ] **Step 6: Write the failing test** — `tests/format.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { formatYear } from "@/lib/format";

describe("formatYear", () => {
  it("labels negative years BCE", () => expect(formatYear(-1000)).toBe("1000 BCE"));
  it("labels positive years CE", () => expect(formatYear(70)).toBe("70 CE"));
  it("treats year 0 as 1 BCE convention -> just formats", () =>
    expect(formatYear(-586)).toBe("586 BCE"));
});
```

- [ ] **Step 7: Run it, expect fail**

Run: `npm test -- format`
Expected: FAIL — `formatYear` not found.

- [ ] **Step 8: Implement** — `src/lib/format.ts`:
```ts
export function formatYear(year: number): string {
  return year < 0 ? `${-year} BCE` : `${year} CE`;
}
```

- [ ] **Step 9: Run it, expect pass**

Run: `npm test -- format`
Expected: PASS.

- [ ] **Step 10: Commit**
```bash
git add -A && git commit -m "chore: scaffold Next.js app, shadcn, vitest, format helper"
```

---

### Task 2: Zod schemas (the data contract)

**Files:**
- Create: `src/lib/schema.ts`
- Test: `tests/schema.test.ts`

**Interfaces:**
- Produces the single source of truth for all data shapes. Exported values (Zod schemas): `EntityType, Provenance, Certainty, Tradition, SourceRef, RelatedClaim, Claim, RelType, Relationship, Year, DateRange, EventDate, Person, People, Place, EventEntity, Entity, Source`. Exported types: `Claim, Relationship, Entity, Source, EntityType`.
- `Entity` is a discriminated union on `type` (`"person" | "people" | "place" | "event"`).
- Consumed by: `content.ts` (validation), `graph.ts`, `linter.ts`, and all components.

- [ ] **Step 1: Write the failing test** — `tests/schema.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { Entity, Claim, DateRange, Source } from "@/lib/schema";

describe("schema", () => {
  it("parses a minimal valid person", () => {
    const p = Entity.parse({ type: "person", id: "david", name: "David", summary: "King." });
    expect(p.type).toBe("person");
    expect(p.claims).toEqual([]);        // defaulted
    expect(p.relationships).toEqual([]); // defaulted
  });

  it("rejects an unknown entity type", () => {
    expect(() => Entity.parse({ type: "angel", id: "x", name: "X", summary: "s" })).toThrow();
  });

  it("requires provenance and certainty on a claim", () => {
    expect(() => Claim.parse({ statement: "s" })).toThrow();
    const c = Claim.parse({ statement: "s", provenance: "biblical", certainty: "textual" });
    expect(c.citations).toEqual([]);
  });

  it("rejects a DateRange where from > to", () => {
    expect(() => DateRange.parse({ from: -900, to: -1000 })).toThrow();
    expect(DateRange.parse({ from: -1000, to: -900 }).from).toBe(-1000);
  });

  it("requires date + lane on an event", () => {
    expect(() => Entity.parse({ type: "event", id: "e", name: "E", summary: "s" })).toThrow();
    const e = Entity.parse({
      type: "event", id: "e", name: "E", summary: "s",
      lane: "israelites", date: { default: { from: -1050, to: -1010 } },
    });
    expect(e.type === "event" && e.lane).toBe("israelites");
  });

  it("parses a source", () => {
    const s = Source.parse({ id: "1sam", type: "biblical-text", reference: "1 Samuel" });
    expect(s.id).toBe("1sam");
  });
});
```

- [ ] **Step 2: Run it, expect fail**

Run: `npm test -- schema`
Expected: FAIL — cannot import from `@/lib/schema`.

- [ ] **Step 3: Implement** — `src/lib/schema.ts`:
```ts
import { z } from "zod";

export const EntityType = z.enum(["person", "people", "place", "event"]);
export type EntityType = z.infer<typeof EntityType>;

export const Provenance = z.enum([
  "biblical", "extra-biblical", "archaeology", "scholarly", "ai-synthesis",
]);
export const Certainty = z.enum([
  "attested", "textual", "traditional", "debated", "unattested",
]);
export const Tradition = z.enum(["jewish", "christian", "islamic", "academic"]);

export const SourceRef = z.object({
  sourceId: z.string(),
  locus: z.string().optional(), // e.g. "1 Sam 8:5"
});

export const RelatedClaim = z.object({
  relation: z.enum(["contradicts", "supports", "refines"]),
  claim: z.string(), // a claim id elsewhere in the KB
});

export const Claim = z.object({
  id: z.string().optional(),
  statement: z.string().min(1),
  provenance: Provenance,
  certainty: Certainty,
  tradition: Tradition.optional(),
  citations: z.array(SourceRef).default([]),
  relatedClaims: z.array(RelatedClaim).default([]),
});
export type Claim = z.infer<typeof Claim>;

export const RelType = z.enum([
  "descent", "marriage", "tribal-membership",
  "conflict", "alliance", "covenant", "succession",
]);
export const Relationship = z.object({
  to: z.string(),
  type: RelType,
  label: z.string().optional(),
  claims: z.array(Claim).default([]),
});
export type Relationship = z.infer<typeof Relationship>;

export const Year = z.number().int(); // negative = BCE
export const DateRange = z.object({ from: Year, to: Year })
  .refine((r) => r.from <= r.to, { message: "from must be <= to (from is earlier)" });
export const EventDate = z.object({
  default: DateRange,
  byFramework: z.record(z.string(), DateRange).optional(),
});

const base = {
  id: z.string(),
  name: z.string(),
  aka: z.array(z.string()).default([]),
  summary: z.string(),
  claims: z.array(Claim).default([]),
  relationships: z.array(Relationship).default([]),
};

export const Person = z.object({
  type: z.literal("person"),
  ...base,
  tribe: z.string().optional(),
  traditions: z.array(Tradition).default([]),
});
export const People = z.object({
  type: z.literal("people"),
  ...base,
  origin: z.string().optional(),
  relationToIsrael: z.string().optional(),
});
export const Place = z.object({
  type: z.literal("place"),
  ...base,
  coordinates: z.object({ lat: z.number(), lng: z.number() }).optional(),
  region: z.string().optional(),
  modernIdentification: z.string().optional(),
});
export const EventEntity = z.object({
  type: z.literal("event"),
  ...base,
  date: EventDate,
  lane: z.string(),
  participants: z.array(z.string()).default([]),
  place: z.string().optional(),
});

export const Entity = z.discriminatedUnion("type", [Person, People, Place, EventEntity]);
export type Entity = z.infer<typeof Entity>;

export const Source = z.object({
  id: z.string(),
  type: z.enum([
    "biblical-text", "inscription", "archaeological-report",
    "scholarly-work", "tradition",
  ]),
  reference: z.string(),
  url: z.string().url().optional(),
});
export type Source = z.infer<typeof Source>;
```

- [ ] **Step 4: Run it, expect pass**

Run: `npm test -- schema`
Expected: PASS (6 tests).

- [ ] **Step 5: Commit**
```bash
git add -A && git commit -m "feat: add Zod schemas for entities, claims, sources"
```

---

### Task 3: Content loader

**Files:**
- Create: `src/lib/content.ts`
- Create fixtures: `tests/fixtures/valid/content/**` (one person, one people, one event, one source) and `tests/fixtures/invalid/content/**` (a file whose `id` ≠ filename)
- Test: `tests/content.test.ts`

**Interfaces:**
- Consumes: `Entity`, `Source` from `schema.ts`.
- Produces:
  ```ts
  export interface LoadedEntity { entity: Entity; body: string; filePath: string; }
  export interface KnowledgeBase {
    entities: Map<string, LoadedEntity>;   // keyed by entity id
    sources: Map<string, Source>;          // keyed by source id
  }
  export async function loadKnowledgeBase(root?: string): Promise<KnowledgeBase>;
  ```
- Throws a descriptive `Error` on schema-invalid frontmatter (fails the build). Directory→type mapping: `people→person, peoples→people, places→place, events→event`.

- [ ] **Step 1: Create valid fixtures.**

`tests/fixtures/valid/content/people/david.mdx`:
```mdx
---
type: person
id: david
name: David
summary: Second king of Israel.
tribe: Judah
claims:
  - statement: David was anointed king at Hebron.
    provenance: biblical
    certainty: textual
    citations: [{ sourceId: 2sam, locus: "2 Sam 5:3" }]
relationships:
  - { to: saul, type: marriage, label: "son-in-law of Saul" }
---
David rose from shepherd to king.
```

`tests/fixtures/valid/content/peoples/israelites.mdx`:
```mdx
---
type: people
id: israelites
name: Israelites
summary: The confederation of tribes.
---
The people of Israel.
```

`tests/fixtures/valid/content/people/saul.mdx`:
```mdx
---
type: person
id: saul
name: Saul
summary: First king of Israel.
tribe: Benjamin
---
Saul was Israel's first king.
```

`tests/fixtures/valid/content/events/anointing-at-hebron.mdx`:
```mdx
---
type: event
id: anointing-at-hebron
name: David anointed at Hebron
summary: The elders of Israel anoint David king.
lane: israelites
date: { default: { from: -1010, to: -1003 } }
participants: [david]
place: hebron
---
```

`tests/fixtures/valid/content/places/hebron.mdx`:
```mdx
---
type: place
id: hebron
name: Hebron
summary: City in the Judean hills.
coordinates: { lat: 31.53, lng: 35.10 }
---
```

`tests/fixtures/valid/content/sources/2sam.yaml`:
```yaml
id: 2sam
type: biblical-text
reference: 2 Samuel
```

`tests/fixtures/invalid/content/people/mismatch.mdx` (id ≠ filename — used in Task 5):
```mdx
---
type: person
id: not-mismatch
name: Mismatch
summary: id does not equal filename.
---
```

- [ ] **Step 2: Write the failing test** — `tests/content.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import path from "node:path";
import { loadKnowledgeBase } from "@/lib/content";

const VALID = path.join(__dirname, "fixtures/valid");

describe("loadKnowledgeBase", () => {
  it("loads and validates all entities and sources", async () => {
    const kb = await loadKnowledgeBase(VALID);
    expect(kb.entities.get("david")?.entity.type).toBe("person");
    expect(kb.entities.get("israelites")?.entity.type).toBe("people");
    expect(kb.entities.get("anointing-at-hebron")?.entity.type).toBe("event");
    expect(kb.sources.get("2sam")?.reference).toBe("2 Samuel");
  });

  it("attaches the MDX body", async () => {
    const kb = await loadKnowledgeBase(VALID);
    expect(kb.entities.get("david")?.body).toContain("shepherd to king");
  });

  it("defaults optional arrays via schema", async () => {
    const kb = await loadKnowledgeBase(VALID);
    const saul = kb.entities.get("saul")!.entity;
    expect(saul.claims).toEqual([]);
  });
});
```

- [ ] **Step 3: Run it, expect fail**

Run: `npm test -- content`
Expected: FAIL — cannot import `@/lib/content`.

- [ ] **Step 4: Implement** — `src/lib/content.ts`:
```ts
import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import yaml from "js-yaml";
import { Entity, Source } from "./schema";

export interface LoadedEntity { entity: Entity; body: string; filePath: string; }
export interface KnowledgeBase {
  entities: Map<string, LoadedEntity>;
  sources: Map<string, Source>;
}

const DIR_TYPE: Record<string, string> = {
  people: "person", peoples: "people", places: "place", events: "event",
};

async function listFiles(dir: string, ext: string): Promise<string[]> {
  try {
    const names = await fs.readdir(dir);
    return names.filter((n) => n.endsWith(ext)).map((n) => path.join(dir, n));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw e;
  }
}

export async function loadKnowledgeBase(root = process.cwd()): Promise<KnowledgeBase> {
  const contentRoot = path.join(root, "content");
  const entities = new Map<string, LoadedEntity>();
  const sources = new Map<string, Source>();

  for (const [dir, expectedType] of Object.entries(DIR_TYPE)) {
    for (const file of await listFiles(path.join(contentRoot, dir), ".mdx")) {
      const raw = await fs.readFile(file, "utf8");
      const { data, content } = matter(raw);
      const parsed = Entity.safeParse(data);
      if (!parsed.success) {
        throw new Error(`Invalid entity in ${file}:\n${parsed.error.message}`);
      }
      const entity = parsed.data;
      if (entity.type !== expectedType) {
        throw new Error(`${file}: type "${entity.type}" does not match directory "${dir}" (expected "${expectedType}")`);
      }
      entities.set(entity.id, { entity, body: content.trim(), filePath: file });
    }
  }

  for (const file of await listFiles(path.join(contentRoot, "sources"), ".yaml")) {
    const raw = await fs.readFile(file, "utf8");
    const parsed = Source.safeParse(yaml.load(raw));
    if (!parsed.success) throw new Error(`Invalid source in ${file}:\n${parsed.error.message}`);
    sources.set(parsed.data.id, parsed.data);
  }

  return { entities, sources };
}
```

- [ ] **Step 5: Run it, expect pass**

Run: `npm test -- content`
Expected: PASS (3 tests).

- [ ] **Step 6: Commit**
```bash
git add -A && git commit -m "feat: add MDX/YAML knowledge-base loader with build-time validation"
```

---

### Task 4: Graph builder

**Files:**
- Create: `src/lib/graph.ts`
- Test: `tests/graph.test.ts`

**Interfaces:**
- Consumes: `KnowledgeBase`, `LoadedEntity` from `content.ts`; `Relationship`, `EntityType` from `schema.ts`.
- Produces:
  ```ts
  export interface Neighbor { rel: Relationship; entity: LoadedEntity; direction: "out" | "in"; }
  export interface Graph {
    get(id: string): LoadedEntity | undefined;
    byType(type: EntityType): LoadedEntity[];
    neighbors(id: string): Neighbor[];
    lanes(): LoadedEntity[];                 // all people-type entities, name-sorted
    eventsInLane(peopleId: string): LoadedEntity[];  // events whose lane === peopleId, date-sorted
  }
  export function buildGraph(kb: KnowledgeBase): Graph;
  ```
- `neighbors` returns BOTH outgoing edges (declared on the entity) and incoming edges (declared on other entities pointing at it), so relationships surface symmetrically on both profiles.

- [ ] **Step 1: Write the failing test** — `tests/graph.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import path from "node:path";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";

const VALID = path.join(__dirname, "fixtures/valid");

describe("buildGraph", () => {
  it("returns outgoing and incoming neighbors symmetrically", async () => {
    const g = buildGraph(await loadKnowledgeBase(VALID));
    const davidOut = g.neighbors("david");
    expect(davidOut.some((n) => n.entity.entity.id === "saul" && n.direction === "out")).toBe(true);
    const saulIn = g.neighbors("saul");
    expect(saulIn.some((n) => n.entity.entity.id === "david" && n.direction === "in")).toBe(true);
  });

  it("lists lanes (people) and events in a lane sorted by date", async () => {
    const g = buildGraph(await loadKnowledgeBase(VALID));
    expect(g.lanes().map((l) => l.entity.id)).toContain("israelites");
    expect(g.eventsInLane("israelites").map((e) => e.entity.id)).toEqual(["anointing-at-hebron"]);
  });

  it("byType filters", async () => {
    const g = buildGraph(await loadKnowledgeBase(VALID));
    expect(g.byType("person").map((p) => p.entity.id).sort()).toEqual(["david", "saul"]);
  });
});
```

- [ ] **Step 2: Run it, expect fail**

Run: `npm test -- graph`
Expected: FAIL — cannot import `@/lib/graph`.

- [ ] **Step 3: Implement** — `src/lib/graph.ts`:
```ts
import type { KnowledgeBase, LoadedEntity } from "./content";
import type { Relationship, EntityType } from "./schema";

export interface Neighbor { rel: Relationship; entity: LoadedEntity; direction: "out" | "in"; }
export interface Graph {
  get(id: string): LoadedEntity | undefined;
  byType(type: EntityType): LoadedEntity[];
  neighbors(id: string): Neighbor[];
  lanes(): LoadedEntity[];
  eventsInLane(peopleId: string): LoadedEntity[];
}

function eventFrom(e: LoadedEntity): number {
  return e.entity.type === "event" ? e.entity.date.default.from : 0;
}

export function buildGraph(kb: KnowledgeBase): Graph {
  const all = [...kb.entities.values()];

  // Precompute incoming edges: target id -> {rel, from-entity}[]
  const incoming = new Map<string, { rel: Relationship; source: LoadedEntity }[]>();
  for (const le of all) {
    for (const rel of le.entity.relationships) {
      const list = incoming.get(rel.to) ?? [];
      list.push({ rel, source: le });
      incoming.set(rel.to, list);
    }
  }

  return {
    get: (id) => kb.entities.get(id),
    byType: (type) => all.filter((le) => le.entity.type === type),
    neighbors(id) {
      const self = kb.entities.get(id);
      const out: Neighbor[] = [];
      if (self) {
        for (const rel of self.entity.relationships) {
          const target = kb.entities.get(rel.to);
          if (target) out.push({ rel, entity: target, direction: "out" });
        }
      }
      for (const { rel, source } of incoming.get(id) ?? []) {
        out.push({ rel, entity: source, direction: "in" });
      }
      return out;
    },
    lanes: () =>
      all.filter((le) => le.entity.type === "people")
         .sort((a, b) => a.entity.name.localeCompare(b.entity.name)),
    eventsInLane: (peopleId) =>
      all.filter((le) => le.entity.type === "event" && le.entity.lane === peopleId)
         .sort((a, b) => eventFrom(a) - eventFrom(b)),
  };
}
```

- [ ] **Step 4: Run it, expect pass**

Run: `npm test -- graph`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**
```bash
git add -A && git commit -m "feat: add graph builder with symmetric neighbors and lanes"
```

---

### Task 5: KB linter + build gate

**Files:**
- Create: `src/lib/linter.ts`
- Create: `scripts/lint-kb.ts`
- Test: `tests/linter.test.ts`

**Interfaces:**
- Consumes: `KnowledgeBase` from `content.ts`.
- Produces:
  ```ts
  export interface LintIssue { level: "error" | "warning"; entity?: string; message: string; }
  export function lintKnowledgeBase(kb: KnowledgeBase): LintIssue[];
  ```
- Error checks (fail the build): (1) entity `id` ≠ filename; (2) a `relationship.to` that resolves to no entity; (3) an event `lane`/`place`/`participant` that resolves to no entity; (4) a claim `citations[].sourceId` that resolves to no source; (5) a `relatedClaims[].claim` that resolves to no claim `id` anywhere in the KB.
- Warning checks (do not fail): a source with `id` referenced by no citation (orphan source).

- [ ] **Step 1: Write the failing test** — `tests/linter.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import path from "node:path";
import { loadKnowledgeBase } from "@/lib/content";
import { lintKnowledgeBase } from "@/lib/linter";

const VALID = path.join(__dirname, "fixtures/valid");
const INVALID = path.join(__dirname, "fixtures/invalid");

describe("lintKnowledgeBase", () => {
  it("passes the valid fixture with no errors", async () => {
    const issues = lintKnowledgeBase(await loadKnowledgeBase(VALID));
    expect(issues.filter((i) => i.level === "error")).toEqual([]);
  });

  it("flags an id that does not match its filename", async () => {
    const issues = lintKnowledgeBase(await loadKnowledgeBase(INVALID));
    expect(issues.some((i) => i.level === "error" && /filename/.test(i.message))).toBe(true);
  });
});
```

- [ ] **Step 2: Run it, expect fail**

Run: `npm test -- linter`
Expected: FAIL — cannot import `@/lib/linter`.

- [ ] **Step 3: Implement** — `src/lib/linter.ts`:
```ts
import path from "node:path";
import type { KnowledgeBase } from "./content";
import type { Claim } from "./schema";

export interface LintIssue { level: "error" | "warning"; entity?: string; message: string; }

function* allClaims(kb: KnowledgeBase): Generator<{ owner: string; claim: Claim }> {
  for (const le of kb.entities.values()) {
    for (const claim of le.entity.claims) yield { owner: le.entity.id, claim };
    for (const rel of le.entity.relationships)
      for (const claim of rel.claims) yield { owner: le.entity.id, claim };
  }
}

export function lintKnowledgeBase(kb: KnowledgeBase): LintIssue[] {
  const issues: LintIssue[] = [];
  const has = (id: string) => kb.entities.has(id);

  // Collect every claim id in the KB.
  const claimIds = new Set<string>();
  for (const { claim } of allClaims(kb)) if (claim.id) claimIds.add(claim.id);

  const citedSources = new Set<string>();

  for (const le of kb.entities.values()) {
    const e = le.entity;
    const base = path.basename(le.filePath).replace(/\.mdx$/, "");
    if (e.id !== base)
      issues.push({ level: "error", entity: e.id, message: `id "${e.id}" does not match filename "${base}"` });

    for (const rel of e.relationships)
      if (!has(rel.to))
        issues.push({ level: "error", entity: e.id, message: `relationship target "${rel.to}" not found` });

    if (e.type === "event") {
      if (!has(e.lane)) issues.push({ level: "error", entity: e.id, message: `lane "${e.lane}" not found` });
      if (e.place && !has(e.place)) issues.push({ level: "error", entity: e.id, message: `place "${e.place}" not found` });
      for (const p of e.participants)
        if (!has(p)) issues.push({ level: "error", entity: e.id, message: `participant "${p}" not found` });
    }
  }

  for (const { owner, claim } of allClaims(kb)) {
    for (const c of claim.citations) {
      citedSources.add(c.sourceId);
      if (!kb.sources.has(c.sourceId))
        issues.push({ level: "error", entity: owner, message: `citation source "${c.sourceId}" not registered` });
    }
    for (const rc of claim.relatedClaims)
      if (!claimIds.has(rc.claim))
        issues.push({ level: "error", entity: owner, message: `relatedClaims target "${rc.claim}" not found` });
  }

  for (const [id] of kb.sources)
    if (!citedSources.has(id))
      issues.push({ level: "warning", message: `source "${id}" is not cited by any claim` });

  return issues;
}
```

- [ ] **Step 4: Run it, expect pass**

Run: `npm test -- linter`
Expected: PASS (2 tests).

- [ ] **Step 5: Write the CLI gate** — `scripts/lint-kb.ts`:
```ts
import { loadKnowledgeBase } from "../src/lib/content";
import { lintKnowledgeBase } from "../src/lib/linter";

async function main() {
  const kb = await loadKnowledgeBase(process.cwd());
  const issues = lintKnowledgeBase(kb);
  for (const i of issues) {
    const where = i.entity ? ` [${i.entity}]` : "";
    console.log(`${i.level.toUpperCase()}${where}: ${i.message}`);
  }
  const errors = issues.filter((i) => i.level === "error");
  console.log(`\nKB: ${kb.entities.size} entities, ${kb.sources.size} sources, ${issues.length} issues (${errors.length} errors).`);
  if (errors.length > 0) process.exit(1);
}
main().catch((e) => { console.error(e); process.exit(1); });
```

- [ ] **Step 6: Verify the gate runs against an empty content dir**

Run: `mkdir -p content && npm run lint:kb`
Expected: prints `KB: 0 entities, 0 sources, 0 issues (0 errors).`, exit 0.

- [ ] **Step 7: Commit**
```bash
git add -A && git commit -m "feat: add KB linter and build-gate CLI"
```

---

### Task 6: Presentation components

**Files:**
- Create: `src/components/ClaimBadge.tsx`, `ClaimList.tsx`, `EntityLink.tsx`, `RelationshipList.tsx`, `SourceList.tsx`
- Test: `tests/components.test.tsx` (render-to-string smoke tests)

**Interfaces:**
- `ClaimBadge({ provenance, certainty }: { provenance: Provenance; certainty: Certainty })` — two colored `Badge`s.
- `ClaimList({ claims, sources }: { claims: Claim[]; sources: Map<string, Source> })`.
- `EntityLink({ id, graph }: { id: string; graph: Graph })` — renders `<a href="/{route}/{id}">{name}</a>`; falls back to raw id if unknown. Route from type: person→people, people→peoples, place→places, event→events.
- `RelationshipList({ neighbors }: { neighbors: Neighbor[] })` — grouped by `rel.type`.
- `SourceList({ ids, sources }: { ids: string[]; sources: Map<string, Source> })`.
- These are the reusable building blocks every profile page and (later) side panels consume.

- [ ] **Step 1: Add the render-test dep**
```bash
npm i -D react-dom
```
(react-dom is already present from Next; this is a no-op guard.) Add to `vitest.config.ts` `test.environment` a per-file override is unnecessary — use `renderToStaticMarkup` from `react-dom/server`, which works in the node environment.

- [ ] **Step 2: Write the failing test** — `tests/components.test.tsx`:
```tsx
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ClaimBadge } from "@/components/ClaimBadge";
import { EntityLink } from "@/components/EntityLink";
import { buildGraph } from "@/lib/graph";
import { loadKnowledgeBase } from "@/lib/content";
import path from "node:path";

describe("components", () => {
  it("ClaimBadge shows provenance and certainty labels", () => {
    const html = renderToStaticMarkup(<ClaimBadge provenance="biblical" certainty="textual" />);
    expect(html).toContain("biblical");
    expect(html).toContain("textual");
  });

  it("EntityLink resolves an id to a named link with the right route", async () => {
    const g = buildGraph(await loadKnowledgeBase(path.join(__dirname, "fixtures/valid")));
    const html = renderToStaticMarkup(<EntityLink id="david" graph={g} />);
    expect(html).toContain("/people/david");
    expect(html).toContain("David");
  });

  it("EntityLink falls back to raw id when unknown", async () => {
    const g = buildGraph(await loadKnowledgeBase(path.join(__dirname, "fixtures/valid")));
    const html = renderToStaticMarkup(<EntityLink id="nobody" graph={g} />);
    expect(html).toContain("nobody");
  });
});
```
Ensure `vitest.config.ts` handles `.tsx`: add `import react from "@vitejs/plugin-react"` — install it: `npm i -D @vitejs/plugin-react` and add `plugins: [react()]` to the config. (JSX in tests needs it.)

- [ ] **Step 3: Run it, expect fail**

Run: `npm test -- components`
Expected: FAIL — components not found.

- [ ] **Step 4: Implement** — `src/components/ClaimBadge.tsx`:
```tsx
import { Badge } from "@/components/ui/badge";
import type { Provenance, Certainty } from "@/lib/schema";
import { z } from "zod";

type Prov = z.infer<typeof Provenance>;
type Cert = z.infer<typeof Certainty>;

const PROV_CLASS: Record<Prov, string> = {
  biblical: "bg-amber-100 text-amber-900",
  "extra-biblical": "bg-sky-100 text-sky-900",
  archaeology: "bg-emerald-100 text-emerald-900",
  scholarly: "bg-violet-100 text-violet-900",
  "ai-synthesis": "bg-zinc-200 text-zinc-700 italic",
};
const CERT_CLASS: Record<Cert, string> = {
  attested: "bg-emerald-600 text-white",
  textual: "bg-amber-600 text-white",
  traditional: "bg-sky-700 text-white",
  debated: "bg-orange-500 text-white",
  unattested: "bg-zinc-500 text-white",
};

export function ClaimBadge({ provenance, certainty }: { provenance: Prov; certainty: Cert }) {
  return (
    <span className="inline-flex gap-1">
      <Badge className={PROV_CLASS[provenance]}>{provenance}</Badge>
      <Badge className={CERT_CLASS[certainty]}>{certainty}</Badge>
    </span>
  );
}
```
`src/components/EntityLink.tsx`:
```tsx
import type { Graph } from "@/lib/graph";
import type { EntityType } from "@/lib/schema";

const ROUTE: Record<EntityType, string> = {
  person: "people", people: "peoples", place: "places", event: "events",
};

export function EntityLink({ id, graph }: { id: string; graph: Graph }) {
  const le = graph.get(id);
  if (!le) return <span className="text-red-600">{id}</span>;
  return <a className="underline underline-offset-2" href={`/${ROUTE[le.entity.type]}/${id}`}>{le.entity.name}</a>;
}
```
`src/components/ClaimList.tsx`:
```tsx
import type { Claim, Source } from "@/lib/schema";
import { ClaimBadge } from "./ClaimBadge";
import { SourceList } from "./SourceList";

export function ClaimList({ claims, sources }: { claims: Claim[]; sources: Map<string, Source> }) {
  if (claims.length === 0) return null;
  return (
    <ul className="space-y-3">
      {claims.map((c, i) => (
        <li key={c.id ?? i} className="border-l-2 border-zinc-200 pl-3">
          <div className="flex flex-wrap items-center gap-2">
            <span>{c.statement}</span>
            <ClaimBadge provenance={c.provenance} certainty={c.certainty} />
            {c.tradition && <span className="text-xs text-zinc-500">({c.tradition})</span>}
          </div>
          <SourceList ids={c.citations.map((x) => x.sourceId)} sources={sources} />
        </li>
      ))}
    </ul>
  );
}
```
`src/components/SourceList.tsx`:
```tsx
import type { Source } from "@/lib/schema";

export function SourceList({ ids, sources }: { ids: string[]; sources: Map<string, Source> }) {
  if (ids.length === 0) return null;
  return (
    <ul className="mt-1 text-xs text-zinc-500">
      {ids.map((id) => {
        const s = sources.get(id);
        return <li key={id}>{s ? (s.url ? <a className="underline" href={s.url}>{s.reference}</a> : s.reference) : id}</li>;
      })}
    </ul>
  );
}
```
`src/components/RelationshipList.tsx`:
```tsx
import type { Neighbor } from "@/lib/graph";
import type { Graph } from "@/lib/graph";
import { EntityLink } from "./EntityLink";

export function RelationshipList({ neighbors, graph }: { neighbors: Neighbor[]; graph: Graph }) {
  if (neighbors.length === 0) return null;
  const byType = new Map<string, Neighbor[]>();
  for (const n of neighbors) {
    const list = byType.get(n.rel.type) ?? [];
    list.push(n);
    byType.set(n.rel.type, list);
  }
  return (
    <div className="space-y-2">
      {[...byType.entries()].map(([type, ns]) => (
        <div key={type}>
          <span className="text-xs font-semibold uppercase text-zinc-500">{type}</span>
          <ul className="ml-2 list-disc pl-4">
            {ns.map((n, i) => (
              <li key={i}>
                <EntityLink id={n.entity.entity.id} graph={graph} />
                {n.rel.label && <span className="text-zinc-500"> — {n.rel.label}</span>}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 5: Run it, expect pass**

Run: `npm test -- components`
Expected: PASS (3 tests).

- [ ] **Step 6: Commit**
```bash
git add -A && git commit -m "feat: add claim/relationship/source presentation components"
```

---

### Task 7: Profile pages + home index

**Files:**
- Create: `src/lib/kb.ts` (a cached `getGraph()` singleton for pages)
- Create: `src/app/people/[slug]/page.tsx`, `peoples/[slug]/page.tsx`, `places/[slug]/page.tsx`, `events/[slug]/page.tsx`
- Modify: `src/app/page.tsx` (home index), `src/app/layout.tsx` (title/nav)

**Interfaces:**
- Consumes: `loadKnowledgeBase`, `buildGraph`, all components.
- Produces: `getGraph(): Promise<Graph>` (memoized via React `cache`). Each profile page implements `generateStaticParams` from `graph.byType(...)` so the whole site is statically generated.

- [ ] **Step 1: Create the cached accessor** — `src/lib/kb.ts`:
```ts
import { cache } from "react";
import { loadKnowledgeBase } from "./content";
import { buildGraph, type Graph } from "./graph";

export const getGraph = cache(async (): Promise<Graph> => {
  return buildGraph(await loadKnowledgeBase(process.cwd()));
});
export const getSources = cache(async () => (await loadKnowledgeBase(process.cwd())).sources);
```

- [ ] **Step 2: Create the person profile page** — `src/app/people/[slug]/page.tsx`:
```tsx
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { getGraph } from "@/lib/kb";
import { loadKnowledgeBase } from "@/lib/content";
import { ClaimList } from "@/components/ClaimList";
import { RelationshipList } from "@/components/RelationshipList";

export async function generateStaticParams() {
  const g = await getGraph();
  return g.byType("person").map((p) => ({ slug: p.entity.id }));
}

export default async function PersonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const g = await getGraph();
  const le = g.get(slug);
  if (!le || le.entity.type !== "person") notFound();
  const { sources } = await loadKnowledgeBase(process.cwd());
  const e = le.entity;
  return (
    <main className="mx-auto max-w-2xl px-4 py-8 space-y-6">
      <header>
        <h1 className="text-3xl font-serif">{e.name}</h1>
        {e.tribe && <p className="text-zinc-500">Tribe of {e.tribe}</p>}
        <p className="mt-2">{e.summary}</p>
      </header>
      {le.body && <article className="prose"><MDXRemote source={le.body} /></article>}
      {e.claims.length > 0 && (<section><h2 className="font-serif text-xl">Claims</h2><ClaimList claims={e.claims} sources={sources} /></section>)}
      <section><h2 className="font-serif text-xl">Connections</h2><RelationshipList neighbors={g.neighbors(slug)} graph={g} /></section>
    </main>
  );
}
```

- [ ] **Step 3: Create the peoples, places, events pages** by the same pattern, differing only in the type guard and the type-specific header fields:
  - `peoples/[slug]/page.tsx`: guard `type !== "people"`; header shows `origin` and `relationToIsrael`; also render a "Timeline in this lane" list via `g.eventsInLane(slug)` linking each event.
  - `places/[slug]/page.tsx`: guard `type !== "place"`; header shows `region` and `modernIdentification`; coordinates rendered as text `lat, lng` if present.
  - `events/[slug]/page.tsx`: guard `type !== "event"`; header shows the date range via `formatYear(e.date.default.from)`–`formatYear(e.date.default.to)`, links to `lane` and `place` via `EntityLink`, and lists participants via `EntityLink`.

Full code for `events/[slug]/page.tsx`:
```tsx
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { getGraph } from "@/lib/kb";
import { loadKnowledgeBase } from "@/lib/content";
import { ClaimList } from "@/components/ClaimList";
import { EntityLink } from "@/components/EntityLink";
import { formatYear } from "@/lib/format";

export async function generateStaticParams() {
  const g = await getGraph();
  return g.byType("event").map((p) => ({ slug: p.entity.id }));
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const g = await getGraph();
  const le = g.get(slug);
  if (!le || le.entity.type !== "event") notFound();
  const { sources } = await loadKnowledgeBase(process.cwd());
  const e = le.entity;
  return (
    <main className="mx-auto max-w-2xl px-4 py-8 space-y-6">
      <header>
        <h1 className="text-3xl font-serif">{e.name}</h1>
        <p className="text-zinc-500">{formatYear(e.date.default.from)} – {formatYear(e.date.default.to)}</p>
        <p className="mt-2">{e.summary}</p>
        <p className="mt-2 text-sm">Lane: <EntityLink id={e.lane} graph={g} />
          {e.place && <> · Place: <EntityLink id={e.place} graph={g} /></>}</p>
        {e.participants.length > 0 && (
          <p className="text-sm">Participants: {e.participants.map((p, i) => (
            <span key={p}>{i > 0 && ", "}<EntityLink id={p} graph={g} /></span>))}</p>
        )}
      </header>
      {le.body && <article className="prose"><MDXRemote source={le.body} /></article>}
      {e.claims.length > 0 && (<section><h2 className="font-serif text-xl">Claims</h2><ClaimList claims={e.claims} sources={sources} /></section>)}
    </main>
  );
}
```

- [ ] **Step 4: Home index** — `src/app/page.tsx`:
```tsx
import Link from "next/link";
import { getGraph } from "@/lib/kb";
import type { EntityType } from "@/lib/schema";

const SECTIONS: { type: EntityType; title: string; route: string }[] = [
  { type: "event", title: "Events", route: "events" },
  { type: "person", title: "People", route: "people" },
  { type: "people", title: "Peoples", route: "peoples" },
  { type: "place", title: "Places", route: "places" },
];

export default async function Home() {
  const g = await getGraph();
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 space-y-8">
      <h1 className="text-4xl font-serif">Ancient Israel</h1>
      <p className="text-zinc-600">The conquest, the judges, and the rise of the monarchy — cross-linked, cited, and honest about uncertainty.</p>
      {SECTIONS.map((s) => (
        <section key={s.type}>
          <h2 className="font-serif text-2xl mb-2">{s.title}</h2>
          <ul className="grid grid-cols-2 gap-1">
            {g.byType(s.type).map((le) => (
              <li key={le.entity.id}>
                <Link className="underline underline-offset-2" href={`/${s.route}/${le.entity.id}`}>{le.entity.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
```

- [ ] **Step 5: Update layout** — set `<title>` metadata to "Ancient Israel" and a serif font class on the body in `src/app/layout.tsx` (keep the generated structure; just adjust `metadata.title` and add `font-serif` where the heading font is wanted). Load a serif via `next/font/google` (e.g. `Source_Serif_4`).

- [ ] **Step 6: Build the whole site**

Run: `npm run build`
Expected: `lint:kb` prints the KB summary with 0 errors, then `next build` statically generates home + all profile routes. Build succeeds.

- [ ] **Step 7: Commit**
```bash
git add -A && git commit -m "feat: add profile pages and home index (all four entity types)"
```

---

### Task 8: Seed a coherent mini knowledge base (pipeline proof)

This task proves the end-to-end pipeline with a small, real, fully-cited slice — the "judges → kings" transition with the Israelite and Philistine lanes. **Content authoring uses Fable** (historical accuracy, tradition-weighing, citations); the structure below is the engineering contract.

**Files:**
- Create under `content/`: at minimum — peoples: `israelites`, `philistines`; people: `samuel`, `saul`, `david`, `nahash`; places: `shiloh`, `gibeah`, `jabesh-gilead`, `hebron`; events: `capture-of-the-ark`, `siege-of-jabesh-gilead`, `saul-made-king`, `david-anointed`; sources: the biblical books cited plus `tel-dan-stele`.

**Interfaces:** every file conforms to the Task 2 schema; passes the Task 5 linter with 0 errors.

- [ ] **Step 1:** Author the source registry entries first (so citations resolve): `content/sources/1sam.yaml`, `2sam.yaml`, `tel-dan-stele.yaml`, etc.
- [ ] **Step 2:** Author peoples, then places, then people, then events (dependency order so refs resolve as you go).
- [ ] **Step 3:** Run the linter after each few files:

Run: `npm run lint:kb`
Expected: 0 errors (warnings for not-yet-cited sources are acceptable mid-authoring).

- [ ] **Step 4:** Build and manually verify cross-links in the browser.

Run: `npm run build && npm run start`
Expected: home lists all entities; clicking through events → participants → places all resolve; claims show provenance/certainty badges and citations.

- [ ] **Step 5: Commit**
```bash
git add -A && git commit -m "content: seed judges-to-kings slice with citations"
```

---

## Roadmap (follow-on plans, each its own spec-plan-build)

Library choices below are verified current as of 2026-07. All render client-side over the static dataset; the SSR dividing line matters (see notes).

- **Plan: Timeline view** — multi-lane BCE timeline over `graph.lanes()` + `graph.eventsInLane()`, uncertainty bars from `date.default`/`byFramework`, certainty encoding, chronology toggle, click→side panel.
  - **Library: custom `d3-scale` + SVG in React** (primary). `scaleLinear` over signed year integers; `tickFormat` reuses `formatYear`; lanes are `y` bands; each event is a `<rect>` with `width = scale(to) − scale(from)`; certainty via SVG `<pattern>`/`<defs>`; zoom/pan via `d3-zoom` in a client `useEffect`. **SSR-clean** — `d3-scale` is pure math, renders server-side; only the zoom layer needs `'use client'`. Import individual `d3-*` submodules, never the `d3` meta-package. Fallback: `vis-timeline` v8 (canvas; needs `next/dynamic({ssr:false})`, `Date`-oriented so BCE needs care, write your own thin wrapper — the React wrappers are abandoned).
- **Plan: Map view** — place markers from `Place.coordinates`, debated-identification flags (conditional SVG styling), event links.
  - **Library: `@vnedyalk0v/react19-simple-maps` v2** (primary) — the maintained React 19 fork of `react-simple-maps` (the original is discontinued). Pure SVG over an in-repo TopoJSON: no tile server, no API key, offline, **renders during SSG**. Mark `'use client'` only if adding `ZoomableGroup`. Note single-maintainer risk. Fallback: `react-leaflet` v5 + Leaflet 1.9 with free keyless tiles (OSM raster or CARTO Positron) — real slippy map, but references `window` at import so **must** load via `next/dynamic({ssr:false})`.
- **Plan: Network web** — ego-graph focus mode over `graph.neighbors()`, edge-type filtering.
  - **Library: `cytoscape.js` v3 + `react-cytoscapejs`** (primary) — ego mode is first-class (`node.closedNeighborhood()`/BFS), typed-edge filtering is its selector engine (`cy.edges('[type="marriage"]')`), `cose`/`fcose` force layout, canvas (~400KB, no WebGL needed at dozens of nodes). Load `'use client'` + `next/dynamic({ssr:false})`; drop to the imperative `cy` ref for advanced interactions. Fallback: `reagraph` v4 — more React-idiomatic built-in focus/expand + `useSelection`, but WebGL/Three.js so a much heavier bundle. (Considered and rejected: `react-force-graph` — no native typed-edge/ego primitives; React Flow — no built-in force layout.)
- **Plan: Themes/essays**, then optionally the **live-AI layer**.

**Cross-cutting SSR rule for all view plans:** pure-SVG/math approaches (custom d3-scale timeline, react-simple-maps) import normally and render server-side; only their interaction layers need `'use client'`. Everything canvas/WebGL (vis-timeline, Leaflet, MapLibre, cytoscape, reagraph) touches `window` at import and **must** be wrapped in `next/dynamic(() => import(...), { ssr: false })` or the static build throws `window is not defined`.

---

## Self-Review Notes

- **Spec coverage:** data model (§3) → Tasks 2–4; content format + linter (§4) → Tasks 3, 5; question-driven pipeline (§5) → Task 8 + `content/`; profiles (§6) → Tasks 6–7; tech stack (§7) → Task 1; error handling/testing (§8) → linter gate + Vitest across all tasks. Views (§6 timeline/map/web) are deliberately deferred to follow-on plans (breadth-first still applies within slice 1 — foundation must precede all views).
- **Chronology frameworks** (spec §3.4) are in the schema (`EventDate.byFramework`) though the toggle UI is a timeline-plan concern.
- **Multi-tradition parallel readings** (spec §3.3) are supported via `Claim.tradition`; multiple claims with different `tradition` values on one entity render side by side in `ClaimList`.
