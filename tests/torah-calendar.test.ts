import { beforeAll, describe, expect, it } from "vitest";
import { addDays, daysBetween, holidaysFrom, inDays, nextSunday, overlaps, parseRange, readWhen, related, startsOn, thisWeek, today, weeksAfter } from "@/lib/torah/calendar";
import { inTorah } from "@/lib/torah/book";
import { loadTorah } from "@/lib/torah/load";
import type { Torah } from "@/lib/torah/schema";

let torah: Torah;
beforeAll(async () => { torah = await loadTorah(); });
const names = (xs: { id: string }[]) => xs.map((x) => x.id);

describe("readings and stories", () => {
  it("reads ranges of verses and of whole chapters", () => {
    expect(parseRange("Exodus 1:1-6:1")).toEqual({ book: "exod", from: [1, 1], to: [6, 1] });
    expect(parseRange("Deuteronomy 31:1-30")).toEqual({ book: "deut", from: [31, 1], to: [31, 30] });
    expect(parseRange("Genesis 6–9")).toEqual({ book: "gen", from: [6, 1], to: [9, 999] });
    expect(parseRange("Genesis 22")).toEqual({ book: "gen", from: [22, 1], to: [22, 999] });
    expect(parseRange("nonsense")).toBeUndefined();
  });
  it("covers the Torah in order with no portion overlapping the next", () => {
    expect(torah.portions).toHaveLength(54);
    torah.portions.slice(1).forEach((p, i) => {
      const [a, b] = [parseRange(torah.portions[i].reading)!, parseRange(p.reading)!];
      expect(overlaps(a, b), p.id).toBe(false);
      if (a.book === b.book) expect(b.from[0] * 1000 + b.from[1], p.id).toBeGreaterThan(a.to[0] * 1000 + a.to[1]);
    });
  });
  it("ties each portion to its stories, and each story back to its portions", () => {
    expect(names(related(torah, "Genesis 6:9-11:32").stories)).toEqual(["the-flood", "babel"]);
    expect(names(related(torah, "Exodus 1:1-6:1").people)).toContain("moses");
    expect(names(readWhen(torah, "the-binding-of-isaac").portions)).toEqual(["vayera"]);
    expect(names(readWhen(torah, "out-of-egypt").holidays)).toContain("passover");
    for (const s of torah.stories.filter(inTorah)) expect(readWhen(torah, s.id).portions.length, s.id).toBeGreaterThan(0);
  });
  it("cites every part of a portion from inside that portion's reading", () => {
    for (const p of torah.portions) for (const x of p.parts)
      expect(names([...related({ ...torah, people: [{ id: "x", name: "x", gender: "m", partners: [], halfOf: [], cites: x.cites }] }, p.reading).people]), `${p.id}: ${x.title}`).toEqual(["x"]);
  });
});

describe("dates", () => {
  it("finds the coming Sabbath, from any day of the week", () => {
    expect(thisWeek(torah.calendar, "2026-12-27")).toMatchObject({ sabbath: "2027-01-02", week: { portions: ["shemot"] } });
    expect(thisWeek(torah.calendar, "2027-01-02").sabbath).toBe("2027-01-02");
    expect(thisWeek(torah.calendar, "2027-01-03").week?.portions).toEqual(["vaera"]);
  });
  it("gives the holiday when it takes the portion's place", () => {
    const w = thisWeek(torah.calendar, "2027-04-22");
    expect(w.week).toBeUndefined();
    expect(w.holiday?.holiday).toBe("passover");
  });
  it("names a portion or a holiday for every Sabbath kept", () => {
    const { weeks } = torah.calendar;
    for (let d = weeks[0].date; d <= weeks[weeks.length - 1].date; d = addDays(d, 7)) {
      const w = thisWeek(torah.calendar, d);
      expect(w.week ?? w.holiday, d).toBeDefined();
    }
  });
  it("lists what is ahead, in order", () => {
    expect(weeksAfter(torah.calendar, "2027-01-02", 2).map((w) => w.date)).toEqual(["2027-01-09", "2027-01-16"]);
    expect(holidaysFrom(torah.calendar, "2026-12-27").slice(0, 5).map((h) => h.holiday)).toEqual(["christmas", "tu-bishvat", "ramadan", "purim", "easter"]);
    expect(holidaysFrom(torah.calendar, "2027-04-25")[0].holiday).toBe("passover");
  });
  it("has the known dates of Christian and Muslim holidays, and says when each day begins", () => {
    const on = (id: string, year: string) => torah.calendar.others.filter((h) => h.holiday === id && h.start.startsWith(year)).map((h) => h.start);
    expect(on("easter", "2026")).toEqual(["2026-04-05", "2026-04-12"]);
    expect(on("easter", "2027")).toEqual(["2027-03-28", "2027-05-02"]);
    expect(on("easter", "2028")).toEqual(["2028-04-16"]);
    expect(on("ramadan", "2026")).toEqual(["2026-02-18"]);
    expect(on("eid-al-adha", "2026")).toEqual(["2026-05-27"]);
    for (const h of torah.holidays.filter((x) => x.season !== undefined)) expect(holidaysFrom(torah.calendar, "2027-01-01").some((d) => d.holiday === h.id), h.id).toBe(true);
    expect(startsOn("2027-01-07", "christian")).toBe("Thursday, January 7, 2027");
    expect(startsOn("2027-01-23", "jewish")).toBe("sundown on Friday, January 22, 2027");
    expect(startsOn("2027-02-08", "islamic")).toMatch(/^about sundown on Sunday, February 7, 2027\. The exact day/);
  });
  it("counts days across a clock change", () => {
    expect(daysBetween("2027-03-13", "2027-03-15")).toBe(2);
    expect(inDays(1)).toBe("tomorrow");
    expect(today(new Date(2027, 0, 2, 23, 30))).toBe("2027-01-02");
  });
});

describe("the Sunday readings", () => {
  it("has one for every Sunday, in order, each with a line", () => {
    const { list } = torah.sundays!;
    expect(list.length).toBeGreaterThan(150);
    list.forEach((s, i) => {
      expect(new Date(`${s.date}T00:00:00Z`).getUTCDay(), s.date).toBe(0);
      if (i > 0) expect(daysBetween(list[i - 1].date, s.date)).toBe(7);
      expect(s.reading).toMatch(/^(Matthew|Mark|Luke|John) \d/);
      expect(s.line.split(" ").length, s.reading).toBeLessThanOrEqual(40);
    });
  });
  it("gives today’s on a Sunday, the next one on other days, and none past the end", () => {
    const { list } = torah.sundays!;
    expect(nextSunday(list, "2027-03-28")?.reading).toBe("John 20:1-18");
    expect(nextSunday(list, "2027-03-22")?.date).toBe("2027-03-28");
    expect(nextSunday(list, "2035-01-01")).toBeUndefined();
  });
});
