// @vitest-environment jsdom
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { RelationFinder, TreeView, type TreeData } from "@/components/torah/FamilyTree";
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));
import AfterPage from "@/app/after/page";
import NamesPage from "@/app/names/page";
import { setVoice } from "@/lib/torah/voice-store";
import type { Filter } from "@/lib/torah/voices";
import { NearEastMap } from "@/components/torah/NearEastMap";
import { WhenWhereView, type WhenWhereData } from "@/components/torah/WhenWhere";
import { buildSearchIndex } from "@/lib/search";
import { buildGraph } from "@/lib/graph";
import { torahPageData } from "@/lib/torah/page-data";
import nextConfig from "../next.config";

let data: Awaited<ReturnType<typeof torahPageData>>;
let tree: TreeData;
let when: WhenWhereData;
beforeAll(async () => {
  data = await torahPageData();
  const { torah, sources } = data;
  tree = { people: torah.people, names: torah.names, stories: {}, pages: [], sources };
  when = { stories: torah.stories, people: torah.people, places: torah.places, sources };
});
afterEach(cleanup);

describe("family tree", () => {
  it.each([null, "nobody", ""])("falls back to Abraham for %j", (id) => {
    render(<TreeView data={tree} personId={id} />);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Abraham");
  });

  it("renders every person, grouping Jacob’s children by mother", () => {
    for (const p of tree.people) {
      render(<TreeView data={tree} personId={p.id} />);
      expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(p.name);
      cleanup();
    }
    render(<TreeView data={tree} personId="jacob" />);
    for (const m of ["Leah", "Rachel", "Bilhah", "Zilpah"]) expect(screen.getByText(`Children with ${m}`)).toBeTruthy();
  });
});

describe("a voice with nothing to add says so", () => {
  const only = (voice: Filter) => act(() => setVoice(voice));
  afterEach(() => only("all"));
  const note = (name: string) => screen.queryByText(`Nothing here yet from: ${name}.`);

  it("on the names page", async () => {
    render(await NamesPage());
    only("jewish");
    expect(note("Jewish tradition")).toBeTruthy();
    only("scholars");
    expect(note("Scholars")).toBeNull();
  });

  it("on a person’s card, which also shows what scholars say of the name", () => {
    render(<TreeView data={tree} personId="moses" />);
    only("scholars");
    expect(screen.getByText(/It looks Egyptian/)).toBeTruthy();
    only("christian");
    expect(note("Christian Bible")).toBeTruthy();
  });

  it("on when and where, where the Torah alone hides the neighbors", () => {
    render(<WhenWhereView data={when} storyId="out-of-egypt" />);
    expect(screen.getByText("Meanwhile, nearby")).toBeTruthy();
    only("torah");
    expect(screen.queryByText("Meanwhile, nearby")).toBeNull();
    only("christian");
    expect(note("Christian Bible")).toBeTruthy();
  });
});

describe("the count of years", () => {
  it("marks the rabbinic years and gives the other reading of Terah’s age", () => {
    render(<WhenWhereView data={when} storyId="out-of-egypt" />);
    const figure = screen.getByRole("figure");
    expect(figure.textContent).toMatch(/Aaron\*/);
    expect(figure.textContent).toMatch(/Terah was 130/);
    expect(screen.getByText("Rabbinic count")).toBeTruthy();
  });
});

describe("How are they related?", () => {
  const pick = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
  it("answers in a sentence, for any two people", () => {
    render(<RelationFinder people={tree.people} />);
    expect(screen.getByText("Moses is Korah’s first cousin.")).toBeTruthy();
    pick("First person", "zipporah");
    pick("Second person", "noah");
    expect(screen.getByText("The Torah does not say how Zipporah and Noah are related.")).toBeTruthy();
  });
});

describe("when and where", () => {
  it("falls back to the first written story", () => {
    render(<WhenWhereView data={when} storyId="nothing" />);
    expect(screen.getByRole("heading", { name: /^Where: The Flood/ })).toBeTruthy();
  });

  it("gives no BCE year in the summary of a story history cannot date", () => {
    for (const s of when.stories)
      if (s.status === "ready" && s.history.status === "none") expect(s.history.label).not.toMatch(/\d+ ?BCE/);
  });

  it("lists every candidate for a place nobody is sure of", () => {
    render(<WhenWhereView data={when} storyId="out-of-egypt" />);
    const story = when.stories.find((s) => s.id === "out-of-egypt")!;
    const unsure = when.places.filter((p) => story.status === "ready" && story.places.includes(p.id) && p.candidates.length > 0);
    expect(unsure.length).toBeGreaterThan(0);
    for (const p of unsure) for (const c of p.candidates) {
      expect(screen.getByText(`${c.name}.`)).toBeTruthy();
      expect(screen.getByText(`${c.name}?`)).toBeTruthy();
    }
  });
});

describe("map", () => {
  const map = (story: string) => {
    const s = when.stories.find((x) => x.id === story)!;
    render(<NearEastMap title="Map" places={when.places.filter((p) => s.status === "ready" && s.places.includes(p.id))} />);
    const svg = screen.getByRole("img");
    const [x, y, w, h] = svg.getAttribute("viewBox")!.split(" ").map(Number);
    return { svg, x, y, w, h };
  };

  it("points to a far-off place at the edge, so the others stay readable", () => {
    const { svg, w } = map("the-binding-of-isaac");
    expect(w).toBeLessThan(200);
    expect(svg.textContent).toMatch(/Mecca, about 1,\d00 km/);
  });

  it.each(["the-flood", "the-binding-of-isaac", "out-of-egypt"])("keeps every label inside the frame: %s", (id) => {
    const { svg, x, w } = map(id);
    for (const t of svg.querySelectorAll("text")) {
      const size = Number(t.getAttribute("font-size"));
      const wide = t.textContent!.length * size * 0.56;
      const at = Number(t.getAttribute("x"));
      const anchor = t.getAttribute("text-anchor");
      const left = anchor === "end" ? at - wide : anchor === "middle" ? at - wide / 2 : at;
      expect(left, t.textContent!).toBeGreaterThanOrEqual(x);
      expect(left + wide, t.textContent!).toBeLessThanOrEqual(x + w);
    }
  });
});

describe("After the Torah", () => {
  it("never counts an era past the total", async () => {
    render(await AfterPage());
    const counts = [...document.body.textContent!.matchAll(/Era (\d+) of (\d+)/g)];
    expect(counts.length).toBe(10);
    for (const [, n, total] of counts) expect(Number(n)).toBeLessThanOrEqual(Number(total));
  });
});

describe("search", () => {
  it("finds Torah people without their own page, stories and questions", () => {
    const docs = buildSearchIndex(data.kb, buildGraph(data.kb), data.torah);
    const href = (id: string) => docs.find((d) => d.id === id)?.href;
    expect(href("the-flood")).toBe("/stories/the-flood");
    expect(href("question-which-son")).toBe("/questions/which-son");
    for (const p of data.torah.people) expect(href(p.id)).toMatch(/^\/(people|tree)/);
    expect(new Set(docs.map((d) => d.href)).size).toBe(docs.length);
  });
});

describe("retired pages", () => {
  const files = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]));

  it("redirect, and nothing links to them", async () => {
    const from = (await nextConfig.redirects!()).map((r) => r.source);
    expect(from.sort()).toEqual(["/browse", "/connections", "/eras", "/web"]);
    for (const f of files("src")) expect(fs.readFileSync(f, "utf8"), f).not.toMatch(/["'`]\/(web|browse|connections|eras)["'`?#]/);
  });
});
