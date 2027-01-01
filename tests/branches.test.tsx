// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";

vi.mock("next/navigation", () => ({ usePathname: () => "/branches" }));

import BranchesPage from "@/app/branches/page";
import { getEntries } from "@/lib/find/build";
import { rows } from "@/lib/torah/branches";
import { loadTorah } from "@/lib/torah/load";

afterEach(cleanup);
const groups = async () => (await loadTorah()).branches!.groups;

describe("the branches of the three religions", { timeout: 20_000 }, () => {
  it("gives every group one row, and starts no branch while its parent was not there", async () => {
    const all = await groups();
    expect(rows(all).map((g) => g.id).sort()).toEqual(all.map((g) => g.id).sort());
    for (const g of all) {
      const p = all.find((x) => x.id === g.parent);
      if (p) expect(g.from >= p.from && g.from <= (p.to ?? 3000), `${g.id} from ${p.id}`).toBe(true);
    }
  });
  it("draws no line across another group's bar", async () => {
    const list = rows(await groups());
    list.forEach((g, i) => {
      if (!g.parent) return;
      const j = list.findIndex((x) => x.id === g.parent);
      for (const x of list.slice(Math.min(i, j) + 1, Math.max(i, j))) expect(x.from < g.from && (x.to ?? 3000) > g.from, `${g.id} runs through ${x.id}`).toBe(false);
    });
  });
  it("keeps the Ethiopian Jews with the other Jewish groups, though no line joins them", async () => {
    const list = rows(await groups());
    const i = list.findIndex((g) => g.id === "beta-israel");
    expect(list[i].parent).toBeUndefined();
    expect(list[i - 1].faith).toBe("jewish");
  });
  it("shows them all on one chart, and explains one when it is tapped", async () => {
    render(await BranchesPage());
    expect(screen.getByRole("complementary", { name: "About this page" }).textContent).toMatch(/simplification.*summarized by AI/);
    const chart = screen.getByRole("region", { name: "Chart" });
    expect(within(chart).getAllByRole("link")).toHaveLength((await groups()).length);
    fireEvent.click(within(chart).getByRole("link", { name: /^Anglicans/ }));
    const panel = screen.getByRole("dialog", { name: "Anglicans" });
    expect(panel.textContent).toContain("King Henry VIII");
    expect(panel.textContent).toContain("written mostly by AI");
    fireEvent.click(within(panel).getByRole("button", { name: "Methodists" }));
    fireEvent.click(within(screen.getByRole("dialog", { name: "Methodists" })).getByRole("button", { name: "Pentecostals" }));
    expect(screen.getByRole("dialog", { name: "Pentecostals" })).toBeTruthy();
    expect(window.location.hash).toBe("#pentecostal");
  });
  it("can be found with the search", async () => {
    const entries = await getEntries();
    for (const name of ["Karaites", "Methodists", "Ibadi Muslims"]) expect(entries.some((e) => (e.name === name || e.also.includes(name)) && [e.href, ...(e.more ?? []).map((m) => m.href)].some((h) => h?.startsWith("/branches#"))), name).toBe(true);
  });
});
