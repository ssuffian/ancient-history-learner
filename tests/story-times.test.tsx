// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StoryTimes } from "@/components/torah/StoryTimes";
import { torahPageData } from "@/lib/torah/page-data";
import { FIRST, LAST, place, storyTimes, type StoryTimeGroup } from "@/lib/torah/story-times";

let groups: StoryTimeGroup[];
beforeAll(async () => { const { torah, kb } = await torahPageData(); groups = storyTimes(torah, kb); });
afterEach(cleanup);

describe("story timeline", () => {
  it("has every written story, and a card for every story still to be written", async () => {
    const { torah } = await torahPageData();
    const ids = new Set(groups.flatMap((g) => g.stories.map((s) => s.id)));
    for (const s of torah.stories) if (s.status === "ready") expect(ids.has(s.id), s.id).toBe(true);
    const told = new Set(torah.cards!.filter((c) => c.when).map((c) => c.tells));
    for (const s of torah.stories) if (s.status === "coming") expect(told.has(s.id), s.id).toBe(true);
    expect(ids.size).toBe(groups.flatMap((g) => g.stories).length);
  });
  it("draws nothing off the chart, and keeps time running to the right", () => {
    for (const s of groups.flatMap((g) => g.stories)) for (const x of [...s.set, s.wrote]) {
      expect(x.from, s.id).toBeGreaterThanOrEqual(FIRST);
      expect(x.to, s.id).toBeLessThanOrEqual(LAST);
    }
    const at = [FIRST, -2500, -1800, -1000, 1, 200, 900, LAST].map(place);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect([at[0], at.at(-1)]).toEqual([0, 100]);
  });
  it("ties Hanukkah and Purim to their stories", () => {
    const by = new Map(groups.flatMap((g) => g.stories).map((s) => [s.id, s.kept.map((k) => k.name)]));
    expect(by.get("the-hammer")).toContain("Hanukkah");
    expect(by.get("esther-saves-her-people")).toContain("Purim");
  });
  it("opens a row, reorders, and narrows to stories behind a custom", () => {
    render(<StoryTimes groups={groups} sources={{}} />);
    fireEvent.click(screen.getByRole("button", { name: /Jonah and the whale/ }));
    expect(screen.getByText(/swallows him/)).toBeTruthy();
    const before = screen.getAllByRole("listitem").length;
    fireEvent.click(screen.getByRole("button", { name: /Only stories behind/ }));
    expect(screen.getAllByRole("listitem").length).toBeLessThan(before);
    fireEvent.click(screen.getByRole("button", { name: "Oldest writing first" }));
    expect(screen.getByRole("heading", { name: /Oldest writing first/ })).toBeTruthy();
  });
  it("gives the Bible’s own time first, and leaves scholars to the story pages", () => {
    render(<StoryTimes groups={groups} sources={{}} />);
    const row = screen.getByRole("button", { name: /^David and Goliath/ });
    expect(row.textContent).toMatch(/Takes place: In the reign of King Saul \(about 1030–970 BCE\).*Written:/);
    fireEvent.click(row);
    expect(screen.queryByText(/Nothing outside the scriptures mentions the fight/)).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.getByRole("button", { name: "Beginnings" })).toBeTruthy();
  });
});
