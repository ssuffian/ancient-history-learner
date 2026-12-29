// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { TimelineChart } from "@/components/torah/TimelineChart";
import { WhoTellsIt } from "@/components/torah/WhoTellsIt";
import { chartData } from "@/lib/torah/chart-data";
import { torahPageData } from "@/lib/torah/page-data";
import type { ReadyStory, Torah } from "@/lib/torah/schema";
import { toldStories } from "@/lib/torah/tellings";

let torah: Torah;
let told: ReturnType<typeof toldStories>;
beforeAll(async () => { const data = await torahPageData(); torah = data.torah; told = toldStories(torah, data.kb); });
afterEach(cleanup);
const all = () => told.groups.flatMap((g) => g.stories);

describe("who tells it", () => {
  it("has every full story and loses no Jewish, Christian or Muslim entry", () => {
    const full = torah.stories.filter((s): s is ReadyStory => s.status === "ready");
    expect(all().map((s) => s.id).sort()).toEqual(full.map((s) => s.id).sort());
    for (const s of full) {
      const entries = s.cast.filter((m) => ["jewish", "christian", "islamic"].includes(m.voice)).flatMap((m) => m.entries);
      expect(all().find((x) => x.id === s.id)!.tellings.length, s.id).toBe(entries.length);
    }
  });
  it("puts each telling under a writing of its own religion", () => {
    const voice = new Map(torah.writings!.map((w) => [w.id, w.voice]));
    for (const s of all()) for (const t of s.tellings) for (const w of t.writings) expect(voice.get(w), `${s.id}: ${t.title}`).toBe(t.voice);
  });
  it("gives a column only to writings that tell three stories or more", () => {
    for (const w of torah.writings!) expect(all().filter((s) => s.tellings.some((t) => t.writings.includes(w.id))).length, w.id).toBeGreaterThanOrEqual(3);
    const loose = new Map<string, Set<string>>();
    for (const s of all()) for (const t of s.tellings) if (t.writings.length === 0) for (const c of t.cites) loose.set(c.sourceId, (loose.get(c.sourceId) ?? new Set()).add(s.id));
    // Short pieces and single verses: named under “Others” and not as a column.
    expect([...loose].filter(([, x]) => x.size > 3)).toEqual([]);
  });

  const show = () => render(<WhoTellsIt groups={told.groups} writings={torah.writings!} sources={{}} />);
  const row = (id: string) => document.querySelector<HTMLElement>(`[data-story=${id}]`)!;
  it("marks the stories of the writing that is tapped, and explains the writing", () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "The Qur’an" }));
    const count = all().filter((s) => s.tellings.some((t) => t.writings.includes("quran"))).length;
    expect(screen.getByText(new RegExp(`We quote it for ${count} of these ${all().length} stories`))).toBeTruthy();
    expect(row("the-flood").querySelector("button")!.className).toMatch(/font-bold/);
    expect(row("deborah-and-jael").querySelector("button")!.className).not.toMatch(/font-bold/);
  });
  it("opens a story to read what each one says, and hides a religion that is turned off", () => {
    show();
    fireEvent.click(within(row("the-flood")).getByRole("button"));
    const open = () => document.getElementById("told-the-flood")!;
    expect(open().textContent).toMatch(/Jubilees.*The New Testament.*Rashi/);
    const columns = screen.getAllByRole("columnheader").length;
    fireEvent.click(screen.getByRole("checkbox", { name: "Jewish" }));
    expect(open().textContent).not.toMatch(/Rashi/);
    expect(open().textContent).toMatch(/The New Testament/);
    expect(screen.getAllByRole("columnheader").length).toBeLessThan(columns);
  });
});

describe("the people timeline", () => {
  it("has only people and events, and lights up the line of one religion", async () => {
    render(<TimelineChart data={await chartData(2026)} />);
    expect(screen.queryByText(/What was written/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Rashi" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Muslims" }));
    expect(screen.getByText(/through his son Ishmael/)).toBeTruthy();
    const dim = (id: string) => document.querySelector(`#bar-${id} .opacity-35`) !== null;
    expect([dim("adam"), dim("ishmael"), dim("muhammad"), dim("moses"), dim("jesus")]).toEqual([false, false, false, true, true]);
    fireEvent.click(screen.getByRole("button", { name: "Muslims" }));
    expect(dim("moses")).toBe(false);
  });
});
