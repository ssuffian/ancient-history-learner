// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import type { EraProjection, EraRef } from "@/lib/projections/types";
import { EraView, eraEntryCount } from "@/components/EraView";
import { EraSpine } from "@/components/EraSpine";
import { EraChips } from "@/components/EraChip";

afterEach(cleanup);

/** A populated era with cast, events, stories, and both neighbors. */
const richEra: EraProjection = {
  id: "united-monarchy",
  title: "United Monarchy",
  hook: "One crown over the twelve tribes.",
  body: "",
  from: -1050,
  to: -930,
  dating: "traditional",
  order: 2,
  cast: {
    people: [{ id: "david", name: "David", type: "person", tagline: "The shepherd king." }],
    peoples: [{ id: "israelites", name: "Israelites", type: "people" }],
    places: [{ id: "jerusalem", name: "Jerusalem", type: "place" }],
  },
  events: [
    { id: "david-anointed", name: "David anointed", from: -1025, to: -1005, certainty: "textual" },
  ],
  stories: [{ id: "david-and-goliath", title: "David and Goliath", hook: "A shepherd faces a champion." }],
  lanes: [{ id: "israelites", name: "Israelites" }],
  prev: { id: "judges", title: "The Judges" },
  next: { id: "divided-kingdom", title: "The Divided Kingdom" },
};

/** A near-empty era — nothing written into it yet. */
const thinEra: EraProjection = {
  id: "exile",
  title: "The Exile",
  hook: "By the rivers of Babylon.",
  body: "",
  from: -586,
  to: -538,
  dating: "anchored",
  order: 6,
  cast: { people: [], peoples: [], places: [] },
  events: [],
  stories: [],
  lanes: [],
  prev: { id: "divided-kingdom", title: "The Divided Kingdom" },
};

describe("EraView", () => {
  it("renders the dating label in the eyebrow per the era's dating", () => {
    const { rerender } = render(<EraView era={richEra} total={10} />);
    expect(screen.getByText(/Era 2 of 10 · TRADITIONAL DATING/)).toBeTruthy();

    rerender(<EraView era={{ ...richEra, dating: "anchored" }} total={10} />);
    expect(screen.getByText(/ANCHORED/)).toBeTruthy();

    rerender(<EraView era={{ ...richEra, dating: "debated" }} total={10} />);
    expect(screen.getByText(/DATING DEBATED/)).toBeTruthy();
  });

  it("shows the thin-era panel mentioning /ask when counts are ~0", () => {
    render(<EraView era={thinEra} total={10} />);
    const panel = screen.getByLabelText(/thin era/i);
    expect(panel).toBeTruthy();
    expect(within(panel).getByText(/thin here/i)).toBeTruthy();
    expect(within(panel).getByText("/ask")).toBeTruthy();
  });

  it("does NOT show the thin panel for a populated era", () => {
    render(<EraView era={richEra} total={10} />);
    expect(screen.queryByLabelText(/thin era/i)).toBeNull();
  });

  it("renders prev/next neighbor links to the adjacent era pages", () => {
    render(<EraView era={richEra} total={10} />);
    const prev = screen.getByRole("link", { name: /The Judges/ });
    const next = screen.getByRole("link", { name: /The Divided Kingdom/ });
    expect(prev.getAttribute("href")).toBe("/eras/judges");
    expect(next.getAttribute("href")).toBe("/eras/divided-kingdom");
  });

  it("links events to the timeline moment and stories/lanes to their pages", () => {
    render(<EraView era={richEra} total={10} />);
    expect(
      screen.getByRole("link", { name: "David anointed" }).getAttribute("href"),
    ).toBe("/events/david-anointed");
    // A lane ("who's on the board") links its peoples profile.
    expect(
      screen.getByRole("link", { name: "Israelites" }).getAttribute("href"),
    ).toBe("/peoples/israelites");
  });

  it("eraEntryCount sums cast + events + stories", () => {
    expect(eraEntryCount(richEra)).toBe(1 + 1 + 1 + 1 + 1);
    expect(eraEntryCount(thinEra)).toBe(0);
  });
});

const spine = [
  {
    id: "patriarchs",
    title: "The Patriarchs",
    hook: "Promises to a wandering family.",
    from: -1900,
    to: -1500,
    dating: "traditional" as const,
    order: 1,
    counts: { people: 3, peoples: 1, places: 2, events: 4, stories: 1 },
  },
  {
    id: "roman",
    title: "Roman Judaea",
    hook: "An eagle over the Temple.",
    from: -63,
    to: 135,
    dating: "anchored" as const,
    order: 2,
    counts: { people: 1, peoples: 0, places: 0, events: 0, stories: 0 },
  },
];

describe("EraSpine", () => {
  it("renders every segment in order with its era-page link and entry count", () => {
    render(<EraSpine spine={spine} />);
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    // Order preserved.
    expect(within(items[0]).getByText("The Patriarchs")).toBeTruthy();
    expect(within(items[1]).getByText("Roman Judaea")).toBeTruthy();
    // Links.
    expect(
      screen.getByRole("link", { name: /The Patriarchs/ }).getAttribute("href"),
    ).toBe("/eras/patriarchs");
    // Total entry count (3+1+2+4+1 = 11).
    expect(within(items[0]).getByText(/11 entries/)).toBeTruthy();
    // Singular "1 entry" for the roman segment (only 1 total).
    expect(within(items[1]).getByText(/1 entry/)).toBeTruthy();
  });

  it("marks a traditional (unanchored) era with the hatched dating ink", () => {
    render(<EraSpine spine={spine} />);
    const traditional = screen.getByRole("link", { name: /The Patriarchs/ });
    const anchored = screen.getByRole("link", { name: /Roman Judaea/ });
    // data-dating exposed for the ink treatment.
    expect(traditional.getAttribute("data-dating")).toBe("traditional");
    expect(anchored.getAttribute("data-dating")).toBe("anchored");
    // Uncertain datings carry the bronze hatch; anchored does not.
    expect(traditional.className).toContain("border-bronze");
    expect(traditional.getAttribute("style") ?? "").toContain("repeating-linear-gradient");
    expect(anchored.className).not.toContain("border-bronze");
  });

  it("renders nothing when the spine is empty", () => {
    const { container } = render(<EraSpine spine={[]} />);
    expect(container.firstChild).toBeNull();
  });
});

describe("EraChips", () => {
  const eras: EraRef[] = [
    { id: "united-monarchy", title: "United Monarchy", dating: "traditional" },
    { id: "roman", title: "Roman Judaea", dating: "anchored" },
  ];

  it("renders one linked chip per era on a fixture that has eras", () => {
    render(<EraChips eras={eras} />);
    expect(
      screen.getByRole("link", { name: /United Monarchy/ }).getAttribute("href"),
    ).toBe("/eras/united-monarchy");
    expect(
      screen.getByRole("link", { name: /Roman Judaea/ }).getAttribute("href"),
    ).toBe("/eras/roman");
  });

  it("renders nothing when the era list is empty", () => {
    const { container } = render(<EraChips eras={[]} />);
    expect(container.firstChild).toBeNull();
  });
});
