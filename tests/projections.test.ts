import { describe, it, expect } from "vitest";
import type { KnowledgeBase, LoadedEntity, LoadedStory } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import {
  buildTimeline,
  buildMap,
  buildWeb,
  buildProfile,
  buildProjections,
  buildProvenance,
  buildStory,
  meanwhileAt,
} from "@/lib/projections/build";
import type { Agent, Entity, Framework, Source, Story } from "@/lib/schema";

/** In-memory KB fixture: a people lane, an event with two claims of differing
 *  certainty, a place with coordinates + a scholar-attributed claim, a person
 *  with a relationship to the people. */
function fixture(): KnowledgeBase {
  const israelites: Entity = {
    type: "people",
    id: "israelites",
    name: "Israelites",
    aka: [],
    summary: "The people of Israel.",
    claims: [],
    relationships: [],
    eras: [],
  };
  const david: Entity = {
    type: "person",
    id: "david",
    name: "David",
    aka: ["Dawud"],
    summary: "Shepherd king.",
    tagline: "The shepherd who became king.",
    traditions: [],
    eras: [],
    claims: [
      {
        id: "david-claim-1",
        statement: "David was anointed by Samuel.",
        provenance: "biblical",
        certainty: "textual",
        citations: [{ sourceId: "1sam", locus: "1 Sam 16" }],
        relatedClaims: [],
      },
    ],
    relationships: [
      {
        to: "israelites",
        type: "covenant",
        label: "King over Israel",
        claims: [
          {
            statement: "David reigned over all Israel.",
            provenance: "biblical",
            certainty: "textual",
            citations: [{ sourceId: "2sam" }],
            relatedClaims: [],
          },
        ],
      },
    ],
  };
  const shiloh: Entity = {
    type: "place",
    id: "shiloh",
    name: "Shiloh",
    aka: [],
    summary: "Central sanctuary.",
    coordinates: { lat: 32.056, lng: 35.289 },
    region: "Ephraim",
    externalIds: { pleiades: "678391" },
    eras: [],
    modernIdentification: {
      id: "shiloh-mid",
      statement: "Identified with Khirbet Seilun.",
      provenance: "scholarly",
      certainty: "debated",
      assertedBy: "project",
      citations: [],
      relatedClaims: [],
    },
    claims: [
      {
        id: "shiloh-claim-1",
        statement: "Scholars connect the destruction to a Philistine attack.",
        provenance: "scholarly",
        certainty: "debated",
        assertedBy: "scholar:mccarter-1980",
        citations: [{ sourceId: "mccarter-1980" }],
        relatedClaims: [],
      },
    ],
    relationships: [],
  };
  // place with no coordinates — must be excluded from the map
  const nowhere: Entity = {
    type: "place",
    id: "nowhere",
    name: "Nowhere",
    aka: [],
    summary: "Unlocated.",
    claims: [],
    relationships: [],
    eras: [],
  };
  const eventEarly: Entity = {
    type: "event",
    id: "event-early",
    name: "Early event",
    aka: [],
    summary: "Happened first.",
    date: { default: { from: -1050, to: -1040 } },
    lane: "israelites",
    participants: ["david", "israelites"],
    place: "shiloh",
    relationships: [],
    eras: [],
    claims: [
      {
        statement: "Weak claim.",
        provenance: "scholarly",
        certainty: "debated",
        citations: [],
        relatedClaims: [],
      },
      {
        statement: "Strong claim.",
        provenance: "archaeology",
        certainty: "attested",
        citations: [],
        relatedClaims: [],
      },
    ],
  };
  const eventLate: Entity = {
    type: "event",
    id: "event-late",
    name: "Late event",
    aka: [],
    summary: "Happened later.",
    date: {
      default: { from: -1000, to: -990 },
      byFramework: { "high-chronology": { from: -1010, to: -1000 } },
    },
    lane: "israelites",
    participants: ["david"],
    relationships: [],
    eras: [],
    claims: [],
  };

  const entities = new Map<string, LoadedEntity>();
  for (const e of [david, israelites, shiloh, nowhere, eventEarly, eventLate]) {
    entities.set(e.id, { entity: e, body: `Body of ${e.name}.`, filePath: `${e.id}.mdx` });
  }

  const sources = new Map<string, Source>([
    ["1sam", { id: "1sam", type: "biblical-text", reference: "1 Samuel", url: "https://example.com/1sam" }],
    ["mccarter-1980", { id: "mccarter-1980", type: "scholarly-work", reference: "McCarter, I Samuel (1980)" }],
    ["2sam", { id: "2sam", type: "biblical-text", reference: "2 Samuel" }],
  ]);
  const agents = new Map<string, Agent>([
    ["mccarter-1980", { id: "mccarter-1980", type: "scholar", name: "P. Kyle McCarter Jr." }],
  ]);
  const frameworks = new Map<string, Framework>([
    ["high-chronology", { id: "high-chronology", label: "High Chronology", description: "..." }],
  ]);

  return { entities, sources, agents, frameworks, stories: new Map(), eras: new Map() };
}

describe("buildTimeline", () => {
  it("lane count = people count and picks the strongest certainty", () => {
    const kb = fixture();
    const g = buildGraph(kb);
    const t = buildTimeline(kb, g);
    expect(t.lanes.length).toBe(1);
    expect(t.lanes[0].id).toBe("israelites");
    const early = t.events.find((e) => e.id === "event-early")!;
    // strongest of {debated, attested} is attested; provenance from that claim
    expect(early.certainty).toBe("attested");
    expect(early.provenance).toBe("archaeology");
    expect(early.laneId).toBe("israelites");
    expect(early.from).toBe(-1050);
    expect(early.placeId).toBe("shiloh");
    expect(early.placeName).toBe("Shiloh");
    // participants resolve to {id, name, type} via the graph
    expect(early.participants).toEqual([
      { id: "david", name: "David", type: "person" },
      { id: "israelites", name: "Israelites", type: "people" },
    ]);
    // event with no claims defaults to textual/biblical
    const late = t.events.find((e) => e.id === "event-late")!;
    expect(late.certainty).toBe("textual");
    expect(late.provenance).toBe("biblical");
    expect(late.byFramework?.["high-chronology"].from).toBe(-1010);
    expect(t.frameworks).toEqual([{ id: "high-chronology", label: "High Chronology" }]);
  });
});

describe("buildMap", () => {
  it("includes only coord-bearing places; surfaces pleiades and debated", () => {
    const kb = fixture();
    const g = buildGraph(kb);
    const m = buildMap(kb, g);
    expect(m.places.map((p) => p.id)).toEqual(["shiloh"]);
    const shiloh = m.places[0];
    expect(shiloh.pleiades).toBe("678391");
    expect(shiloh.debated).toBe(true);
    expect(shiloh.modernIdentification?.certainty).toBe("debated");
    expect(shiloh.eventIds).toEqual(["event-early"]);
  });
});

describe("buildWeb", () => {
  it("edge count = relationship count; node count = entity count", () => {
    const kb = fixture();
    const g = buildGraph(kb);
    const w = buildWeb(kb, g);
    expect(w.nodes.length).toBe(kb.entities.size);
    expect(w.edges.length).toBe(1);
    expect(w.edges[0]).toMatchObject({ from: "david", to: "israelites", type: "covenant" });
  });

  it("annotates each node with its editorial importance (for the default focus)", () => {
    const kb = fixture();
    const g = buildGraph(kb);
    const w = buildWeb(kb, g);
    for (const node of w.nodes) {
      expect(node.importance).toBe(g.importanceOf(node.id));
    }
  });
});

describe("buildProfile", () => {
  it("resolves relationship toName, citation reference, scholar name, mini-timeline order", () => {
    const kb = fixture();
    const g = buildGraph(kb);

    const davidP = buildProfile(kb, g, "david");
    const rel = davidP.relationships.find((r) => r.to === "israelites")!;
    expect(rel.toName).toBe("Israelites");
    expect(rel.direction).toBe("out");
    const cite = davidP.claims[0].citations[0];
    expect(cite.reference).toBe("1 Samuel");
    expect(cite.url).toBe("https://ebible.org/engwebu/1SA16.htm");
    // mini-timeline ascending by from
    expect(davidP.miniTimeline.map((e) => e.id)).toEqual(["event-early", "event-late"]);
    // source resolved from cited claim
    expect(davidP.sources.some((s) => s.id === "1sam" && s.reference === "1 Samuel")).toBe(true);
    // source resolved from a RELATIONSHIP claim's citation only (not cited by
    // any of david's own claims) — verifies the broadened aggregation that
    // pulls sources from relationship claims, not just the entity's own.
    expect(davidP.claims.some((c) => c.citations.some((cite) => cite.sourceId === "2sam"))).toBe(false);
    expect(davidP.sources.some((s) => s.id === "2sam" && s.reference === "2 Samuel")).toBe(true);

    const shilohP = buildProfile(kb, g, "shiloh");
    const scholarClaim = shilohP.claims.find((c) => c.assertedBy === "scholar:mccarter-1980")!;
    expect(scholarClaim.assertedByName).toBe("P. Kyle McCarter Jr.");
    // place includes its modernIdentification claim
    expect(shilohP.claims.some((c) => c.id === "shiloh-mid")).toBe(true);
    // shiloh is the place of event-early
    expect(shilohP.miniTimeline.map((e) => e.id)).toEqual(["event-early"]);
  });
});

describe("buildProjections", () => {
  it("produces a profile for every entity", () => {
    const kb = fixture();
    const g = buildGraph(kb);
    const p = buildProjections(kb, g);
    expect(Object.keys(p.profiles).sort()).toEqual([...kb.entities.keys()].sort());
    expect(p.timeline.events.length).toBe(2);
    expect(p.map.places.length).toBe(1);
  });
});

/** Add a story to a fixture KB. `cast` is [entityId, role] pairs; `scenes` are
 *  event ids in authored order. */
function addStory(
  kb: KnowledgeBase,
  opts: {
    id: string;
    title: string;
    hook: string;
    cast: [string, string][];
    scenes: string[];
    body?: string;
  },
): void {
  const story: Story = {
    type: "story",
    id: opts.id,
    title: opts.title,
    hook: opts.hook,
    cast: opts.cast.map(([entity, role]) => ({ entity, role })),
    scenes: opts.scenes,
  };
  const loaded: LoadedStory = {
    story,
    body: opts.body ?? `Body of ${opts.title}.`,
    filePath: `${opts.id}.mdx`,
  };
  kb.stories.set(story.id, loaded);
}

const RISE = {
  id: "rise-of-david",
  title: "The Rise of David",
  hook: "A shepherd becomes king.",
  // authored scene order is late-then-early — the REVERSE of date order, so we
  // can prove authored order is preserved.
  scenes: ["event-late", "event-early"],
  cast: [
    ["david", "The shepherd king"],
    ["israelites", "The people he would rule"],
  ] as [string, string][],
};

describe("buildProfile (stories + tagline)", () => {
  it("carries the entity's stories with its role, and surfaces tagline", () => {
    const kb = fixture();
    addStory(kb, RISE);
    const g = buildGraph(kb);

    const davidP = buildProfile(kb, g, "david");
    expect(davidP.tagline).toBe("The shepherd who became king.");
    expect(davidP.stories).toEqual([
      {
        id: "rise-of-david",
        title: "The Rise of David",
        hook: "A shepherd becomes king.",
        role: "The shepherd king",
      },
    ]);

    // shiloh is not in any cast → empty stories, no tagline
    const shilohP = buildProfile(kb, g, "shiloh");
    expect(shilohP.stories).toEqual([]);
    expect(shilohP.tagline).toBeUndefined();
  });
});

describe("buildWeb (edge stories)", () => {
  it("edge between two cast members carries the StoryRef", () => {
    const kb = fixture();
    addStory(kb, RISE);
    const g = buildGraph(kb);
    const w = buildWeb(kb, g);
    const edge = w.edges.find((e) => e.from === "david" && e.to === "israelites")!;
    expect(edge.stories).toEqual([{ id: "rise-of-david", title: "The Rise of David" }]);
  });

  it("edge with only one endpoint in cast → empty stories", () => {
    const kb = fixture();
    addStory(kb, { ...RISE, cast: [["david", "The shepherd king"]] });
    const g = buildGraph(kb);
    const w = buildWeb(kb, g);
    const edge = w.edges.find((e) => e.from === "david" && e.to === "israelites")!;
    expect(edge.stories).toEqual([]);
  });
});

describe("buildMap (place scenes)", () => {
  it("place hosting a scene lists storyTitle and eventName", () => {
    const kb = fixture();
    addStory(kb, RISE);
    const g = buildGraph(kb);
    const m = buildMap(kb, g);
    const shiloh = m.places.find((p) => p.id === "shiloh")!;
    // event-early is placed at shiloh; event-late has no place
    expect(shiloh.scenes).toEqual([
      {
        storyId: "rise-of-david",
        storyTitle: "The Rise of David",
        eventId: "event-early",
        eventName: "Early event",
      },
    ]);
  });
});

describe("buildStory", () => {
  it("resolves cast names/types + scene place names, preserving authored order", () => {
    const kb = fixture();
    addStory(kb, RISE);
    const g = buildGraph(kb);
    const s = buildStory(kb, g, "rise-of-david");

    expect(s.id).toBe("rise-of-david");
    expect(s.body).toBe("Body of The Rise of David.");

    expect(s.cast).toEqual([
      {
        entityId: "david",
        name: "David",
        type: "person",
        role: "The shepherd king",
        tagline: "The shepherd who became king.",
      },
      {
        entityId: "israelites",
        name: "Israelites",
        type: "people",
        role: "The people he would rule",
        tagline: undefined,
      },
    ]);

    // authored order is [event-late, event-early] — NOT date order
    expect(s.scenes.map((sc) => sc.eventId)).toEqual(["event-late", "event-early"]);
    const early = s.scenes.find((sc) => sc.eventId === "event-early")!;
    expect(early.name).toBe("Early event");
    expect(early.from).toBe(-1050);
    expect(early.placeId).toBe("shiloh");
    expect(early.placeName).toBe("Shiloh");
    expect(early.summary).toBe("Happened first.");
    // event-late has no place
    const late = s.scenes.find((sc) => sc.eventId === "event-late")!;
    expect(late.placeId).toBeUndefined();
    expect(late.placeName).toBeUndefined();
  });

  it("throws on an unknown story id", () => {
    const kb = fixture();
    const g = buildGraph(kb);
    expect(() => buildStory(kb, g, "nope")).toThrow();
  });
});

describe("buildProjections (stories record)", () => {
  it("includes a StoryProjection for every story", () => {
    const kb = fixture();
    addStory(kb, RISE);
    const g = buildGraph(kb);
    const p = buildProjections(kb, g);
    expect(Object.keys(p.stories)).toEqual(["rise-of-david"]);
    expect(p.stories["rise-of-david"].title).toBe("The Rise of David");
  });

  it("zero stories → empty record", () => {
    const kb = fixture();
    const g = buildGraph(kb);
    const p = buildProjections(kb, g);
    expect(p.stories).toEqual({});
  });
});

describe("buildProvenance", () => {
  it("counts every claim, orders the certainty scale, and picks stable examples", () => {
    const kb = fixture();
    const p = buildProvenance(kb);

    // Fixture claims: david own(1) + david rel(1) + shiloh own(1) +
    // shiloh modernIdentification(1) + event-early(2) = 6.
    expect(p.totalClaims).toBe(6);

    // Certainty is always the five levels, strong → weak.
    expect(p.certainty.map((c) => c.level)).toEqual([
      "attested", "textual", "traditional", "debated", "unattested",
    ]);
    // Per-level counts sum back to the total.
    expect(p.certainty.reduce((n, c) => n + c.count, 0)).toBe(p.totalClaims);
    const byLevel = Object.fromEntries(p.certainty.map((c) => [c.level, c.count]));
    expect(byLevel).toMatchObject({ attested: 1, textual: 2, traditional: 0, debated: 3, unattested: 0 });

    // Example selection is deterministic (first in walk order: entities by id).
    const attested = p.certainty.find((c) => c.level === "attested")!;
    expect(attested.example).toMatchObject({
      statement: "Strong claim.",
      entityId: "event-early",
      entityType: "event",
    });
    // A level with no claims exposes no example.
    expect(p.certainty.find((c) => c.level === "unattested")!.example).toBeUndefined();
  });

  it("buckets attribution and traditions, and every example entity resolves", () => {
    const kb = fixture();
    const p = buildProvenance(kb);

    // Only claims that name a holder are counted: scholar (shiloh-claim-1) and
    // project (shiloh modernIdentification). Nonzero buckets only.
    expect(p.attribution).toEqual([
      { key: "scholar", label: "A named scholar", count: 1 },
      { key: "project", label: "The project", count: 1 },
    ]);
    // No fixture claim sets a tradition.
    expect(p.traditions).toEqual([]);

    // Every example points at a real entity in the KB.
    for (const c of p.certainty) {
      if (c.example) expect(kb.entities.has(c.example.entityId)).toBe(true);
    }
  });

  it("groups every source by type; group counts sum to the total", () => {
    const kb = fixture();
    const p = buildProvenance(kb);

    expect(p.sources.total).toBe(3);
    expect(p.sources.groups.reduce((n, g) => n + g.count, 0)).toBe(p.sources.total);
    // Fixed type order: biblical-text before scholarly-work.
    expect(p.sources.groups.map((g) => g.type)).toEqual(["biblical-text", "scholarly-work"]);
    const biblical = p.sources.groups.find((g) => g.type === "biblical-text")!;
    // Within a group, sorted by id.
    expect(biblical.items.map((s) => s.id)).toEqual(["1sam", "2sam"]);

    // Frameworks carry through from the KB.
    expect(p.frameworks).toEqual([
      { id: "high-chronology", label: "High Chronology", description: "..." },
    ]);
  });
});

describe("meanwhileAt", () => {
  // israelites lane has event-early (-1050..-1040) and event-late (-1000..-990,
  // high-chronology -1010..-1000).
  it("(a) atYear inside an event → during", () => {
    const kb = fixture();
    const g = buildGraph(kb);
    const t = buildTimeline(kb, g);
    const ans = meanwhileAt(t, -1045);
    expect(ans.atYear).toBe(-1045);
    const lane = ans.lanes.find((l) => l.laneId === "israelites")!;
    expect(lane.moment).toEqual({
      state: "during",
      eventId: "event-early",
      name: "Early event",
      from: -1050,
      to: -1040,
    });
  });

  it("(b) between events → nearest with correct direction + gap", () => {
    const kb = fixture();
    const g = buildGraph(kb);
    const t = buildTimeline(kb, g);

    // -1030: before event-early (to -1040, gap 10) closer than after event-late
    // (from -1000, gap 30)
    const before = meanwhileAt(t, -1030).lanes.find((l) => l.laneId === "israelites")!;
    expect(before.moment).toMatchObject({
      state: "nearest",
      direction: "before",
      eventId: "event-early",
      gap: 10,
    });

    // -1005: after event-late (from -1000, gap 5) closer than before event-early
    // (to -1040, gap 35)
    const after = meanwhileAt(t, -1005).lanes.find((l) => l.laneId === "israelites")!;
    expect(after.moment).toMatchObject({
      state: "nearest",
      direction: "after",
      eventId: "event-late",
      gap: 5,
    });
  });

  it("(c) empty lane → quiet", () => {
    const kb = fixture();
    const moabites: Entity = {
      type: "people",
      id: "moabites",
      name: "Moabites",
      aka: [],
      summary: "A neighboring people with no events.",
      claims: [],
      relationships: [],
      eras: [],
    };
    kb.entities.set(moabites.id, {
      entity: moabites,
      body: "Body of Moabites.",
      filePath: "moabites.mdx",
    });
    const g = buildGraph(kb);
    const t = buildTimeline(kb, g);
    const lane = meanwhileAt(t, -1045).lanes.find((l) => l.laneId === "moabites")!;
    expect(lane.moment).toEqual({ state: "quiet" });
  });

  it("(d) framework override changes the answer", () => {
    const kb = fixture();
    const g = buildGraph(kb);
    const t = buildTimeline(kb, g);

    // default: -1005 is not inside any event → nearest (after event-late)
    const def = meanwhileAt(t, -1005).lanes.find((l) => l.laneId === "israelites")!;
    expect(def.moment.state).toBe("nearest");

    // high-chronology: event-late is -1010..-1000, which contains -1005 → during
    const hi = meanwhileAt(t, -1005, "high-chronology").lanes.find(
      (l) => l.laneId === "israelites",
    )!;
    expect(hi.moment).toEqual({
      state: "during",
      eventId: "event-late",
      name: "Late event",
      from: -1010,
      to: -1000,
    });
  });
});
