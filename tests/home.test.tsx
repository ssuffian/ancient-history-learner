// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import Home from "@/app/page";
import { SECTIONS } from "@/lib/torah/sections";

afterEach(() => { cleanup(); vi.useRealTimers(); });
const at = async (day: string) => { vi.useFakeTimers({ toFake: ["Date"], now: new Date(`${day}T12:00:00`) }); render(await Home()); };
const part = (name: string) => within(screen.getByRole("region", { name }));

describe("the home page", () => {
  it("has this week and three more, and the holidays within a month", async () => {
    await at("2026-12-29");
    const week = part("This week’s readings");
    expect(week.getByRole("heading", { name: "Shemot" })).toBeTruthy();
    expect(week.getAllByRole("listitem").map((x) => x.querySelector("a")!.textContent)).toEqual(["Va’era", "Bo", "Beshalach"]);
    expect(part("Holidays in the next month").getAllByRole("heading", { level: 3 }).map((x) => x.textContent)).toEqual([expect.stringMatching(/Christmas/), expect.stringMatching(/Tu Bi/)]);
  });
  it("gives this Sunday’s reading in churches, and says when Muslims read the Qur’an", async () => {
    await at("2026-12-29");
    const week = part("This week’s readings");
    expect(week.getByText("Christians, Sunday, January 3, 2027")).toBeTruthy();
    expect(week.getByRole("heading", { name: "The Gospel of John" })).toBeTruthy();
    expect(week.getByText("John 1:1-9, 10-18")).toBeTruthy();
    expect(week.getByText(/no set part for each week/).textContent).toMatch(/Ramadan, which starts in 6 weeks/);
  });
  it("says so during Ramadan", async () => {
    await at("2027-02-20");
    expect(part("This week’s readings").getByText(/no set part for each week/).textContent).toMatch(/It is Ramadan now/);
  });
  it("names the next holiday when none is near", async () => {
    await at("2027-06-20");
    expect(screen.getByText(/None in the next month/)).toBeTruthy();
    expect(part("Holidays in the next month").getAllByRole("listitem")).toHaveLength(1);
  });
  it("links to every page in the menu, and every tab", async () => {
    await at("2026-12-29");
    expect(screen.getByRole("heading", { name: "Where to start?" }).closest("details")!.open).toBe(false);
    const links = part("Where to start?").getAllByRole("link").map((a) => a.getAttribute("href"));
    for (const href of SECTIONS.flatMap((s) => [s.href, ...(s.tabs ?? []).map((t) => t.href)])) expect(links).toContain(href);
  });
});
