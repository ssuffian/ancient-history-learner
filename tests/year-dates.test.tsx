// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { YearDates } from "@/components/torah/YearDates";
import { yearItems } from "@/lib/torah/calendar";
import { loadTorah } from "@/lib/torah/load";

const show = async (story: string, day: string) => {
  vi.setSystemTime(new Date(`${day}T12:00:00`));
  render(<YearDates built={day} items={yearItems(await loadTorah(), story, day)} />);
  return screen.queryAllByRole("listitem", { hidden: true }).map((x) => x.textContent!);
};

describe("a story's dates in the coming year", () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"] }); });
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it("lists readings and holidays, soonest first, and says what each one is", async () => {
    const rows = await show("out-of-egypt", "2026-12-29");
    expect(rows).toHaveLength(7);
    expect(rows[0]).toMatch(/Shemot.*Weekly Torah reading.*Sat, Jan 2, 2027/);
    expect(rows.find((r) => r.startsWith("Passover"))).toMatch(/Jewish holiday.*Thu, Apr 22 to Thu, Apr 29, 2027/);
    expect(rows.find((r) => r.startsWith("Ashura"))).toMatch(/Muslim holiday.*About Tue, Jun 15, 2027/);
  });
  it("starts as one bar that holds every mark, with the next date in words", async () => {
    await show("out-of-egypt", "2026-12-29");
    expect(document.querySelector("details")!.open).toBe(false);
    expect(document.querySelectorAll("summary .min-w-2")).toHaveLength(7);
    expect(document.body.textContent).toContain("Next: Shemot");
    expect(screen.getByText("Show all 7 dates")).toBeTruthy();
    expect(screen.getByText("Today")).toBeTruthy();
    expect(document.body.textContent).not.toContain("black line");
  });
  it("moves on to next year once a holiday is over, and keeps its mark inside the bar", async () => {
    expect(await show("the-hammer", "2026-12-29")).toEqual([]);
    expect(document.querySelector("details")).toBeNull();
    expect(document.body.textContent).toContain("Sat, Dec 25, 2027 to Sat, Jan 1, 2028");
    expect(document.body.textContent).toContain("2028");
    for (const x of document.querySelectorAll<HTMLElement>("[style*=left]")) expect(parseFloat(x.style.left.replace("min(", ""))).toBeLessThanOrEqual(100);
  });
  it("says now while a holiday is on", async () => {
    await show("the-hammer", "2026-12-08");
    expect(document.body.textContent).toContain("Now: ");
  });
  it("has a date for everything a story lists", async () => {
    const torah = await loadTorah();
    for (const s of torah.stories) for (const x of yearItems(torah, s.id, "2026-12-29")) expect(x.dates.length, `${s.id} ${x.name}`).toBeGreaterThan(0);
  });
});
