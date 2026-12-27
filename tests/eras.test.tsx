// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import type { EraProjection, EraRef } from "@/lib/projections/types";
import { EraView, eraEntryCount } from "@/components/EraView";
import { EraSpine } from "@/components/EraSpine";
import { EraChips } from "@/components/EraChip";
import { EraEventStrip } from "@/components/EraEventStrip";
import { EraIndex, type EraIndexEntry } from "@/components/EraIndex";
import { EraNotFound } from "@/components/EraNotFound";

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

describe("EraView cast ranking", () => {
  // A cast whose ALPHABETICAL order (Abner, David, Joab) inverts its
  // IMPORTANCE order (David ≫ Joab ≫ Abner). The old build sorted by id, so
  // Abner led; ranking by importanceOf must put David first.
  const castEra: EraProjection = {
    ...richEra,
    cast: {
      people: [
        { id: "abner", name: "Abner", type: "person", tagline: "Saul's general." },
        { id: "david", name: "David", type: "person", tagline: "The shepherd king." },
        { id: "joab", name: "Joab", type: "person", tagline: "David's commander." },
      ],
      peoples: [{ id: "israelites", name: "Israelites", type: "people" }],
      places: [{ id: "jerusalem", name: "Jerusalem", type: "place" }],
    },
  };
  const importance: Record<string, number> = { david: 500, joab: 80, abner: 20 };
  const importanceOf = (id: string) => importance[id] ?? 0;

  it("orders the People cast by importance, not alphabetically", () => {
    render(<EraView era={castEra} total={10} importanceOf={importanceOf} />);
    const region = screen.getByRole("region", { name: /the cast/i });
    const peopleLinks = within(region)
      .getAllByRole("link")
      .filter((l) => l.getAttribute("href")?.startsWith("/people/"));
    expect(peopleLinks.map((l) => l.getAttribute("href"))).toEqual([
      "/people/david",
      "/people/joab",
      "/people/abner",
    ]);
  });

  it("visually weights the top-ranked cast members (featured)", () => {
    // Four people so the feature band (top 3) leaves one un-featured.
    const fourPeople: EraProjection = {
      ...castEra,
      cast: {
        ...castEra.cast,
        people: [
          ...castEra.cast.people,
          { id: "michal", name: "Michal", type: "person", tagline: "Saul's daughter." },
        ],
      },
    };
    const imp = (id: string) => (id === "michal" ? 1 : importance[id] ?? 0);
    render(<EraView era={fourPeople} total={10} importanceOf={imp} />);
    const region = screen.getByRole("region", { name: /the cast/i });
    const byHref = (href: string) =>
      within(region)
        .getAllByRole("link")
        .find((l) => l.getAttribute("href") === href)!;
    // Top 3 by importance are featured; the 4th (lowest) is not.
    expect(byHref("/people/david").getAttribute("data-featured")).toBe("true");
    expect(byHref("/people/joab").getAttribute("data-featured")).toBe("true");
    expect(byHref("/people/abner").getAttribute("data-featured")).toBe("true");
    expect(byHref("/people/michal").getAttribute("data-featured")).not.toBe("true");
  });
});

describe("EraEventStrip", () => {
  const events: EraProjection["events"] = [
    { id: "z-later", name: "A later moment", from: -900, to: -900, certainty: "textual" },
    { id: "a-earlier", name: "An earlier moment", from: -1050, to: -1040, certainty: "attested" },
    { id: "m-middle", name: "A middle moment", from: -1000, to: -990, certainty: "debated" },
  ];

  it("renders the events in ascending date order regardless of input order", () => {
    render(<EraEventStrip events={events} />);
    const eventLinks = screen
      .getAllByRole("link")
      .filter((l) => l.getAttribute("href")?.startsWith("/events/"));
    expect(eventLinks.map((l) => l.getAttribute("href"))).toEqual([
      "/events/a-earlier",
      "/events/m-middle",
      "/events/z-later",
    ]);
  });

  it("links each event to its event page and shows its year", () => {
    render(<EraEventStrip events={events} />);
    expect(
      screen.getByRole("link", { name: "An earlier moment" }).getAttribute("href"),
    ).toBe("/events/a-earlier");
    expect(screen.getByText("1050 BCE")).toBeTruthy();
  });

  it("renders nothing when there are no events", () => {
    const { container } = render(<EraEventStrip events={[]} />);
    expect(container.firstChild).toBeNull();
  });
});

describe("EraIndex", () => {
  // Ten eras deliberately supplied OUT of order; the index must present them by
  // `order` (the spine order).
  const entries: EraIndexEntry[] = [
    { id: "roman", title: "Roman Judaea", order: 10 },
    { id: "patriarchs", title: "The Patriarchs", order: 1 },
    { id: "egypt", title: "Egypt & Exodus", order: 2 },
    { id: "conquest", title: "The Conquest", order: 3 },
    { id: "judges", title: "The Judges", order: 4 },
    { id: "united-monarchy", title: "United Monarchy", order: 5 },
    { id: "divided-kingdom", title: "The Divided Kingdom", order: 6 },
    { id: "exile", title: "The Exile", order: 7 },
    { id: "return", title: "Return & Second Temple", order: 8 },
    { id: "hellenistic", title: "The Hellenistic Age", order: 9 },
  ].map((e) => ({
    ...e,
    hook: `${e.title} hook.`,
    from: -1000,
    to: -900,
    dating: "traditional",
    cast: [{ id: `${e.id}-star`, name: `${e.title} Star`, type: "person" }],
    storyCount: 2,
  }));

  it("renders all ten eras in spine (order) order with era-page links", () => {
    render(<EraIndex entries={[...entries].sort((a, b) => b.order - a.order)} />);
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(10);
    // First and last reflect the spine order, not the supplied order.
    expect(within(items[0]).getByRole("link", { name: "The Patriarchs" })).toBeTruthy();
    expect(within(items[9]).getByRole("link", { name: "Roman Judaea" })).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "The Patriarchs" }).getAttribute("href"),
    ).toBe("/eras/patriarchs");
  });

  it("shows each era's hook, story count, and top cast", () => {
    render(<EraIndex entries={entries} />);
    const first = screen.getAllByRole("listitem")[0];
    expect(within(first).getByText(/The Patriarchs hook\./)).toBeTruthy();
    expect(within(first).getByText(/2 stories/)).toBeTruthy();
    expect(within(first).getByRole("link", { name: /The Patriarchs Star/ })).toBeTruthy();
  });

  it("renders nothing when there are no eras", () => {
    const { container } = render(<EraIndex entries={[]} />);
    expect(container.firstChild).toBeNull();
  });
});

describe("EraNotFound", () => {
  it("lists the eras as recovery suggestions instead of a bare 404", () => {
    render(<EraNotFound spine={spine} />);
    // Every known era is offered as a link.
    expect(
      screen.getByRole("link", { name: /The Patriarchs/ }).getAttribute("href"),
    ).toBe("/eras/patriarchs");
    expect(screen.getByRole("link", { name: /Roman Judaea/ })).toBeTruthy();
    // And a route back to the full index exists.
    expect(
      screen.getByRole("link", { name: /all eras/i }).getAttribute("href"),
    ).toBe("/after");
  });
});
