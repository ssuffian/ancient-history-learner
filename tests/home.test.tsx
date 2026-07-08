// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { HomeHero, HOME_TITLE, type Lens } from "@/components/HomeHero";

afterEach(cleanup);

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
});
