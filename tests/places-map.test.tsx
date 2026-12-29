// @vitest-environment jsdom
import fs from "node:fs";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PlacesMap } from "@/components/torah/PlacesMap";
import { project } from "@/lib/geo/ancient-world";
import { loadTorah } from "@/lib/torah/load";
import type { Torah } from "@/lib/torah/schema";
import { FIRST, history, holds, LAST, rooms, spanAt, type Shapes } from "@/lib/torah/territories";

const shapes: Shapes = JSON.parse(fs.readFileSync("public/geo/territories.json", "utf8"));
const JERUSALEM = [31.78, 35.23] as const;
let torah: Torah;
beforeAll(async () => { torah = await loadTorah(); });

describe("the drawn shapes", () => {
  it("cover every territory in the content, in order and without overlap", () => {
    expect(Object.keys(shapes)).toEqual(torah.map!.territories.map((t) => t.id));
    for (const [id, spans] of Object.entries(shapes)) {
      expect(spans.length, id).toBeGreaterThan(0);
      spans.forEach(([from, to, rings], i) => {
        expect(from, id).toBeLessThanOrEqual(to);
        expect(from).toBeGreaterThanOrEqual(FIRST);
        expect(to).toBeLessThanOrEqual(LAST);
        if (i > 0) expect(from, id).toBeGreaterThan(spans[i - 1][1]);
        for (const r of rings) expect(r.length % 2 === 0 && r.length >= 6, id).toBe(true);
      });
    }
  });
  it("match the hand-drawn corners in the content", () => {
    for (const t of torah.map!.territories) if (t.drawn) {
      expect(shapes[t.id], t.id).toEqual(t.drawn.map((d) => [d.from, d.to, d.rings.map((r) => r.flatMap(([x, y]) => [Math.round(x * 100), Math.round(y * 100)]))]));
    }
  });
  it("know who held Jerusalem", () => {
    const at = (year: number) => Object.keys(shapes).filter((id) => { const s = spanAt(shapes[id], year); return s && holds(s[2], ...JERUSALEM); });
    expect(at(-1350)).toEqual(expect.arrayContaining(["egypt", "canaanites"]));
    expect(at(-1700)).toEqual(["canaanites"]);
    expect(at(-1100)).toEqual(["israelites"]);
    expect(at(-326)).toEqual(["jews", "macedon"]);
    expect(at(-850)).toContain("judah");
    expect(at(-850)).not.toContain("israel");
    expect(at(-588)).toContain("judah");
    expect(at(-580)).toContain("babylon");
    expect(at(-500)).toContain("persia");
    expect(at(-100)).toContain("judea");
    expect(at(30)).toContain("rome");
    expect(at(640)).toContain("caliphate");
    const all = history(shapes, ...JERUSALEM);
    expect(all.map((h) => h.from)).toEqual(all.map((h) => h.from).sort((a, b) => a - b));
  });
});

describe("holds and rooms", () => {
  const ring = [[0, 0, 1000, 0, 1000, 1000, 0, 1000], [400, 400, 600, 400, 600, 600, 400, 600]];
  it("counts a hole as outside", () => {
    expect(holds(ring, 2, 2)).toBe(true);
    expect(holds(ring, 5, 5)).toBe(false);
    expect(holds(ring, 12, 5)).toBe(false);
  });
  it("puts a name inside its land and the window", () => {
    const land = spanAt(shapes.egypt, -1350)![2];
    const view = { x: 0, y: 0, w: 1782, h: 1020 };
    const [best] = rooms(land, view);
    const [o, i] = [project(0, 0), project(1, 1)];
    expect(holds(land, (best.y - o.y) / (i.y - o.y), (best.x - o.x) / (i.x - o.x))).toBe(true);
  });
});

describe("the map", () => {
  beforeEach(() => { vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => shapes }))); window.location.hash = ""; });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
  const show = () => render(<PlacesMap territories={torah.map!.territories} moments={torah.map!.moments} sources={{}} titles={{}}
    places={[{ name: "Jerusalem", lat: 31.78, lng: 35.23, href: "/places/jerusalem", stories: [{ id: "x", title: "A story", from: -900, to: -800 }] }]} />);

  it("moves through time by moment and by slider", async () => {
    show();
    await screen.findByRole("img", { name: /850 BCE.*Kingdom of Judah/ });
    fireEvent.click(screen.getByRole("button", { name: "Alexander" }));
    expect(screen.getByRole("img", { name: /325 BCE.*Alexander’s empire/ })).toBeTruthy();
    fireEvent.change(screen.getByRole("slider", { name: "Year" }), { target: { value: "0" } });
    expect(screen.getByText("On the map in 1 CE")).toBeTruthy();
    expect(screen.getByRole("img", { name: /1 CE.*Rome/ })).toBeTruthy();
  });
  it("says who a people is, and shows a story in its time", async () => {
    show();
    const row = await screen.findByRole("button", { name: /Kingdom of Judah/ });
    fireEvent.click(row);
    expect(within(row.closest("li")!).getByText(/ruled by David’s family/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "A story" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Alexander" }));
    expect(screen.queryByRole("link", { name: "A story" })).toBeNull();
  });
  it("opens at the land in the address", async () => {
    window.location.hash = "#who=mitanni";
    show();
    await screen.findByRole("img", { name: /Mitanni/ });
  });
  it("says so when the shapes cannot load", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 500 })));
    show();
    await screen.findByText(/could not load/);
  });
});
