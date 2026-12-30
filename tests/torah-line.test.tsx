// @vitest-environment jsdom
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
vi.mock("next/navigation", () => ({ usePathname: () => "/", useSearchParams: () => new URLSearchParams() }));
import { PeriodView } from "@/components/torah/PeriodView";
import { Scenes } from "@/components/torah/Scenes";
import { StoryPath } from "@/components/torah/StoryPath";
import { getGraph } from "@/lib/kb";
import { buildMap, buildTimeline } from "@/lib/projections/build";
import { buildEntries } from "@/lib/find/build";
import { inTorah } from "@/lib/torah/book";
import { citeHref } from "@/lib/torah/cite";
import { lineTo, relationship } from "@/lib/torah/kin";
import { lintTorah } from "@/lib/torah/lint";
import { periodData, storyLine } from "@/lib/torah/line";
import { torahPageData } from "@/lib/torah/page-data";
import nextConfig from "../next.config";

let data: Awaited<ReturnType<typeof torahPageData>>;
let graph: Awaited<ReturnType<typeof getGraph>>;
beforeAll(async () => { data = await torahPageData(); graph = await getGraph(); });
afterEach(cleanup);

describe("one line of stories, Creation to 70 CE", () => {
  it("numbers every story once, with no gap, and leaves none out", () => {
    const stops = storyLine(data.torah, data.kb).flatMap((g) => g.stories);
    expect(stops.map((s) => s.order)).toEqual(stops.map((_, i) => i + 1));
    const ids = stops.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of data.kb.stories.keys()) expect(ids).toContain(id);
    expect(ids.indexOf("the-walls-of-jericho")).toBe(data.torah.stories.filter(inTorah).length);
    expect(ids.filter((id) => data.torah.stories.find((s) => s.id === id)?.group !== "after").at(-1)).toBe("the-temple-falls");
  });

  it("reports a story missing from the line, and one that does not exist", () => {
    const [first, ...rest] = data.torah.later;
    const broken = { ...data.torah, later: [{ ...first, stories: ["no-such-story"] }, ...rest] };
    const said = lintTorah(broken, data.kb).map((i) => i.message).join("\n");
    expect(said).toMatch(/no-such-story/);
    expect(said).toMatch(/the-walls-of-jericho/);
    expect(lintTorah(data.torah, data.kb).filter((i) => i.level === "error")).toEqual([]);
  });

  it("shows them all on the stories page", () => {
    render(<StoryPath groups={storyLine(data.torah, data.kb)} />);
    expect(screen.getByRole("link", { name: /The Temple Falls/ }).getAttribute("href")).toBe("/stories/the-temple-falls");
  });

  it("says who was in charge in every period, even one with no story, and goes on to the rabbis", () => {
    // No period is without a story now, so empty one here to check that it is still shown.
    const empty = "return-and-second-temple";
    const torah = { ...data.torah, later: data.torah.later.map((p) => (p.period === empty ? { ...p, stories: [] } : p)) };
    const { container } = render(<StoryPath groups={storyLine(torah, data.kb)} />);
    for (const p of torah.later) expect(container.querySelector(`[id="${p.period}"]`)?.textContent, p.period).toContain(p.led);
    expect(container.querySelector(`#${empty}`)!.querySelector("ol")).toBeNull();
    expect(container.querySelector("#exile")!.querySelector("ol")).not.toBeNull();
    expect(screen.getByRole("link", { name: "Meet the rabbis" }).getAttribute("href")).toBe("/rabbis#part-temple");
    expect(data.torah.rabbis!.flatMap((r) => r.go).map((g) => g.href)).toContain("/stories#judges");
  });
});

describe("periods keep everything the old era, timeline and map pages had", () => {
  const all = () => [...data.kb.eras.keys()].map((id) => periodData(data.torah, data.kb, graph, id)!);

  it("has every event with its date, and every other dating", () => {
    const shown = new Map(all().flatMap((p) => p.events.map((e) => [e.id, e] as const)));
    for (const e of buildTimeline(data.kb, graph).events) {
      expect(shown.get(e.id), e.id).toMatchObject({ from: e.from, to: e.to, certainty: e.certainty });
      expect(shown.get(e.id)!.others).toHaveLength(Object.keys(e.byFramework ?? {}).length);
    }
  });

  it("has every place on a map", () => {
    const shown = new Set(all().flatMap((p) => p.places.map((x) => x.id)));
    for (const p of buildMap(data.kb, graph).places) expect(shown, p.id).toContain(p.id);
  });

  it("marks a place as uncertain only when it is", () => {
    const exile = periodData(data.torah, data.kb, graph, "exile")!;
    expect(exile.places.find((p) => p.id === "babylon")!.candidates).toEqual([]);
    const judges = periodData(data.torah, data.kb, graph, "judges")!;
    expect(judges.places.find((p) => p.id === "jabesh-gilead")!.candidates).toHaveLength(1);
  });

  it("shows the essay, dates, people and stories of every period", () => {
    for (const p of all()) {
      const { container } = render(<PeriodView period={p} essay={<p>essay here</p>} />);
      const text = container.textContent!;
      for (const said of [p.title, p.hook, "essay here", ...p.events.map((e) => e.name), ...p.people.map((x) => x.name), ...p.peoples.map((x) => x.name), ...p.places.map((x) => x.name), ...p.stories.map((x) => x.title)])
        expect(text, `${p.id}: ${said}`).toContain(said);
      cleanup();
    }
  });

  it("explains a dating dispute where it applies", () => {
    const p = periodData(data.torah, data.kb, graph, "united-monarchy")!;
    render(<PeriodView period={p} />);
    expect(screen.getByText(/Finkelstein/)).toBeTruthy();
  });

  it("is undefined for a period that does not exist", () => {
    expect(periodData(data.torah, data.kb, graph, "nope")).toBeUndefined();
  });
});

describe("retired pages", () => {
  const files = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]));
  it("are gone, with no redirects and nothing pointing at them", () => {
    expect(nextConfig.redirects).toBeUndefined();
    for (const p of ["web", "browse", "connections", "eras", "map", "after"]) expect(fs.existsSync(`src/app/${p}`), p).toBe(false);
    for (const f of [...files("src"), ...files("content")])
      expect(fs.readFileSync(f, "utf8"), f).not.toMatch(/["'`(]\/(web|browse|connections|eras|map|after)(["'`?#)/]|$)/m);
  });
  it("leave search pointing at the periods", () => {
    const entries = buildEntries(data.torah, data.kb, graph);
    expect(entries.find((e) => e.kind === "Period" && e.name.includes("Judges"))!.href).toBe("/when-where/judges");
  });
});

describe("the tree goes on past Moses", () => {
  it("runs from Adam to David and Solomon", () => {
    const ids = lineTo(data.torah.people, "david").map((p) => p.id);
    expect(ids[0]).toBe("adam");
    expect(ids.slice(-10)).toEqual(["perez", "hezron", "ram", "amminadab", "nahshon", "salmon", "boaz", "obed", "jesse", "david"]);
    expect(lineTo(data.torah.people, "rehoboam").map((p) => p.id)).toContain("solomon");
  });
  it.each([
    ["michal", "david", "Michal is David’s wife."],
    ["jonathan", "michal", "Jonathan is Michal’s brother."],
    ["joab", "david", "Joab is David’s nephew."],
    ["ruth", "david", "Ruth is David’s great-grandmother."],
    ["absalom", "solomon", "Absalom is Solomon’s half-brother."],
  ])("%s and %s", (a, b, phrase) => {
    expect(relationship(data.torah.people, a, b)!.phrase).toBe(phrase);
  });
  it("links the later books to the passage", () => {
    expect(citeHref("ruth", "Ruth 4:18-22")).toBe("https://www.sefaria.org/Ruth.4.18-22");
    expect(citeHref("1sam", "1 Sam 14:49")).toBe("https://www.sefaria.org/I_Samuel.14.49");
    expect(citeHref("1chr", "1 Chr 2:16")).toBe("https://www.sefaria.org/I_Chronicles.2.16");
  });
});

describe("story map", () => {
  it("stays on screen on a phone as well as a wide screen", () => {
    const story = data.torah.stories.find((s) => s.id === "the-flood")!;
    if (story.status !== "ready") throw new Error("not written");
    render(<Scenes story={story} places={data.torah.places.filter((p) => story.places.includes(p.id))} sources={data.sources} />);
    const figure = screen.getByRole("figure");
    expect(figure.className.split(" ")).toContain("sticky");
    // A grid row would trap it: sticky only travels inside its own cell.
    expect(figure.parentElement!.className.split(" ")).not.toContain("grid");
  });
});
