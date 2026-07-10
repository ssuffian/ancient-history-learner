import { describe, it, expect } from "vitest";
import type { KnowledgeBase, LoadedEntity, LoadedEra, LoadedStory } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import {
  computeEraMembership,
  buildEra,
  buildSpine,
  buildTimeline,
  buildProfile,
  buildProjections,
} from "@/lib/projections/build";
import type { Entity, Era, Story } from "@/lib/schema";

/**
 * In-memory fixture with three eras on a single ordered spine, events that
 * straddle a boundary, a framework-overridden event, a date-less tagged person,
 * and a story. Ranges:
 *   era-exodus  order 1  [-1300 .. -1250]   (no events → empty)
 *   era-judges  order 2  [-1200 .. -1050]
 *   era-monarchy order 3 [-1050 .. -900]
 */
function eraFixture(): KnowledgeBase {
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
  const philistines: Entity = {
    type: "people",
    id: "philistines",
    name: "Philistines",
    aka: [],
    summary: "A neighboring people — a participant but never a lane.",
    claims: [],
    relationships: [],
    eras: [],
  };
  const david: Entity = {
    type: "person",
    id: "david",
    name: "David",
    aka: [],
    summary: "Shepherd king.",
    traditions: [],
    // Tag pointing at an era David already computes into (event-straddle is in
    // era-judges) — must NOT duplicate (Set semantics).
    eras: ["era-judges"],
    claims: [],
    relationships: [],
  };
  // Date-less person with NO events, added to era-judges purely via an explicit
  // tag (rule 6).
  const enoch: Entity = {
    type: "person",
    id: "enoch",
    name: "Enoch",
    aka: [],
    summary: "Walked with God; no dated events here.",
    traditions: [],
    eras: ["era-judges"],
    claims: [],
    relationships: [],
  };
  const shiloh: Entity = {
    type: "place",
    id: "shiloh",
    name: "Shiloh",
    aka: [],
    summary: "Central sanctuary.",
    coordinates: { lat: 32.056, lng: 35.289 },
    eras: [],
    claims: [],
    relationships: [],
  };
  // Straddles the -1050 boundary → member of BOTH judges and monarchy.
  const eventStraddle: Entity = {
    type: "event",
    id: "event-straddle",
    name: "Straddle event",
    aka: [],
    summary: "Crosses the judges/monarchy boundary.",
    date: { default: { from: -1060, to: -1040 } },
    lane: "israelites",
    participants: ["david", "israelites", "philistines"],
    place: "shiloh",
    relationships: [],
    eras: [],
    claims: [
      { statement: "Weak.", provenance: "scholarly", certainty: "debated", citations: [], relatedClaims: [] },
      { statement: "Strong.", provenance: "archaeology", certainty: "attested", citations: [], relatedClaims: [] },
    ],
  };
  // Inside monarchy only.
  const eventMonarchy: Entity = {
    type: "event",
    id: "event-monarchy",
    name: "Monarchy event",
    aka: [],
    summary: "Well inside the monarchy.",
    date: { default: { from: -1000, to: -990 } },
    lane: "israelites",
    participants: ["david"],
    relationships: [],
    eras: [],
    claims: [],
  };
  // Default range is inside judges only; under `high-chronology` it moves to
  // monarchy only (rule 1/2 — framework override on the EVENT side).
  const eventFramework: Entity = {
    type: "event",
    id: "event-framework",
    name: "Framework event",
    aka: [],
    summary: "Moves eras depending on the chronology framework.",
    date: {
      default: { from: -1150, to: -1140 },
      byFramework: { "high-chronology": { from: -1000, to: -990 } },
    },
    lane: "israelites",
    participants: [],
    relationships: [],
    eras: [],
    claims: [],
  };

  const entities = new Map<string, LoadedEntity>();
  for (const e of [
    israelites,
    philistines,
    david,
    enoch,
    shiloh,
    eventStraddle,
    eventMonarchy,
    eventFramework,
  ]) {
    entities.set(e.id, { entity: e, body: `Body of ${e.name}.`, filePath: `${e.id}.mdx` });
  }

  const eras = new Map<string, LoadedEra>();
  const mkEra = (era: Era, body = `Body of ${era.title}.`): void => {
    eras.set(era.id, { era, body, filePath: `${era.id}.mdx` });
  };
  mkEra({
    type: "era",
    id: "era-exodus",
    title: "The Exodus",
    hook: "Out of Egypt.",
    from: -1300,
    to: -1250,
    dating: "traditional",
    order: 1,
  });
  mkEra({
    type: "era",
    id: "era-judges",
    title: "The Judges",
    hook: "Everyone did what was right in their own eyes.",
    from: -1200,
    to: -1050,
    dating: "debated",
    order: 2,
  });
  mkEra({
    type: "era",
    id: "era-monarchy",
    title: "The Monarchy",
    hook: "A king like the other nations.",
    from: -1050,
    to: -900,
    dating: "anchored",
    order: 3,
  });

  const stories = new Map<string, LoadedStory>();
  const story: Story = {
    type: "story",
    id: "rise-of-david",
    title: "The Rise of David",
    hook: "A shepherd becomes king.",
    cast: [
      { entity: "david", role: "The shepherd king" },
      { entity: "israelites", role: "The people he would rule" },
    ],
    scenes: ["event-monarchy"], // only in the monarchy era
  };
  stories.set(story.id, { story, body: "Body of the story.", filePath: "rise.mdx" });

  return {
    entities,
    sources: new Map(),
    agents: new Map(),
    frameworks: new Map([
      ["high-chronology", { id: "high-chronology", label: "High Chronology", description: "..." }],
    ]),
    stories,
    eras,
  };
}

describe("computeEraMembership", () => {
  it("(1) event overlapping two eras is in both; event inside one era is in that one", () => {
    const kb = eraFixture();
    const g = buildGraph(kb);
    const m = computeEraMembership(kb, g);

    expect(m.get("era-judges")!.events.has("event-straddle")).toBe(true);
    expect(m.get("era-monarchy")!.events.has("event-straddle")).toBe(true);

    expect(m.get("era-monarchy")!.events.has("event-monarchy")).toBe(true);
    expect(m.get("era-judges")!.events.has("event-monarchy")).toBe(false);
    expect(m.get("era-exodus")!.events.size).toBe(0);
  });

  it("(2) framework override MOVES event membership across eras", () => {
    const kb = eraFixture();
    const g = buildGraph(kb);

    const def = computeEraMembership(kb, g);
    expect(def.get("era-judges")!.events.has("event-framework")).toBe(true);
    expect(def.get("era-monarchy")!.events.has("event-framework")).toBe(false);

    const hi = computeEraMembership(kb, g, "high-chronology");
    expect(hi.get("era-judges")!.events.has("event-framework")).toBe(false);
    expect(hi.get("era-monarchy")!.events.has("event-framework")).toBe(true);
  });

  it("(3) participant + lane inheritance, classified by entity type", () => {
    const kb = eraFixture();
    const g = buildGraph(kb);
    const m = computeEraMembership(kb, g);

    // event-straddle is in era-judges; david(person)→people, israelites/philistines(people)→peoples
    const judges = m.get("era-judges")!;
    expect(judges.people.has("david")).toBe(true);
    expect(judges.peoples.has("israelites")).toBe(true);
    expect(judges.peoples.has("philistines")).toBe(true);
    // david must not be misclassified as a peoples
    expect(judges.peoples.has("david")).toBe(false);
  });

  it("(4) place inheritance via event.place", () => {
    const kb = eraFixture();
    const g = buildGraph(kb);
    const m = computeEraMembership(kb, g);
    // event-straddle (place shiloh) is in both eras
    expect(m.get("era-judges")!.places.has("shiloh")).toBe(true);
    expect(m.get("era-monarchy")!.places.has("shiloh")).toBe(true);
  });

  it("(5) story membership via any scene event's era", () => {
    const kb = eraFixture();
    const g = buildGraph(kb);
    const m = computeEraMembership(kb, g);
    // scene event-monarchy is in the monarchy era only
    expect(m.get("era-monarchy")!.stories.has("rise-of-david")).toBe(true);
    expect(m.get("era-judges")!.stories.has("rise-of-david")).toBe(false);
  });

  it("(6) explicit tag adds a date-less entity and does not duplicate", () => {
    const kb = eraFixture();
    const g = buildGraph(kb);
    const m = computeEraMembership(kb, g);
    // enoch has no events; tag puts him in era-judges
    expect(m.get("era-judges")!.people.has("enoch")).toBe(true);
    // david is tagged era-judges AND computed there via participation → present once (Set)
    expect(m.get("era-judges")!.people.has("david")).toBe(true);
    expect([...m.get("era-judges")!.people].filter((id) => id === "david").length).toBe(1);
  });
});

describe("buildEra", () => {
  it("(7) events ascending by from; prev/next by order; lanes only lane-peoples", () => {
    const kb = eraFixture();
    const g = buildGraph(kb);
    const m = computeEraMembership(kb, g);
    const monarchy = buildEra(kb, g, "era-monarchy", m);

    // member events of monarchy: event-straddle (-1060) then event-monarchy (-1000)
    expect(monarchy.events.map((e) => e.id)).toEqual(["event-straddle", "event-monarchy"]);
    expect(monarchy.events[0].certainty).toBe("attested"); // strongest of straddle's claims

    // prev/next by order
    expect(monarchy.prev).toEqual({ id: "era-judges", title: "The Judges" });
    expect(monarchy.next).toBeUndefined();

    const judges = buildEra(kb, g, "era-judges", m);
    expect(judges.prev).toEqual({ id: "era-exodus", title: "The Exodus" });
    expect(judges.next).toEqual({ id: "era-monarchy", title: "The Monarchy" });

    // lanes: philistines is in cast.peoples but never a lane → excluded
    expect(monarchy.cast.peoples.map((p) => p.id).sort()).toEqual(["israelites", "philistines"]);
    expect(monarchy.lanes.map((l) => l.id)).toEqual(["israelites"]);

    // cast people/places resolved with refs
    expect(monarchy.cast.people.find((p) => p.id === "david")?.name).toBe("David");
    expect(monarchy.cast.places.map((p) => p.id)).toEqual(["shiloh"]);
    // stories
    expect(monarchy.stories).toEqual([
      { id: "rise-of-david", title: "The Rise of David", hook: "A shepherd becomes king." },
    ]);
  });
});

describe("buildSpine", () => {
  it("(8) ordered by order; counts match membership set sizes", () => {
    const kb = eraFixture();
    const g = buildGraph(kb);
    const m = computeEraMembership(kb, g);
    const spine = buildSpine(kb, m);

    expect(spine.map((s) => s.id)).toEqual(["era-exodus", "era-judges", "era-monarchy"]);

    const monarchy = spine.find((s) => s.id === "era-monarchy")!;
    expect(monarchy.counts).toEqual({
      people: m.get("era-monarchy")!.people.size,
      peoples: m.get("era-monarchy")!.peoples.size,
      places: m.get("era-monarchy")!.places.size,
      events: m.get("era-monarchy")!.events.size,
      stories: m.get("era-monarchy")!.stories.size,
    });
    // monarchy has 2 events (straddle, monarchy)
    expect(monarchy.counts.events).toBe(2);
    // exodus is empty
    expect(spine.find((s) => s.id === "era-exodus")!.counts.events).toBe(0);
  });
});

describe("buildProfile eras", () => {
  it("(9) profile.eras sorted by order", () => {
    const kb = eraFixture();
    const g = buildGraph(kb);
    const m = computeEraMembership(kb, g);

    // david is in judges (order 2) via straddle + monarchy (order 3) via both events
    const david = buildProfile(kb, g, "david", m);
    expect(david.eras.map((e) => e.id)).toEqual(["era-judges", "era-monarchy"]);
    expect(david.eras[0]).toEqual({ id: "era-judges", title: "The Judges", dating: "debated" });
  });
});

describe("buildTimeline eras + buildProjections", () => {
  it("timeline carries era registry fields sorted by order", () => {
    const kb = eraFixture();
    const g = buildGraph(kb);
    const t = buildTimeline(kb, g);
    expect(t.eras.map((e) => e.id)).toEqual(["era-exodus", "era-judges", "era-monarchy"]);
    expect(t.eras[2]).toMatchObject({ id: "era-monarchy", from: -1050, to: -900, order: 3 });
  });

  it("buildProjections assembles eras record + spine", () => {
    const kb = eraFixture();
    const g = buildGraph(kb);
    const p = buildProjections(kb, g);
    expect(Object.keys(p.eras).sort()).toEqual(["era-exodus", "era-judges", "era-monarchy"]);
    expect(p.spine.map((s) => s.id)).toEqual(["era-exodus", "era-judges", "era-monarchy"]);
  });

  it("empty eras → empty record + empty spine, no crash", () => {
    const kb = eraFixture();
    kb.eras = new Map();
    const g = buildGraph(kb);
    const p = buildProjections(kb, g);
    expect(p.eras).toEqual({});
    expect(p.spine).toEqual([]);
    expect(buildTimeline(kb, g).eras).toEqual([]);
  });
});
