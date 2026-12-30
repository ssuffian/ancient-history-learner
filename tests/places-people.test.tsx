// @vitest-environment jsdom
import fs from "node:fs";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PlacesMap } from "@/components/torah/PlacesMap";
import { getEntries, peoplesAbout, type PeopleAbout } from "@/lib/find/build";
import { project } from "@/lib/geo/ancient-world";
import { find } from "@/lib/find/match";
import type { Entry } from "@/lib/find/types";
import { torahPageData } from "@/lib/torah/page-data";

const shapes = JSON.parse(fs.readFileSync("public/geo/territories.json", "utf8"));
let torah: Awaited<ReturnType<typeof torahPageData>>["torah"];
let entries: Entry[];
let about: Record<string, PeopleAbout>;
beforeAll(async () => { ({ torah } = await torahPageData()); entries = await getEntries(); about = peoplesAbout(torah, entries); });

describe("the people on the places map", () => {
  beforeEach(() => { vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => shapes }))); window.location.hash = ""; });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
  const titles = () => Object.fromEntries(torah.map!.territories.flatMap((t) => t.stories).map((s) => [s, s]));
  const show = () => render(<PlacesMap territories={torah.map!.territories} moments={torah.map!.moments} sources={{}} titles={titles()} places={[]} about={about} />);

  it("explains every one, with sources and at least one card", () => {
    for (const t of torah.map!.territories) {
      expect(about[t.id].parts.length, t.id).toBeGreaterThanOrEqual(2);
      expect(about[t.id].cards.length, t.id).toBeGreaterThan(0);
      for (const p of about[t.id].parts) expect(p.cites.length, `${t.id}: ${p.title}`).toBeGreaterThan(0);
      expect(new Set(about[t.id].cards.map((c) => c.name)).size, t.id).toBe(about[t.id].cards.length);
    }
  });
  it("refuses a card that is not there", () => {
    expect(() => peoplesAbout({ ...torah, peoples: [{ ...torah.peoples![0], see: ["Nobody at all"] }] }, entries)).toThrow(/Nobody at all/);
  });
  it("opens from the list beside the map, with cards in place", async () => {
    show();
    fireEvent.click(await screen.findByRole("button", { name: /^Moab/ }));
    fireEvent.click(screen.getByRole("button", { name: "Read more: Moab" }));
    const box = within(screen.getByRole("dialog", { name: "Moab" }));
    expect(box.getByRole("heading", { name: "In the stories" })).toBeTruthy();
    expect(box.getByText("Ruth and Naomi").closest("details")!.textContent).toMatch(/Moab/);
    expect(box.getByRole("link", { name: /related to Israel/ }).getAttribute("href")).toBe("/neighbors#moabites");
  });
  it("says at a tapped spot who lived there, and why the dates are what they are", async () => {
    const { container } = show();
    await screen.findByRole("img", { name: /850 BCE.*Arabs/ });
    const svg = container.querySelector("svg[role=img]")!;
    const [, , w, h] = svg.getAttribute("viewBox")!.split(" ").map(Number);
    const [x, y] = svg.getAttribute("viewBox")!.split(" ").map(Number);
    const at = project(29, 39);
    svg.parentElement!.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 560 }) as DOMRect;
    const spot = { button: 0, pointerId: 1, clientX: ((at.x - x) / w) * 800, clientY: ((at.y - y) / h) * 560 };
    fireEvent.pointerDown(svg, spot);
    fireEvent.pointerUp(svg, spot);
    expect(screen.getByRole("heading", { name: "Who lived here?" })).toBeTruthy();
    expect(screen.getByText(/Gindibu the Arab/)).toBeTruthy();
    expect(screen.getByText(/when they are first written about/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Read more: Arabs" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Muslim caliphate.*still here when the map ends/ })).toBeTruthy();
  });
  it("goes from the window to the map", async () => {
    window.location.hash = "#about=lydia";
    show();
    fireEvent.click(within(await screen.findByRole("dialog", { name: "Lydia" })).getByRole("button", { name: "Show on the map" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(window.location.hash).toBe("#who=lydia");
  });
  it("opens from an address, and closing clears it so the link works again", async () => {
    window.location.hash = "#about=hittites";
    show();
    fireEvent.click(within(await screen.findByRole("dialog", { name: "Hittites" })).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(window.location.hash).toBe("");
  });
  it.each(["hittites", "mitanni", "lydia", "hyksos", "nabataeans"])("search for %s leads here", (typed) => {
    expect(find(entries, typed).hits[0].entry.more?.map((m) => m.href)).toContain(`/places#about=${typed}`);
  });
});
