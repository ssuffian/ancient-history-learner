import { beforeAll, describe, expect, it } from "vitest";
import { ancestors, buildChart, layout, LANE, lineBetween, place, SEAM, southern, xOf, type Chart, type Spot } from "@/lib/torah/chart";
import { loadTorah } from "@/lib/torah/load";
import type { Clue, Torah } from "@/lib/torah/schema";

let torah: Torah, chart: Chart;
const one = (id: string) => chart.people.find((p) => p.id === id)!;
beforeAll(async () => {
  torah = await loadTorah();
  chart = buildChart(torah.people, torah.timeline!, new Set(["jesus"]), 2026);
});

const node = (id: string, father?: string, partners: string[] = []) => ({ id, name: id, father, partners });
const text = (year: number): Spot => ({ count: "text", year });
const put = (people: ReturnType<typeof node>[], known: Record<string, Spot>, clues: Clue[] = [], adults: Record<string, Spot> = {}) =>
  place(people, new Map(Object.entries(known)), clues, new Map(Object.entries(adults)));

describe("placing people with no dates", () => {
  it("spaces them evenly between two placed relatives", () => {
    const at = put([node("a"), node("b", "a"), node("c", "b"), node("d", "c")], { a: text(0), d: text(90) });
    expect([at.get("b")!.year, at.get("c")!.year]).toEqual([30, 60]);
    expect(at.get("b")!.why).toContain("spaced evenly");
  });
  it("counts one generation when only one relative has a place", () => {
    const at = put([node("a"), node("b", "a"), node("c", "b"), node("d", "c")], { b: text(100) });
    expect([at.get("a")!.year, at.get("c")!.year, at.get("d")!.year]).toEqual([70, 130, 160]);
  });
  it("puts a brother beside a dated brother, and a partner beside a partner", () => {
    const at = put([node("a"), node("b", "a"), node("c", "a"), node("w", undefined, ["b"])], { a: text(0), b: text(40) });
    expect([at.get("c")!.year, at.get("w")!.year]).toEqual([40, 40]);
  });
  it("follows a clue before any other rule", () => {
    const at = put([node("a"), node("b", "a"), node("c", "a")], { a: text(0), b: text(40) }, [{ id: "c", before: "b", why: "First." }]);
    expect(at.get("c")).toEqual({ count: "text", year: 20, why: "First." });
  });
  it("starts 30 years before a year in which someone was grown up", () =>
    expect(put([node("a")], {}, [], { a: { count: "history", year: -520 } }).get("a")!.year).toBe(-550));
  it("never spaces people across the two counts", () => {
    const at = put([node("a"), node("b", "a"), node("c", "b")], { a: text(2900), c: { count: "history", year: -900 } });
    expect(at.get("b")!.why).toContain("one generation");
  });
  it("leaves out nobody, and never moves a known date", () => {
    expect(chart.people).toHaveLength(torah.people.length + torah.timeline!.people.length);
    for (const p of torah.people) if (p.born !== undefined) expect(one(p.id)).toMatchObject({ from: p.born, guess: undefined });
  });
  it("says why for every guess, and puts no child before a parent", () => {
    for (const p of chart.people) {
      const dated = torah.people.find((x) => x.id === p.id)?.born !== undefined || torah.timeline!.dates.some((d) => d.id === p.id) || torah.timeline!.people.find((x) => x.id === p.id)?.from !== undefined;
      expect(Boolean(p.guess), p.id).toBe(!dated);
      // Queen Athaliah’s bar is her reign, which came after her son’s.
      for (const x of [p.father, p.mother]) if (x && x !== "athaliah") expect(xOf({ count: one(x).count, year: one(x).from }), `${x} > ${p.id}`).toBeLessThan(xOf({ count: p.count, year: p.from }));
    }
  });
});

describe("the two counts", () => {
  it("share a scroll, with a strip between them, and one pixel a year on each side", () => {
    expect(xOf(text(100)) - xOf(text(0))).toBe(100);
    expect(xOf({ count: "history", year: 632 }) - xOf({ count: "history", year: 570 })).toBe(62);
    expect(xOf({ count: "history", year: -970 }) - xOf(text(2924))).toBeGreaterThanOrEqual(SEAM);
  });
  it("change between David and Solomon", () => {
    expect(one("david")).toMatchObject({ count: "text", from: 2854, to: 2924 });
    expect(one("solomon")).toMatchObject({ count: "history", from: -970 });
    expect(chart.people.filter((p) => p.count === "history" && p.from < -1000)).toEqual([]);
  });
});

describe("the main lines", () => {
  it("run from Adam to David, Jesus, Muhammad and today", () => {
    for (const id of ["david", "jesus", "muhammad", "abdullah-ii", "rahim-aga-khan", "daniel-ben-hisdai"]) expect(ancestors(chart, id), id).toContain("adam");
  });
  it("counts 21 steps from Adnan to Muhammad", () => expect(lineBetween(chart.people, "adnan", "muhammad")).toHaveLength(22));
  it("never joins Ishmael to Adnan except through the gap", () => {
    expect(one("adnan").father).toBeUndefined();
    expect(lineBetween(chart.people, "ishmael", "muhammad")).toEqual([]);
    expect(lineBetween(chart.people, "ishmael", "muhammad", chart.gaps).slice(0, 2)).toEqual(["ishmael", "adnan"]);
  });
  it("gives every gap a source, and lists as many names as it says", () => {
    for (const g of chart.gaps) {
      expect(g.cites.length, g.id).toBeGreaterThan(0);
      for (const l of g.lists) expect(l.name).toContain(` ${l.names.length} names`);
    }
  });
  it("puts Muhammad’s family on Ishmael’s side and David’s on the other", () => {
    const south = southern(chart);
    for (const id of ["adnan", "khadija", "ali", "abdullah-ii"]) expect(south, id).toContain(id);
    for (const id of ["hagar", "isaac", "david", "jesus", "huna-exilarch"]) expect(south, id).not.toContain(id);
  });
});

describe("the layout", () => {
  const plans = () => [layout(chart, new Set(chart.main)), layout(chart, new Set(chart.people.map((p) => p.id)))];
  it("never lets two bars, names or gaps overlap", () => {
    for (const plan of plans()) {
      const boxes = [...plan.bars.map((b) => ({ id: b.id, x: b.x, end: b.room, lane: b.lane })), ...plan.gaps];
      for (const a of boxes) for (const b of boxes) if (a !== b && a.lane === b.lane) expect(a.end <= b.x || b.end <= a.x, `${a.id} and ${b.id}`).toBe(true);
    }
  });
  it("draws a line to every shown child, from the parent’s row to the child’s", () => {
    const plan = plans()[0], at = new Map(plan.bars.map((b) => [b.id, b]));
    const y = (id: string) => at.get(id)!.lane * LANE + LANE / 2;
    for (const p of chart.people) if (at.has(p.id) && p.father && at.has(p.father)) {
      const l = plan.links.find((x) => x.id === `${p.father}>${p.id}`)!;
      expect(l.d, l.id).toMatch(new RegExp(` ${y(p.father)}H[\\d.]+V${y(p.id)}H${at.get(p.id)!.x}$`));
    }
    expect(plan.links.find((l) => l.id === "joseph-of-nazareth>jesus")!.kind).toBe("raised");
    expect(plan.links.find((l) => l.id === "khadija=muhammad")!.kind).toBe("partner");
  });
  it("draws the Ishmael gap as a broken line, never a solid one", () => {
    const plan = plans()[0];
    expect(plan.gaps.map((g) => g.id)).toContain("ishmael-adnan");
    expect(plan.links.filter((l) => l.to === "adnan").map((l) => l.kind)).toEqual(["gap"]);
  });
  it("shows only who it is asked to, and starts with relatives hidden", () => {
    const [few, all] = plans();
    expect(few.bars).toHaveLength(chart.main.length);
    expect(all.bars).toHaveLength(chart.people.length);
    expect(chart.main).not.toContain("esau");
  });
});
