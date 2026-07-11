// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { HomeHero, HOME_TITLE, type Lens } from "@/components/HomeHero";
import Home from "@/app/page";
import type { EraSpineSegment } from "@/lib/projections/types";

afterEach(cleanup);

const spine: EraSpineSegment[] = [
  {
    id: "patriarchs",
    title: "The Patriarchs",
    hook: "Promises to a wandering family.",
    from: -1900,
    to: -1500,
    dating: "traditional",
    order: 1,
    counts: { people: 2, peoples: 1, places: 1, events: 1, stories: 0 },
  },
  {
    id: "roman",
    title: "Roman Judaea",
    hook: "An eagle over the Temple.",
    from: -63,
    to: 135,
    dating: "anchored",
    order: 2,
    counts: { people: 0, peoples: 0, places: 0, events: 0, stories: 0 },
  },
];

const lenses: Lens[] = [
  {
    eyebrow: "Meanwhile",
    href: "/timeline",
    description: "Drop a year and watch every people answer at once.",
    examples: [
      {
        label: "While Saul was made king, what were the Philistines doing?",
        href: "/timeline?at=-1035",
      },
    ],
  },
  {
    eyebrow: "Connections",
    href: "/web",
    description: "Pick anyone and see who stands around them.",
    examples: [{ label: "How does Michal connect to David?", href: "/web?focus=michal" }],
  },
  {
    eyebrow: "Stories",
    href: "/stories",
    description: "Walk the famous narratives scene by scene.",
    examples: [
      {
        label: "David and Goliath",
        href: "/stories/david-and-goliath",
        hint: "A shepherd boy faces a champion.",
      },
    ],
  },
];

const counts = { people: 12, places: 7, events: 14, stories: 10 };

describe("HomeHero", () => {
  it("renders the three lens labels (Meanwhile / Connections / Stories)", () => {
    render(<HomeHero counts={counts} lenses={lenses} />);
    expect(screen.getByText("Meanwhile")).toBeTruthy();
    expect(screen.getByText("Connections")).toBeTruthy();
    expect(screen.getByText("Stories")).toBeTruthy();
  });

  it("renders at least one resolving example link per lens with the correct href", () => {
    render(<HomeHero counts={counts} lenses={lenses} />);
    expect(
      screen
        .getByRole("link", { name: /what were the Philistines doing/i })
        .getAttribute("href"),
    ).toBe("/timeline?at=-1035");
    expect(
      screen.getByRole("link", { name: /How does Michal connect to David/i }).getAttribute("href"),
    ).toBe("/web?focus=michal");
    expect(
      screen.getByRole("link", { name: /David and Goliath/i }).getAttribute("href"),
    ).toBe("/stories/david-and-goliath");
  });

  it("leads with the site's thesis title, not the old single hero question", () => {
    render(<HomeHero counts={counts} lenses={lenses} />);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent).toBe(HOME_TITLE);
    expect(screen.queryByText(/While Saul was being crowned/i)).toBeNull();
  });

  it("renders the KB breadth counts", () => {
    render(<HomeHero counts={counts} lenses={lenses} />);
    expect(screen.getByText(/12 people/)).toBeTruthy();
    expect(screen.getByText(/7 places/)).toBeTruthy();
    expect(screen.getByText(/14 events/)).toBeTruthy();
    expect(screen.getByText(/10 stories/)).toBeTruthy();
  });

  it("leads with the era spine (links to every era) when a spine is supplied", () => {
    render(<HomeHero counts={counts} lenses={lenses} spine={spine} />);
    const nav = screen.getByRole("navigation", { name: /eras/i });
    expect(nav).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /The Patriarchs/ }).getAttribute("href"),
    ).toBe("/eras/patriarchs");
    expect(
      screen.getByRole("link", { name: /Roman Judaea/ }).getAttribute("href"),
    ).toBe("/eras/roman");
  });

  it("renders no spine section when no eras are present", () => {
    render(<HomeHero counts={counts} lenses={lenses} spine={[]} />);
    expect(screen.queryByRole("navigation", { name: /eras/i })).toBeNull();
  });
});

describe("Home page (real KB)", () => {
  it("renders a curated grid — at most 8 person cards, not the whole roster", async () => {
    const ui = await Home();
    render(ui);
    const personLinks = [...document.querySelectorAll('a[href^="/people/"]')];
    expect(personLinks.length).toBeGreaterThan(0);
    expect(personLinks.length).toBeLessThanOrEqual(8);
  });

  it("links to /browse ('Browse everything') and carries no #browse anchor", async () => {
    const ui = await Home();
    render(ui);
    const hrefs = [...document.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("/browse");
    expect(hrefs.some((h) => h?.includes("#browse"))).toBe(false);
  });
});
