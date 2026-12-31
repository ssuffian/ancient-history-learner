// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import CustomPage from "@/app/customs/[id]/page";
import HolidayPage from "@/app/holidays/[id]/page";
import CustomsPage from "@/app/customs/page";
import { getEntries } from "@/lib/find/build";
import { loadTorah } from "@/lib/torah/load";
import { setVoice } from "@/lib/torah/voice-store";

afterEach(() => { cleanup(); setVoice("all"); });
const open = async (id: string) => render(await CustomPage({ params: Promise.resolve({ id }) }));

describe("rules and customs", { timeout: 20_000 }, () => {
  it("lists each topic with a line for each religion", async () => {
    render(await CustomsPage());
    const food = screen.getByRole("heading", { name: "Food and drink" }).closest("li")!;
    expect(food.querySelectorAll("dd")).toHaveLength(3);
    expect(within(food).getByRole("link", { name: "Food and drink" }).getAttribute("href")).toBe("/customs/food");
  });
  it("answers every question for all three religions", async () => {
    await open("food");
    const rows = (await loadTorah()).customs!.find((c) => c.id === "food")!.rows;
    for (const r of rows) {
      const row = screen.getByRole("heading", { name: r.ask }).closest("li")!;
      for (const who of ["Jews", "Christians", "Muslims"]) expect(within(row).getByText(who)).toBeTruthy();
    }
  });
  it("hides nothing when a voice was chosen on another page", async () => {
    setVoice("jewish");
    await open("food");
    expect(screen.getByRole("heading", { name: "Where Muslims differ" })).toBeTruthy();
    expect(screen.queryByText(/Nothing here yet/)).toBeNull();
  });
  it("gives a source for every answer, and keeps the short answer short", async () => {
    for (const c of (await loadTorah()).customs!) {
      const all = [...c.rows.flatMap((r) => [r.jewish, r.christian, r.islamic]), ...c.shared, ...c.steps, ...c.differ, ...c.why];
      expect(all.filter((x) => x.cites.length === 0)).toEqual([]);
      const n = c.short.split(/\s+/).length;
      expect(n >= 25 && n <= 80, `${c.id}: ${n} words`).toBe(true);
    }
  });
  it("leads from the weekly holy day to the page of the Sabbath, and back", async () => {
    await open("holy-day");
    expect(screen.getByRole("link", { name: /The Jewish Sabbath/ }).getAttribute("href")).toBe("/holidays/shabbat");
    cleanup();
    render(await HolidayPage({ params: Promise.resolve({ id: "shabbat" }) }));
    expect(screen.getByRole("link", { name: "The weekly holy day" }).getAttribute("href")).toBe("/customs/holy-day");
  });
  it("compares daily prayer, and is found by the names people know", async () => {
    await open("daily-prayer");
    expect(screen.getByRole("heading", { name: "Which way people face" })).toBeTruthy();
    const e = (await getEntries()).find((x) => x.name === "Daily prayer")!;
    for (const word of ["salah", "amidah", "lord’s prayer"]) expect(e.also).toContain(word);
  });
  it("compares birth, marriage and death, and is found by the names people know", async () => {
    await open("life-events");
    expect(screen.getByRole("heading", { name: "Burying or burning the body" })).toBeTruthy();
    const e = (await getEntries()).find((x) => x.name === "Birth, marriage and death")!;
    for (const word of ["bris", "baptism", "bar mitzvah", "sitting shiva", "nikah"]) expect(e.also).toContain(word);
  });
  it("is found from the cards for kosher, halal, Kaddish and others", async () => {
    const entries = await getEntries();
    for (const name of ["Kosher", "Halal"]) expect(entries.find((e) => e.name === name)?.more?.map((m) => m.href)).toContain("/customs/food");
    for (const name of ["Circumcision", "Bar mitzvah", "Kaddish", "Breaking a glass at a wedding"]) expect(entries.find((e) => e.name === name)?.more?.map((m) => m.href)).toContain("/customs/life-events");
  });
});
