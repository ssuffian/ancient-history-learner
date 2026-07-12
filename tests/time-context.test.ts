import { describe, it, expect } from "vitest";
import path from "node:path";
import type {
  KnowledgeBase,
  LoadedEntity,
  LoadedEra,
} from "@/lib/content";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { timeContext } from "@/lib/projections/time-context";
import type { Entity, Era } from "@/lib/schema";

/**
 * In-memory fixture carrying the four FIXED anchors by their real corpus ids
 * (era egypt-and-exodus + events fall-of-jerusalem-586 / maccabean-revolt /
 * crucifixion-of-jesus), plus a set of test people whose spans come from event
 * participation. This lets the pure anchor math be asserted deterministically
 * without depending on the shifting corpus.
 */
function anchorFixture(): KnowledgeBase {
  const israelites: Entity = {
    type: "people", id: "israelites", name: "Israelites", aka: [],
    summary: "Lane people.", claims: [], relationships: [], eras: [],
  };

  const mkPerson = (
    id: string,
    name: string,
    prominence: number | undefined,
    relationships: Entity["relationships"] = [],
  ): Entity => ({
    type: "person", id, name, aka: [], summary: `${name}.`, traditions: [],
    prominence, relationships, claims: [], eras: [],
  });

  // The subject: a single event fixes its span at [-400, -400].
  const tester = mkPerson("tester", "Tester", 2, [
    { to: "brother", type: "descent", kinship: "sibling", claims: [] },
  ]);
  // A contemporary overlapping the subject, high prominence.
  const allyA = mkPerson("ally-a", "Ally A", 5);
  // A weaker contemporary, also overlapping.
  const allyB = mkPerson("ally-b", "Ally B", 3);
  // Immediate family (sibling): overlaps but MUST be excluded from contemporaries.
  const brother = mkPerson("brother", "Brother", 5);
  // A person whose only event is far away → no overlap with the subject.
  const distant = mkPerson("distant", "Distant", 5);
  // A dateless, untagged person → timeContext must be null.
  const ghost = mkPerson("ghost", "Ghost", 5);
  // Sits ~2 years from the fall of Jerusalem anchor → "around" (rounds to 0).
  const nearFall = mkPerson("near-fall", "Near Fall", 1);

  const mkEvent = (
    id: string,
    name: string,
    from: number,
    to: number,
    participants: string[],
  ): Entity => ({
    type: "event", id, name, aka: [], summary: `${name}.`,
    date: { default: { from, to } }, lane: "israelites", participants,
    relationships: [], claims: [], eras: [],
  });

  const entities = new Map<string, LoadedEntity>();
  const add = (e: Entity): void => {
    entities.set(e.id, { entity: e, body: `Body of ${e.name}.`, filePath: `${e.id}.mdx` });
  };
  for (const e of [israelites, tester, allyA, allyB, brother, distant, ghost, nearFall]) add(e);
  // Anchor events (real corpus ids + real-ish dates).
  add(mkEvent("fall-of-jerusalem-586", "Fall of Jerusalem", -588, -586, ["near-fall"]));
  add(mkEvent("maccabean-revolt", "The Maccabean Revolt", -167, -160, []));
  add(mkEvent("crucifixion-of-jesus", "Crucifixion of Jesus", 30, 33, []));
  // The subject's dating event: tester + the contemporaries + the excluded brother.
  add(mkEvent("test-event", "Test Event", -400, -400, [
    "tester", "ally-a", "ally-b", "brother",
  ]));
  // Distant's only event — no overlap with the subject's -400.
  add(mkEvent("distant-event", "Distant Event", 30, 33, ["distant"]));

  const eras = new Map<string, LoadedEra>();
  const mkEra = (era: Era): void => {
    eras.set(era.id, { era, body: `Body of ${era.title}.`, filePath: `${era.id}.mdx` });
  };
  // The Exodus anchor era.
  mkEra({
    type: "era", id: "egypt-and-exodus", title: "Egypt & Exodus", hook: "Out of Egypt.",
    from: -1600, to: -1250, dating: "traditional", order: 1,
  });
  // An era that contains the subject's -400 span, so `era` resolves.
  mkEra({
    type: "era", id: "exile", title: "Exile", hook: "By the rivers of Babylon.",
    from: -600, to: -300, dating: "anchored", order: 2,
  });

  return {
    entities,
    sources: new Map(),
    agents: new Map(),
    frameworks: new Map(),
    stories: new Map(),
    eras,
  };
}

describe("timeContext — anchor math", () => {
  it("computes before/after deltas rounded to the nearest decade", () => {
    const kb = anchorFixture();
    const g = buildGraph(kb);
    const ctx = timeContext(kb, g, "tester");
    expect(ctx).not.toBeNull();

    const byId = Object.fromEntries((ctx!.anchors).map((a) => [a.id, a]));
    // Fall of Jerusalem anchor midpoint = round((-588 + -586)/2) = -587.
    // -400 - (-587) = 187 → AFTER, rounded to 190.
    const fall = byId["fall-of-jerusalem-586"];
    expect(fall.direction).toBe("after");
    expect(fall.years).toBe(190);
    expect(fall.deltaText).toBe("~190 years after the fall of Jerusalem");

    // Maccabean anchor midpoint = round((-167 + -160)/2) = -163.
    // -400 - (-163) = -237 → BEFORE, rounded to 240.
    const macc = byId["maccabean-revolt"];
    expect(macc.direction).toBe("before");
    expect(macc.years).toBe(240);
    expect(macc.deltaText).toBe("~240 years before the Maccabean revolt");
  });

  it("picks exactly the 2 NEAREST non-self anchors", () => {
    const kb = anchorFixture();
    const g = buildGraph(kb);
    const ctx = timeContext(kb, g, "tester")!;
    // From -400: fall (187) and maccabean (237) are nearest; Jesus (432) and the
    // Exodus (1025) are farther and must be dropped.
    expect(ctx.anchors.map((a) => a.id)).toEqual([
      "fall-of-jerusalem-586",
      "maccabean-revolt",
    ]);
  });

  it("reads 'around the time of' when within half a decade of an anchor", () => {
    const kb = anchorFixture();
    const g = buildGraph(kb);
    // near-fall's span is [-588,-586] (via the fall event) → midpoint -587,
    // exactly the anchor; but the fall anchor is not self (it is an event), so
    // it registers as ~0 → "around".
    const ctx = timeContext(kb, g, "near-fall")!;
    const fall = ctx.anchors.find((a) => a.id === "fall-of-jerusalem-586")!;
    expect(fall.direction).toBe("around");
    expect(fall.years).toBe(0);
    expect(fall.deltaText).toBe("around the time of the fall of Jerusalem");
  });

  it("excludes the entity itself from its own anchors", () => {
    const kb = anchorFixture();
    const g = buildGraph(kb);
    // On the crucifixion event, the Jesus anchor is self → dropped.
    const ctx = timeContext(kb, g, "crucifixion-of-jesus")!;
    expect(ctx.anchors.map((a) => a.id)).not.toContain("crucifixion-of-jesus");
  });
});

describe("timeContext — span, era, contemporaries", () => {
  it("returns null when the entity has no resolvable dates", () => {
    const kb = anchorFixture();
    const g = buildGraph(kb);
    expect(timeContext(kb, g, "ghost")).toBeNull();
  });

  it("resolves span + midpoint from event participation", () => {
    const kb = anchorFixture();
    const g = buildGraph(kb);
    const ctx = timeContext(kb, g, "tester")!;
    expect(ctx.span).toEqual({ from: -400, to: -400 });
    expect(ctx.midpoint).toBe(-400);
  });

  it("resolves the primary era by lowest order", () => {
    const kb = anchorFixture();
    const g = buildGraph(kb);
    const ctx = timeContext(kb, g, "tester")!;
    expect(ctx.era?.id).toBe("exile");
  });

  it("ranks overlapping persons by importance, excluding self and family", () => {
    const kb = anchorFixture();
    const g = buildGraph(kb);
    const ctx = timeContext(kb, g, "tester")!;
    const ids = ctx.contemporaries.map((c) => c.id);
    expect(ids).toContain("ally-a");
    expect(ids).toContain("ally-b");
    // brother overlaps and is high-importance but is immediate family → excluded.
    expect(ids).not.toContain("brother");
    // distant does not overlap → excluded.
    expect(ids).not.toContain("distant");
    // self never appears.
    expect(ids).not.toContain("tester");
    // ally-a (prominence 5) ranks ahead of ally-b (prominence 3).
    expect(ids.indexOf("ally-a")).toBeLessThan(ids.indexOf("ally-b"));
  });
});

describe("timeContext — corpus: Judah Maccabee ↔ Jesus", () => {
  it("Judah Maccabee's context names Jesus with a 'before Jesus' delta", async () => {
    const kb = await loadKnowledgeBase(path.join(process.cwd()));
    const g = buildGraph(kb);
    const ctx = timeContext(kb, g, "judah-maccabee");
    expect(ctx).not.toBeNull();
    const jesus = ctx!.anchors.find((a) => a.id === "crucifixion-of-jesus");
    // This is the review bug: the reader must be told how long before Jesus
    // Judah lived. The anchor must be present, on the "before" side, in years.
    expect(jesus).toBeDefined();
    expect(jesus!.direction).toBe("before");
    // Anchored to the traditional BIRTH year (-4), not the crucifixion: "before
    // Jesus" must mean before his lifetime. Judah's midpoint (-163) puts the
    // rounded delta at ~160 — assert the magnitude so a regression to
    // crucifixion-anchored math (~200) fails loudly.
    expect(jesus!.years).toBeGreaterThanOrEqual(140);
    expect(jesus!.years).toBeLessThanOrEqual(180);
    expect(jesus!.deltaText).toMatch(/^~\d+ years before Jesus$/);
  });
});
