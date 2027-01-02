// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import Home from "@/app/page";
import { SECTIONS } from "@/lib/torah/sections";

afterEach(() => { cleanup(); vi.useRealTimers(); });
const at = async (day: string) => { vi.useFakeTimers({ toFake: ["Date"], now: new Date(`${day}T12:00:00`) }); render(await Home()); };

describe("the home page", () => {
  it("says what the site is", async () => {
    await at("2026-12-29");
    expect(screen.getByText(/wide range of information on Judaism, Christianity and Islam/)).toBeTruthy();
  });
  it("names the next two holidays and this week’s reading", async () => {
    await at("2026-12-29");
    const item = within(screen.getByRole("heading", { name: "Calendar" }).closest("li")!);
    expect(item.getAllByRole("listitem").map((x) => x.textContent)).toEqual([expect.stringMatching(/^Christmas in/), expect.stringMatching(/^Tu BiShvat in/), "Next Torah reading, Jan 2: Shemot. A new king makes slaves of a people, and a baby is hidden in the river."]);
  });
  it("always has a next reading, also when a holiday takes the week’s place", async () => {
    await at("2027-04-20"); // Passover week
    expect(screen.getByText(/^Next Torah reading/).parentElement!.querySelector("a")!.getAttribute("href")).toMatch(/^\/calendar\//);
  });
  it("says when a holiday is on now", async () => {
    await at("2027-02-20");
    expect(screen.getByRole("link", { name: /^Ramadan/ }).parentElement!.textContent).toMatch(/^Ramadan.* now$/);
  });
  it("links to every page in the menu, and every tab", async () => {
    await at("2026-12-29");
    const links = within(screen.getByRole("navigation", { name: "What is on this site" })).getAllByRole("link").map((a) => a.getAttribute("href"));
    for (const href of SECTIONS.flatMap((s) => [s.href, ...(s.tabs ?? []).map((t) => t.href)])) expect(links).toContain(href);
  });
});
