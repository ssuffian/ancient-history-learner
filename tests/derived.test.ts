import { describe, it, expect } from "vitest";
import {
  loadKnowledgeBase,
  type KnowledgeBase,
  type LoadedEntity,
  type LoadedStory,
} from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { buildProfile } from "@/lib/projections/build";
import { buildPeek } from "@/lib/projections/peek";
import { threadHeaderFor } from "@/components/RelationshipList";
import { compileToNanopubs, entityIri } from "@/lib/ontology/compile";
import { Entity, Story } from "@/lib/schema";

const REAL = process.cwd();

/** Build an in-memory KnowledgeBase from raw entity + story records. */
function kbFrom(entities: unknown[], stories: unknown[] = []): KnowledgeBase {
  const entMap = new Map<string, LoadedEntity>();
  for (const raw of entities) {
    const entity = Entity.parse(raw);
    entMap.set(entity.id, { entity, body: "", filePath: `mem/${entity.id}` });
  }
  const storyMap = new Map<string, LoadedStory>();
  for (const raw of stories) {
    const story = Story.parse(raw);
    storyMap.set(story.id, { story, body: "", filePath: `mem/${story.id}` });
  }
  return {
    entities: entMap,
    sources: new Map(),
    agents: new Map(),
    frameworks: new Map(),
    stories: storyMap,
    eras: new Map(),
  };
}

const person = (id: string, extra: Record<string, unknown> = {}) => ({
  type: "person",
  id,
  name: id[0].toUpperCase() + id.slice(1),
  summary: `${id} summary.`,
  ...extra,
});
const people = (id: string) => ({ type: "people", id, name: id, summary: `${id} summary.` });
const event = (id: string, participants: string[], lane: string) => ({
  type: "event",
  id,
  name: `Event ${id}`,
  summary: `${id} summary.`,
  lane,
  date: { default: { from: -1000, to: -1000 } },
  participants,
});

describe("Graph.derivedNeighbors", () => {
  it("derives a co-participant pair from a shared event, carrying an event via", () => {
    const kb = kbFrom([
      person("alice"),
      person("bob"),
      people("tribe"),
      event("battle", ["alice", "bob"], "tribe"),
    ]);
    const g = buildGraph(kb);
    const bob = g.derivedNeighbors("alice").find((n) => n.entity.entity.id === "bob");
    expect(bob).toBeDefined();
    expect(bob!.via.kind).toBe("event");
    expect(bob!.via.id).toBe("battle");
    expect(bob!.via.title).toBe("Event battle");
  });

  it("derives a co-cast pair from a shared story, carrying a story via", () => {
    const kb = kbFrom(
      [person("alice"), person("bob")],
      [
        {
          type: "story",
          id: "the-tale",
          title: "The Tale",
          hook: "A tale.",
          cast: [
            { entity: "alice", role: "hero" },
            { entity: "bob", role: "foil" },
          ],
          scenes: [],
        },
      ],
    );
    const g = buildGraph(kb);
    const bob = g.derivedNeighbors("alice").find((n) => n.entity.entity.id === "bob");
    expect(bob).toBeDefined();
    expect(bob!.via.kind).toBe("story");
    expect(bob!.via.title).toBe("The Tale");
  });

  it("derives a person↔people edge via event lane membership, symmetrically", () => {
    const kb = kbFrom([person("alice"), people("tribe"), event("battle", ["alice"], "tribe")]);
    const g = buildGraph(kb);
    const laneEdge = g.derivedNeighbors("alice").find((n) => n.entity.entity.id === "tribe");
    expect(laneEdge).toBeDefined();
    expect(laneEdge!.via.kind).toBe("lane");
    const back = g.derivedNeighbors("tribe").find((n) => n.entity.entity.id === "alice");
    expect(back).toBeDefined();
    expect(back!.via.kind).toBe("lane");
  });

  it("suppresses a derived edge when the pair is already authored-connected", () => {
    const kb = kbFrom([
      person("alice", { relationships: [{ to: "bob", type: "conflict", label: "fought" }] }),
      person("bob"),
      people("tribe"),
      event("battle", ["alice", "bob"], "tribe"),
    ]);
    const g = buildGraph(kb);
    expect(g.derivedNeighbors("alice").some((n) => n.entity.entity.id === "bob")).toBe(false);
    // The incoming direction is suppressed too.
    expect(g.derivedNeighbors("bob").some((n) => n.entity.entity.id === "alice")).toBe(false);
  });

  it("orders derived neighbors by target importance descending", () => {
    const kb = kbFrom([
      person("alice"),
      person("hub", {
        relationships: [
          { to: "n1", type: "alliance" },
          { to: "n2", type: "alliance" },
          { to: "n3", type: "alliance" },
        ],
      }),
      person("loner"),
      person("n1"),
      person("n2"),
      person("n3"),
      people("tribe"),
      event("gather", ["alice", "hub", "loner"], "tribe"),
    ]);
    const g = buildGraph(kb);
    const ids = g
      .derivedNeighbors("alice")
      .map((n) => n.entity.entity.id)
      .filter((id) => id === "hub" || id === "loner");
    expect(ids).toEqual(["hub", "loner"]);
  });
});

describe("buildProfile appearsAlongside", () => {
  it("caps the derived section at 8, one row per target, never self", () => {
    const participants = Array.from({ length: 11 }, (_, i) => `p${i}`);
    const kb = kbFrom([
      ...participants.map((id) => person(id)),
      people("tribe"),
      event("big", participants, "tribe"),
    ]);
    const g = buildGraph(kb);
    const profile = buildProfile(kb, g, "p0");
    expect(profile.appearsAlongside.length).toBe(8);
    const targetIds = profile.appearsAlongside.map((d) => d.id);
    expect(new Set(targetIds).size).toBe(targetIds.length);
    expect(targetIds).not.toContain("p0");
    for (const row of profile.appearsAlongside) {
      expect(row.gloss.length).toBeGreaterThan(0);
    }
  });
});

describe("connection floor (real corpus)", () => {
  it("no person entity has zero combined (authored + derived) connections", async () => {
    const kb = await loadKnowledgeBase(REAL);
    const g = buildGraph(kb);
    const persons = [...kb.entities.values()].filter((le) => le.entity.type === "person");
    for (const le of persons) {
      const id = le.entity.id;
      const authored = new Set(g.neighbors(id).map((n) => n.entity.entity.id));
      const combined = authored.size + g.derivedNeighbors(id).length;
      expect(combined, `${id} has zero combined connections`).toBeGreaterThan(0);
    }
  });

  it("Jeroboam is no longer an island: he clears the connection floor", async () => {
    // Review bug: Jeroboam showed exactly ONE connection (the authored conflict
    // with Rehoboam). Derived edges must lift him above that.
    //
    // THRESHOLD NOTE: the plan aspires to >=4 for Jeroboam "(rehoboam/israelites,
    // story cast, lane)". On the corpus at this branch Jeroboam's ENTIRE
    // neighborhood is exactly three entities — rehoboam (authored), israelites
    // (people), and the division-of-the-kingdom event — and he is in NO story
    // cast, so a fourth distinct entity does not exist to connect him to. The
    // honest, achievable floor is 3 combined connections (1 authored + 2 derived
    // vias to Israelites). W6 (content) later adds schism stories/events.
    const kb = await loadKnowledgeBase(REAL);
    const g = buildGraph(kb);
    const authored = new Set(g.neighbors("jeroboam").map((n) => n.entity.entity.id));
    const derived = g.derivedNeighbors("jeroboam");
    expect(authored.size + derived.length).toBeGreaterThanOrEqual(3);
    expect(
      derived.some((n) => n.entity.entity.id === "israelites" && n.via.kind === "event"),
    ).toBe(true);
    expect(
      derived.some((n) => n.entity.entity.id === "israelites" && n.via.kind === "lane"),
    ).toBe(true);
  });
});

describe("threadHeaderFor (node-kind-aware group labels)", () => {
  it("maps deity edges on a person/deity page to worship-aware headers", () => {
    expect(threadHeaderFor("covenant", { subjectType: "person", otherType: "deity" })).toBe(
      "Worship & cult",
    );
    expect(threadHeaderFor("conflict", { subjectType: "person", otherType: "deity" })).toBe(
      "Contested worship",
    );
    expect(threadHeaderFor("descent", { subjectType: "deity", otherType: "deity" })).toBe(
      "Pantheon family",
    );
  });

  it("groups deity edges on a people page under 'Gods & cult'", () => {
    expect(threadHeaderFor("covenant", { subjectType: "people", otherType: "deity" })).toBe(
      "Gods & cult",
    );
  });

  it("leaves non-deity edges on their normal threads", () => {
    expect(threadHeaderFor("descent", { subjectType: "person", otherType: "person" })).toBe(
      "Family",
    );
    expect(threadHeaderFor("conflict", { subjectType: "person", otherType: "people" })).toBe(
      "Rivals & wars",
    );
    expect(threadHeaderFor("alliance", { subjectType: "person", otherType: "person" })).toBe(
      "Allies & covenants",
    );
  });
});

describe("buildPeek derived backfill", () => {
  it("backfills topConnections from derived edges when authored < 3", () => {
    const kb = kbFrom([
      person("alice", { relationships: [{ to: "bob", type: "conflict" }] }),
      person("bob"),
      person("carol"),
      person("dave"),
      people("tribe"),
      event("gather", ["alice", "carol", "dave"], "tribe"),
    ]);
    const g = buildGraph(kb);
    const peek = buildPeek(kb, g, "alice");
    expect(peek).not.toBeNull();
    const ids = peek!.topConnections.map((c) => c.id);
    expect(ids).toContain("bob"); // authored, kept
    expect(peek!.topConnections.length).toBe(3); // filled to the cap
    expect(peek!.topConnections.some((c) => c.derived)).toBe(true);
  });
});

describe("derived edges are never exported to RDF", () => {
  it("a purely-derived co-participant pair produces no relationship nanopub", () => {
    const kb = kbFrom([
      person("alice"),
      person("bob"),
      people("tribe"),
      event("battle", ["alice", "bob"], "tribe"),
    ]);
    const g = buildGraph(kb);
    // Sanity: the derived edge exists at the graph layer.
    expect(g.derivedNeighbors("alice").some((n) => n.entity.entity.id === "bob")).toBe(true);
    // RDF, compiled from authored relationships only, must not mint it: bob has
    // no authored claims/edges, so nothing references him.
    const json = JSON.stringify(compileToNanopubs(kb, "2026-07-11"));
    expect(json.includes(entityIri("bob"))).toBe(false);
  });
});
