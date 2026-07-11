import { describe, it, expect } from "vitest";
import path from "node:path";
import { loadKnowledgeBase } from "@/lib/content";
import type { KnowledgeBase, LoadedEntity, LoadedStory, LoadedEra } from "@/lib/content";
import { lintKnowledgeBase } from "@/lib/linter";
import type { Agent, Claim, Entity, Era, Framework, Source, Story } from "@/lib/schema";

const VALID = path.join(__dirname, "fixtures/valid");
const INVALID = path.join(__dirname, "fixtures/invalid");

// ---- in-memory KB builders (for the referential-integrity rules) ----
function kbFrom(opts: {
  entities?: Entity[];
  agents?: Agent[];
  frameworks?: Framework[];
  sources?: Source[];
  stories?: Story[];
  eras?: Era[];
}): KnowledgeBase {
  const loaded: LoadedEntity[] = (opts.entities ?? []).map((entity) => ({
    entity,
    body: "",
    filePath: `${entity.id}.mdx`, // basename === id so the filename rule passes
  }));
  const loadedStories: LoadedStory[] = (opts.stories ?? []).map((story) => ({
    story,
    body: "",
    filePath: `${story.id}.mdx`, // basename === id so the filename rule passes
  }));
  const loadedEras: LoadedEra[] = (opts.eras ?? []).map((era) => ({
    era,
    body: "",
    filePath: `${era.id}.mdx`, // basename === id so the filename rule passes
  }));
  return {
    entities: new Map(loaded.map((le) => [le.entity.id, le])),
    sources: new Map((opts.sources ?? []).map((s) => [s.id, s])),
    agents: new Map((opts.agents ?? []).map((a) => [a.id, a])),
    frameworks: new Map((opts.frameworks ?? []).map((f) => [f.id, f])),
    stories: new Map(loadedStories.map((ls) => [ls.story.id, ls])),
    eras: new Map(loadedEras.map((le) => [le.era.id, le])),
  };
}

function era(over: Partial<Era> & { id: string }): Era {
  return {
    type: "era",
    title: "T",
    hook: "H",
    from: -1000,
    to: -900,
    dating: "traditional",
    order: 1,
    ...over,
  };
}

function claim(over: Partial<Claim> = {}): Claim {
  return {
    statement: "a statement",
    provenance: "biblical",
    certainty: "textual",
    citations: [],
    relatedClaims: [],
    ...over,
  };
}

function person(id: string, claims: Claim[] = [], over: Partial<Entity> = {}): Entity {
  return {
    type: "person",
    id,
    name: id,
    aka: [],
    summary: "s",
    claims,
    relationships: [],
    traditions: [],
    externalIds: { wikidata: "Q1" },
    eras: [],
    ...over,
  } as Entity;
}

function event(id: string): Entity {
  return {
    type: "event",
    id,
    name: id,
    aka: [],
    summary: "s",
    claims: [],
    relationships: [],
    lane: "israelites",
    participants: [],
    date: { default: { from: -1000, to: -900 } },
    eras: [],
  };
}

function story(over: Partial<Story> & { id: string }): Story {
  return { type: "story", title: "T", hook: "H", cast: [], scenes: [], ...over };
}

const errors = (kb: KnowledgeBase) =>
  lintKnowledgeBase(kb).filter((i) => i.level === "error");
const warnings = (kb: KnowledgeBase) =>
  lintKnowledgeBase(kb).filter((i) => i.level === "warning");

describe("lintKnowledgeBase", () => {
  it("passes the valid fixture with no errors", async () => {
    const issues = lintKnowledgeBase(await loadKnowledgeBase(VALID));
    expect(issues.filter((i) => i.level === "error")).toEqual([]);
  });

  it("flags an id that does not match its filename", async () => {
    const issues = lintKnowledgeBase(await loadKnowledgeBase(INVALID));
    expect(issues.some((i) => i.level === "error" && /filename/.test(i.message))).toBe(true);
  });

  it("errors on a claim missing an id", () => {
    const kb = kbFrom({ entities: [person("p", [claim({ assertedBy: "biblical" })])] });
    expect(errors(kb).some((i) => /claim missing id/.test(i.message))).toBe(true);
  });

  it("errors on two claims sharing an id", () => {
    const kb = kbFrom({
      entities: [
        person("p", [claim({ id: "dup", assertedBy: "biblical" })]),
        person("q", [claim({ id: "dup", assertedBy: "biblical" })]),
      ],
    });
    const dup = errors(kb).filter((i) => /duplicate claim id "dup"/.test(i.message));
    expect(dup.length).toBe(1);
  });

  it("errors on a claim missing assertedBy", () => {
    const kb = kbFrom({ entities: [person("p", [claim({ id: "c1" })])] });
    expect(errors(kb).some((i) => /claim "c1" missing assertedBy/.test(i.message))).toBe(true);
  });

  it("errors on an unresolved scholar and passes when the agent exists", () => {
    const missing = kbFrom({
      entities: [person("p", [claim({ id: "c1", assertedBy: "scholar:nobody" })])],
    });
    expect(
      errors(missing).some((i) => /assertedBy "scholar:nobody" not found/.test(i.message)),
    ).toBe(true);

    const present = kbFrom({
      entities: [person("p", [claim({ id: "c1", assertedBy: "scholar:somebody" })])],
      agents: [{ id: "somebody", type: "scholar", name: "Somebody" }],
    });
    expect(
      errors(present).some((i) => /assertedBy "scholar:somebody" not found/.test(i.message)),
    ).toBe(false);
  });

  it("errors on a claim framework that is not registered", () => {
    const kb = kbFrom({
      entities: [person("p", [claim({ id: "c1", assertedBy: "biblical", framework: "ghost" })])],
    });
    expect(errors(kb).some((i) => /claim "c1" framework "ghost" not found/.test(i.message))).toBe(true);
  });

  it("errors on an event byFramework key that is not registered", () => {
    const event: Entity = {
      type: "event",
      id: "e1",
      name: "E1",
      aka: [],
      summary: "s",
      claims: [],
      relationships: [],
      lane: "lane1",
      participants: [],
      date: {
        default: { from: -1000, to: -900 },
        byFramework: { ghost: { from: -1000, to: -900 } },
      },
      eras: [],
    };
    const kb = kbFrom({ entities: [event, person("lane1")] });
    expect(errors(kb).some((i) => /event "e1" byFramework key "ghost" not found/.test(i.message))).toBe(true);
  });

  it("warns (does not error) when a place has no externalIds", () => {
    const place: Entity = {
      type: "place",
      id: "pl",
      name: "Place",
      aka: [],
      summary: "s",
      claims: [],
      relationships: [],
      eras: [],
    };
    const kb = kbFrom({ entities: [place] });
    const issues = lintKnowledgeBase(kb);
    expect(issues.some((i) => i.level === "warning" && /has no externalIds/.test(i.message))).toBe(true);
    expect(issues.filter((i) => i.level === "error")).toEqual([]);
  });

  it("passes a well-formed story with no story errors", () => {
    const kb = kbFrom({
      entities: [person("david"), person("saul"), event("anointing")],
      stories: [
        story({
          id: "s1",
          cast: [
            { entity: "david", role: "hero" },
            { entity: "saul", role: "rival" },
          ],
          scenes: ["anointing"],
        }),
      ],
    });
    expect(errors(kb).filter((i) => i.entity === "s1")).toEqual([]);
    expect(warnings(kb).some((i) => /is thin/.test(i.message))).toBe(false);
  });

  it("errors on a story cast entity that does not resolve", () => {
    const kb = kbFrom({
      entities: [person("david"), event("anointing")],
      stories: [
        story({
          id: "s1",
          cast: [
            { entity: "david", role: "hero" },
            { entity: "ghost", role: "phantom" },
          ],
          scenes: ["anointing"],
        }),
      ],
    });
    expect(errors(kb).some((i) => /story cast entity "ghost" not found/.test(i.message))).toBe(true);
  });

  it("errors on a story scene that points at a non-event entity", () => {
    const kb = kbFrom({
      entities: [person("david"), person("saul")],
      stories: [
        story({
          id: "s1",
          cast: [
            { entity: "david", role: "hero" },
            { entity: "saul", role: "rival" },
          ],
          scenes: ["saul"],
        }),
      ],
    });
    expect(errors(kb).some((i) => /story scene "saul" is not an event/.test(i.message))).toBe(true);
  });

  it("errors on a story scene that does not resolve", () => {
    const kb = kbFrom({
      entities: [person("david"), person("saul")],
      stories: [
        story({
          id: "s1",
          cast: [
            { entity: "david", role: "hero" },
            { entity: "saul", role: "rival" },
          ],
          scenes: ["nowhere"],
        }),
      ],
    });
    expect(errors(kb).some((i) => /story scene "nowhere" not found/.test(i.message))).toBe(true);
  });

  it("warns on a thin story (fewer than 2 cast members)", () => {
    const kb = kbFrom({
      entities: [person("david"), event("anointing")],
      stories: [
        story({ id: "s1", cast: [{ entity: "david", role: "hero" }], scenes: ["anointing"] }),
      ],
    });
    expect(warnings(kb).some((i) => i.entity === "s1" && /is thin/.test(i.message))).toBe(true);
    expect(errors(kb).filter((i) => i.entity === "s1")).toEqual([]);
  });

  it("errors on a story id that does not match its filename", () => {
    const kb = kbFrom({ entities: [], stories: [] });
    kb.stories.set("s1", {
      story: story({
        id: "s1",
        cast: [
          { entity: "david", role: "hero" },
          { entity: "saul", role: "rival" },
        ],
        scenes: [],
      }),
      body: "",
      filePath: "different-name.mdx",
    });
    expect(errors(kb).some((i) => /story id "s1" does not match filename "different-name"/.test(i.message))).toBe(true);
  });

  it("lints a place modernIdentification claim (missing assertedBy errors)", () => {
    const place: Entity = {
      type: "place",
      id: "pl",
      name: "Place",
      aka: [],
      summary: "s",
      claims: [],
      relationships: [],
      externalIds: { wikidata: "Q1" },
      eras: [],
      modernIdentification: claim({ id: "pl-modern" }), // no assertedBy
    };
    const kb = kbFrom({ entities: [place] });
    expect(errors(kb).some((i) => /claim "pl-modern" missing assertedBy/.test(i.message))).toBe(true);
  });

  // ---- kinship + deity ----
  it("warns (does not error) when kinship is set on a non-descent relationship", () => {
    const p = person("p", [], {
      relationships: [{ to: "q", type: "marriage", kinship: "father", claims: [] }],
    });
    const kb = kbFrom({ entities: [p, person("q")] });
    expect(warnings(kb).some((i) => i.entity === "p" && /kinship/.test(i.message))).toBe(true);
    expect(errors(kb).some((i) => /kinship/.test(i.message))).toBe(false);
  });

  it("does not warn when kinship is set on a descent relationship", () => {
    const p = person("p", [], {
      relationships: [{ to: "q", type: "descent", kinship: "father", claims: [] }],
    });
    const kb = kbFrom({ entities: [p, person("q")] });
    expect(warnings(kb).some((i) => /kinship/.test(i.message))).toBe(false);
  });

  it("errors on a deity with a dangling relationship target", () => {
    const deity: Entity = {
      type: "deity",
      id: "baal",
      name: "Baal",
      aka: [],
      summary: "A Canaanite storm god.",
      claims: [],
      relationships: [{ to: "ghost", type: "conflict", claims: [] }],
      eras: [],
      pantheon: "Canaanite",
    };
    const kb = kbFrom({ entities: [deity] });
    expect(errors(kb).some((i) => /relationship target "ghost" not found/.test(i.message))).toBe(true);
  });

  // ---- eras (spine) ----
  it("passes a well-formed set of eras with no era errors", () => {
    const kb = kbFrom({
      eras: [
        era({ id: "judges", from: -1200, to: -1020, order: 1 }),
        era({ id: "united-monarchy", from: -1020, to: -930, order: 2 }),
      ],
    });
    expect(errors(kb).filter((i) => i.entity === "judges" || i.entity === "united-monarchy")).toEqual([]);
    expect(warnings(kb).some((i) => /overlap/.test(i.message))).toBe(false);
  });

  it("errors on an era id that does not match its filename", () => {
    const kb = kbFrom({ eras: [] });
    kb.eras.set("judges", {
      era: era({ id: "judges" }),
      body: "",
      filePath: "different-name.mdx",
    });
    expect(errors(kb).some((i) => /era id "judges" does not match filename "different-name"/.test(i.message))).toBe(true);
  });

  it("errors on two eras sharing an order value", () => {
    const kb = kbFrom({
      eras: [
        era({ id: "judges", from: -1200, to: -1020, order: 1 }),
        era({ id: "united-monarchy", from: -1020, to: -930, order: 1 }),
      ],
    });
    expect(errors(kb).some((i) => /duplicate era order 1/.test(i.message))).toBe(true);
  });

  it("errors on an era byFramework key that is not registered", () => {
    const kb = kbFrom({
      eras: [era({ id: "judges", byFramework: { ghost: { from: -1200, to: -1020 } } })],
    });
    expect(errors(kb).some((i) => /era "judges" byFramework key "ghost" not found/.test(i.message))).toBe(true);
  });

  it("errors on an entity eras override tag that does not resolve", () => {
    const kb = kbFrom({
      entities: [person("gideon", [], { eras: ["ghost-era"] })],
      eras: [era({ id: "judges" })],
    });
    expect(errors(kb).some((i) => /entity "gideon" era tag "ghost-era" not found/.test(i.message))).toBe(true);
  });

  it("passes when an entity eras override tag resolves to a loaded era", () => {
    const kb = kbFrom({
      entities: [person("gideon", [], { eras: ["judges"] })],
      eras: [era({ id: "judges" })],
    });
    expect(errors(kb).some((i) => /era tag/.test(i.message))).toBe(false);
  });

  it("warns on two eras whose default ranges overlap by more than 50% of the smaller", () => {
    const kb = kbFrom({
      eras: [
        era({ id: "big", from: -1200, to: -1000, order: 1 }),   // span 200
        era({ id: "small", from: -1150, to: -1050, order: 2 }),  // span 100, fully inside big
      ],
    });
    expect(warnings(kb).some((i) => /overlap/.test(i.message))).toBe(true);
    expect(errors(kb).filter((i) => i.entity === "big" || i.entity === "small")).toEqual([]);
  });

  it("does not warn on adjacent eras that touch only at their boundary", () => {
    const kb = kbFrom({
      eras: [
        era({ id: "a", from: -1200, to: -1020, order: 1 }),
        era({ id: "b", from: -1020, to: -930, order: 2 }),
      ],
    });
    expect(warnings(kb).some((i) => /overlap/.test(i.message))).toBe(false);
  });
});
