import { describe, it, expect } from "vitest";
import type { KnowledgeBase, LoadedEntity } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import {
  buildTimeline,
  buildMap,
  buildWeb,
  buildProfile,
  buildProjections,
} from "@/lib/projections/build";
import type { Agent, Entity, Framework, Source } from "@/lib/schema";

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
  };
  const david: Entity = {
    type: "person",
    id: "david",
    name: "David",
    aka: ["Dawud"],
    summary: "Shepherd king.",
    traditions: [],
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
  };
  const eventEarly: Entity = {
    type: "event",
    id: "event-early",
    name: "Early event",
    aka: [],
    summary: "Happened first.",
    date: { default: { from: -1050, to: -1040 } },
    lane: "israelites",
    participants: ["david"],
    place: "shiloh",
    relationships: [],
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

  return { entities, sources, agents, frameworks, stories: new Map() };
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
    expect(cite.url).toBe("https://example.com/1sam");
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
