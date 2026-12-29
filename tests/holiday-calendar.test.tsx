// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import CalendarPage from "@/app/calendar/page";
import { addDays, holidaysFrom } from "@/lib/torah/calendar";
import { loadTorah } from "@/lib/torah/load";
import { dayRange, monthsFrom } from "@/lib/torah/months";

afterEach(() => { cleanup(); vi.useRealTimers(); });
const at = async (day: string) => { vi.useFakeTimers({ toFake: ["Date"], now: new Date(`${day}T12:00:00`) }); render(await CalendarPage()); };
const month = (name: string) => within(screen.getByRole("list", { name: `Holidays in ${name}` }));

describe("the holidays on the calendar", () => {
  it("runs from this month to the same month next year", async () => {
    await at("2026-12-29");
    const names = screen.getAllByRole("list", { name: /^Holidays in/ }).map((l) => l.getAttribute("aria-label"));
    expect([names.length, names[0], names.at(-1)]).toEqual([13, "Holidays in December 2026", "Holidays in December 2027"]);
    expect(month("December 2026").getByText("Fri, Dec 25 · already past")).toBeTruthy();
    expect(month("January 2027").getByText("Starts Friday at sundown.", { exact: false })).toBeTruthy();
    expect(month("November 2027").getByText("No holidays this month.")).toBeTruthy();
  });
  it("says when a holiday that began earlier is still going on", async () => {
    await at("2027-01-10");
    expect(month("March 2027").getByText(/goes on until Mar/).textContent).toMatch(/^Ramadan and Eid al-Fitr goes on until Mar \d+\.$/);
  });
  it("hides a religion when its button is off", async () => {
    await at("2026-12-29");
    fireEvent.click(screen.getByRole("button", { name: "Christian" }));
    expect(month("December 2026").queryByText("Christmas")).toBeNull();
    expect(month("December 2026").getByText("Hanukkah")).toBeTruthy();
  });
  it("can show later years, up to the last date we have", async () => {
    await at("2026-12-29");
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole("button", { name: "Show another year" }));
    expect(screen.queryByRole("button", { name: "Show another year" })).toBeNull();
    expect(month("December 2031").getByText("Hanukkah")).toBeTruthy();
  });
  it("links to every holiday by name, with its next date", async () => {
    await at("2026-12-29");
    const links = within(screen.getByRole("region", { name: "Find a holiday by name" })).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href")).sort()).toEqual((await loadTorah()).holidays.map((h) => `/holidays/${h.id}`).sort());
    expect(links.find((a) => a.textContent === "Hanukkah")!.parentElement!.textContent).toBe("Hanukkah Sat, Dec 25, 2027 to Sat, Jan 1, 2028");
  });
  it("has dates in every year for every holiday but the Sabbath, with Lag BaOmer 33 days into the count from Passover", async () => {
    const { calendar, holidays } = await loadTorah();
    const all = holidaysFrom(calendar, "0000-01-01");
    for (const h of holidays) for (let y = 2026; y <= 2031; y++) expect(all.some((d) => d.holiday === h.id && d.start.startsWith(String(y))), `${h.id} ${y}`).toBe(h.id !== "shabbat");
    for (const p of all.filter((d) => d.holiday === "passover")) expect(all.map((d) => `${d.holiday} ${d.start}`)).toContain(`lag-baomer ${addDays(p.start, 33)}`);
  });
  it("puts every date in exactly one month, on real days", async () => {
    const all = holidaysFrom((await loadTorah()).calendar, "0000-01-01");
    const months = monthsFrom(all, "2026-01-15", 72);
    expect(months.flatMap((m) => m.starting)).toHaveLength(all.length);
    expect(months[25]).toMatchObject({ id: "2028-02", blanks: 2 });
    expect(months[25].days).toHaveLength(29);
    expect(dayRange({ start: "2027-01-23", end: "2027-01-23" })).toBe("Sat, Jan 23");
  });
});
