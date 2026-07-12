// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { TimelineEvent, TimelineProjection } from "@/lib/projections/types";

// The board reads the moment cursor from `?at=` (and framework from `?fw=`) via
// useSearchParams. Mock next/navigation so the board renders outside an App
// Router context; `mockSearch` (mock-prefixed so vitest lets the hoisted
// factory close over it) supplies the query string per test.
let mockSearch = "";
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(mockSearch),
}));

import { TimelineBoard } from "@/components/TimelineBoard";

afterEach(cleanup);
beforeEach(() => {
  mockSearch = "";
});

const fixture: TimelineProjection = {
  lanes: [
    { id: "israelites", name: "Israelites" },
    { id: "philistines", name: "Philistines" },
    // An intentionally empty lane so we can assert the "quiet" state.
    { id: "egypt", name: "Egypt" },
  ],
  events: [
    {
      id: "david-anointed",
      name: "David anointed",
      laneId: "israelites",
      from: -1025,
      to: -1005,
      byFramework: { "low-chronology": { from: -1015, to: -995 } },
      certainty: "textual",
      provenance: "biblical",
      placeId: "bethlehem",
      placeName: "Bethlehem",
      participants: [
        { id: "david", name: "David", type: "person" },
        { id: "philistines", name: "Philistines", type: "people" },
      ],
    },
    {
      id: "battle-aphek",
      name: "Battle at Aphek",
      laneId: "philistines",
      from: -1050,
      to: -1050,
      certainty: "attested",
      provenance: "archaeological",
      placeId: "aphek",
      placeName: "Aphek",
      participants: [],
    },
    {
      id: "legendary-event",
      name: "Legendary event",
      laneId: "israelites",
      from: -1100,
      to: -1080,
      certainty: "unattested",
      provenance: "traditional",
      participants: [],
    },
  ],
  frameworks: [{ id: "low-chronology", label: "Low Chronology" }],
  eras: [],
};

// A projection carrying an era whose range extends past the events' extent, so
// zooming to it reveals a tick ("900 BCE") the default domain never shows.
const eraFixture: TimelineProjection = {
  ...fixture,
  eras: [
    {
      id: "monarchy",
      title: "United Monarchy",
      from: -1000,
      to: -850,
      dating: "anchored",
      order: 1,
    },
  ],
};

// Mirror the board's axis-domain math so tests can translate a target year into
// a click x-coordinate. Kept in lockstep with TimelineBoard's domain padding.
function domainOf(events: TimelineEvent[], framework: string | null) {
  let lo = Infinity;
  let hi = -Infinity;
  for (const e of events) {
    const r = framework && e.byFramework?.[framework] ? e.byFramework[framework] : e;
    lo = Math.min(lo, r.from);
    hi = Math.max(hi, r.to);
  }
  const span = Math.max(hi - lo, 1);
  const pad = Math.max(10, Math.round(span * 0.05));
  return { domainMin: lo - pad, domainMax: hi + pad };
}

/** Click the timeline track background at a given year. */
function clickTrackAtYear(year: number, framework: string | null = null) {
  const track = document.querySelector<SVGRectElement>("[data-timeline-track]");
  if (!track) throw new Error("timeline track not found");
  const { domainMin, domainMax } = domainOf(fixture.events, framework);
  const width = 1000;
  track.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width, height: 100, right: width, bottom: 100, x: 0, y: 0 }) as DOMRect;
  const clientX = ((year - domainMin) / (domainMax - domainMin)) * width;
  fireEvent.click(track, { clientX });
}

describe("TimelineBoard", () => {
  it("renders every lane name and every event name", () => {
    render(<TimelineBoard projection={fixture} />);
    expect(screen.getByText("Israelites")).toBeTruthy();
    expect(screen.getByText("Philistines")).toBeTruthy();
    expect(screen.getByText("Egypt")).toBeTruthy();
    expect(screen.getByText("David anointed")).toBeTruthy();
    expect(screen.getByText("Battle at Aphek")).toBeTruthy();
    expect(screen.getByText("Legendary event")).toBeTruthy();
  });

  it("toggling to a framework changes an event's date label", () => {
    const { container } = render(<TimelineBoard projection={fixture} />);
    const davidLabel = () =>
      [...container.querySelectorAll("title")].find((t) =>
        t.textContent?.startsWith("David anointed"),
      )?.textContent ?? "";

    expect(davidLabel()).toContain("1025 BCE");
    expect(davidLabel()).not.toContain("1015 BCE");

    fireEvent.click(screen.getByRole("button", { name: "Low Chronology" }));

    expect(davidLabel()).toContain("1015 BCE");
    expect(davidLabel()).not.toContain("1025 BCE");
  });

  it("unchecking a provenance filter removes the matching event from the DOM", () => {
    render(<TimelineBoard projection={fixture} />);
    expect(screen.queryByText("Battle at Aphek")).toBeTruthy();

    fireEvent.click(screen.getByRole("checkbox", { name: /archaeological/i }));

    expect(screen.queryByText("Battle at Aphek")).toBeNull();
    expect(screen.queryByText("David anointed")).toBeTruthy();
  });

  it("clicking the track sets the cursor and opens a Meanwhile card per lane", () => {
    render(<TimelineBoard projection={fixture} />);
    // No cursor yet → no panel.
    expect(screen.queryByRole("region", { name: /meanwhile/i })).toBeNull();

    // Click within the David-anointed range (-1025..-1005).
    clickTrackAtYear(-1015);

    const panel = screen.getByRole("region", { name: /meanwhile/i });
    // One card per lane.
    expect(within(panel).getAllByRole("listitem")).toHaveLength(3);
    // Israelites has an event spanning -1015 → "happening now".
    expect(within(panel).getByText(/happening now/i)).toBeTruthy();
    expect(within(panel).getByText("David anointed")).toBeTruthy();
    // The empty Egypt lane is quiet — same user-facing copy as the "beyond
    // living memory" silence, so the reader never sees two phrasings.
    expect(within(panel).getByText(/the sources are quiet here\./i)).toBeTruthy();
  });

  it("initializes the cursor and panel from the ?at= param on first render", () => {
    mockSearch = "at=-1010";
    render(<TimelineBoard projection={fixture} />);
    const panel = screen.getByRole("region", { name: /meanwhile/i });
    expect(panel).toBeTruthy();
    // Header carries the moment year as a chip.
    expect(within(panel).getByText("1010 BCE")).toBeTruthy();
  });

  it("event drawer 'Set cursor here' marks that event's lane as during", () => {
    render(<TimelineBoard projection={fixture} />);
    fireEvent.click(screen.getByText("David anointed"));

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("David anointed")).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: /set cursor here/i }));

    const panel = screen.getByRole("region", { name: /meanwhile/i });
    expect(within(panel).getByText(/happening now/i)).toBeTruthy();
    expect(within(panel).getByText("David anointed")).toBeTruthy();
  });

  it("event drawer routes participants/place by type and links the profile", () => {
    render(<TimelineBoard projection={fixture} />);
    fireEvent.click(screen.getByText("David anointed"));

    const dialog = screen.getByRole("dialog");
    // person participant → /people/<id>
    const david = within(dialog).getByRole("link", { name: "David" });
    expect(david.getAttribute("href")).toBe("/people/david");
    // peoples participant → /peoples/<id>
    const philistines = within(dialog).getByRole("link", { name: "Philistines" });
    expect(philistines.getAttribute("href")).toBe("/peoples/philistines");
    // place → /places/<id>, displayed by name
    const place = within(dialog).getByRole("link", { name: "Bethlehem" });
    expect(place.getAttribute("href")).toBe("/places/bethlehem");
    // "Open profile →" → /events/<id>
    const profileLink = within(dialog).getByRole("link", { name: /open profile/i });
    expect(profileLink.getAttribute("href")).toBe("/events/david-anointed");
  });

  it("renders no era band when the projection carries no eras", () => {
    const { container } = render(<TimelineBoard projection={fixture} />);
    expect(container.querySelector("[data-era-band]")).toBeNull();
  });

  it("draws an era band segment when eras are present", () => {
    const { container } = render(<TimelineBoard projection={eraFixture} />);
    expect(container.querySelector("[data-era-band]")).toBeTruthy();
    expect(container.querySelector('[data-era-segment="monarchy"]')).toBeTruthy();
  });

  it("arriving with ?era= zooms the axis to the era's range", () => {
    // Default domain (events -1100..-1005) never reaches -900.
    const { unmount } = render(<TimelineBoard projection={eraFixture} />);
    expect(screen.queryByText("900 BCE")).toBeNull();
    unmount();

    // Zoomed to the monarchy era (-1000..-850) → the -900 tick appears, and the
    // "Zoomed to era" affordance is shown.
    mockSearch = "era=monarchy";
    render(<TimelineBoard projection={eraFixture} />);
    expect(screen.getByText("900 BCE")).toBeTruthy();
    expect(document.querySelector('[data-era-zoom="monarchy"]')).toBeTruthy();
  });

  // --- Default window: never open empty -----------------------------------

  it("opens on the corpus extent, not a fixed 2000 BCE window", () => {
    render(<TimelineBoard projection={fixture} />);
    // The fixture corpus spans -1100..-1005 → the axis shows those centuries…
    expect(screen.getByText("1100 BCE")).toBeTruthy();
    expect(screen.getByText("1000 BCE")).toBeTruthy();
    // …and nothing anywhere near a hardcoded 2000 BCE opening.
    expect(screen.queryByText("2000 BCE")).toBeNull();
  });

  // --- Lane collapse --------------------------------------------------------

  it("collapses event-less lanes into a single quiet row and sorts active lanes by count", () => {
    render(<TimelineBoard projection={fixture} />);
    // Egypt (no events) is NOT a lane row — it lives in the quiet strip.
    const laneLabels = [...document.querySelectorAll("span[title]")].map(
      (el) => el.getAttribute("title"),
    );
    expect(laneLabels).toEqual(["Israelites", "Philistines"]); // 2 events, then 1
    expect(laneLabels).not.toContain("Egypt");
    // The quiet strip names it.
    expect(screen.getByText(/1 quiet lane/)).toBeTruthy();
    expect(screen.getByText("Egypt")).toBeTruthy();
  });

  it("shows an expand toggle when there are many quiet lanes", () => {
    const many: TimelineProjection = {
      ...fixture,
      lanes: [
        ...fixture.lanes,
        ...["a", "b", "c", "d", "e", "f", "g"].map((id) => ({
          id: `quiet-${id}`,
          name: `Quiet ${id.toUpperCase()}`,
        })),
      ],
    };
    render(<TimelineBoard projection={many} />);
    expect(screen.getByText(/8 quiet lanes/)).toBeTruthy();
    // Collapsed: the 7th+ names are elided behind (expand).
    expect(screen.queryByText("Quiet G")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /expand/i }));
    expect(screen.getByText("Quiet G")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /collapse/i }));
    expect(screen.queryByText("Quiet G")).toBeNull();
  });

  // --- In-lane overlap stacking ---------------------------------------------

  it("stacks time-overlapping events in one lane into distinct sub-rows", () => {
    const overlapping: TimelineProjection = {
      ...fixture,
      lanes: [{ id: "israelites", name: "Israelites" }],
      events: [
        {
          id: "war-1",
          name: "First war",
          laneId: "israelites",
          from: -1000,
          to: -950,
          certainty: "textual",
          provenance: "biblical",
          participants: [],
        },
        {
          id: "war-2",
          name: "Second war",
          laneId: "israelites",
          from: -980,
          to: -930,
          certainty: "textual",
          provenance: "biblical",
          participants: [],
        },
      ],
    };
    const { container } = render(<TimelineBoard projection={overlapping} />);
    const yOf = (name: string) => {
      const g = [...container.querySelectorAll('g[role="button"]')].find((el) =>
        el.getAttribute("aria-label")?.startsWith(name),
      );
      return g?.querySelector("rect")?.getAttribute("y");
    };
    expect(yOf("First war")).toBeTruthy();
    expect(yOf("Second war")).toBeTruthy();
    expect(yOf("First war")).not.toBe(yOf("Second war"));
  });

  // --- Honesty threshold (±75 years) ----------------------------------------

  const thresholdFixture: TimelineProjection = {
    lanes: [
      { id: "assyria", name: "Assyria" },
      { id: "aram", name: "Aram" },
    ],
    events: [
      {
        id: "far-off",
        name: "Far-off campaign",
        laneId: "assyria",
        from: -1200,
        to: -1190,
        certainty: "attested",
        provenance: "archaeological",
        participants: [],
      },
      {
        id: "near-raid",
        name: "Near raid",
        laneId: "aram",
        from: -1020,
        to: -1020,
        certainty: "textual",
        provenance: "biblical",
        participants: [],
      },
    ],
    frameworks: [],
    eras: [],
  };

  it("shows a nearest event 60 years away but stays silent past 75", () => {
    // Cursor at -1080: Assyria's nearest boundary is 110y away (silent);
    // Aram's is 60y away (shown, "60 years later").
    mockSearch = "at=-1080";
    render(<TimelineBoard projection={thresholdFixture} />);
    const panel = screen.getByRole("region", { name: /meanwhile/i });
    expect(within(panel).getByText(/60 years later/)).toBeTruthy();
    expect(within(panel).getByText("Near raid")).toBeTruthy();
    // Assyria's event is NOT reported — the lane says the sources are quiet.
    expect(within(panel).queryByText("Far-off campaign")).toBeNull();
    expect(within(panel).getByText(/the sources are quiet here\./i)).toBeTruthy();
    // Headline states the year and how many lanes answered.
    expect(within(panel).getByText("1080 BCE")).toBeTruthy();
    expect(within(panel).getByText(/1 of 2 lanes answered/i)).toBeTruthy();
  });

  it("an event exactly 80 years away is silenced, never '80 years later'", () => {
    // Cursor at -1100: Aram's event is 80y later (silent), Assyria's 90y
    // earlier (silent) → nobody answers.
    mockSearch = "at=-1100";
    render(<TimelineBoard projection={thresholdFixture} />);
    const panel = screen.getByRole("region", { name: /meanwhile/i });
    expect(within(panel).queryByText(/years later/)).toBeNull();
    expect(within(panel).queryByText(/years earlier/)).toBeNull();
    expect(within(panel).getAllByText(/the sources are quiet here\./i)).toHaveLength(2);
    expect(within(panel).getByText(/0 of 2 lanes answered/i)).toBeTruthy();
  });

  // --- Dating debates & filters disclosure ----------------------------------

  it("tucks chronology + filters behind a collapsed disclosure with framework sentences", () => {
    render(
      <TimelineBoard
        projection={fixture}
        frameworkNotes={[
          {
            id: "low-chronology",
            label: "Low Chronology",
            description: "Finkelstein's one-century downward revision of Iron Age dates.",
          },
        ]}
      />,
    );
    // The disclosure exists, labelled in plain words, and is collapsed by default.
    const details = document.querySelector("details");
    expect(details).toBeTruthy();
    expect(details!.open).toBe(false);
    expect(screen.getByText(/dating debates & filters/i)).toBeTruthy();
    // The framework's plain sentence is passed through.
    expect(
      screen.getByText(/one-century downward revision of Iron Age dates/),
    ).toBeTruthy();
    // No "Filters active" chip while everything is default.
    expect(screen.queryByText(/filters active/i)).toBeNull();

    // Switching to a non-default framework raises the chip.
    fireEvent.click(screen.getByRole("button", { name: "Low Chronology" }));
    expect(screen.getByText(/filters active/i)).toBeTruthy();
  });

  it("keeps 'tablet' and 'Every lane at once' out of the board chrome", () => {
    render(<TimelineBoard projection={fixture} />);
    expect(screen.queryByText(/tablet/i)).toBeNull();
    expect(screen.queryByText(/every lane at once/i)).toBeNull();
  });

  it("clicking the band segment zooms, and 'Clear era' restores the default", () => {
    const { container } = render(<TimelineBoard projection={eraFixture} />);
    // Not zoomed yet.
    expect(screen.queryByText("900 BCE")).toBeNull();
    expect(document.querySelector('[data-era-zoom="monarchy"]')).toBeNull();

    // Click the band segment → zoom in.
    fireEvent.click(container.querySelector('[data-era-segment="monarchy"]')!);
    expect(screen.getByText("900 BCE")).toBeTruthy();
    expect(document.querySelector('[data-era-zoom="monarchy"]')).toBeTruthy();

    // Clear era → back to the events-extent default.
    fireEvent.click(screen.getByRole("button", { name: /clear era/i }));
    expect(screen.queryByText("900 BCE")).toBeNull();
    expect(document.querySelector('[data-era-zoom="monarchy"]')).toBeNull();
  });
});

// --- Mobile: era-paged vertical layout ------------------------------------
//
// Below `md` the horizontal-scroll board is replaced by an era picker + a
// vertical, per-lane event list. The swap is gated on `matchMedia` (SSR-safe:
// the desktop board is what renders when no `matchMedia` says otherwise), so
// these tests install a matchMedia shim and restore it afterward — the shim
// must never leak into the desktop suite above.
describe("TimelineBoard — mobile (era-paged vertical layout)", () => {
  const realMatchMedia = window.matchMedia;

  function setViewport(mobile: boolean) {
    window.matchMedia = ((query: string) => ({
      matches: mobile,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
  }

  afterEach(() => {
    if (realMatchMedia) window.matchMedia = realMatchMedia;
    else delete (window as { matchMedia?: unknown }).matchMedia;
  });

  // Two eras that each contain events, so the era picker actually pages the
  // list. Spine order is by `order` (Settlement, then United Monarchy).
  const mobileFixture: TimelineProjection = {
    lanes: [
      { id: "israelites", name: "Israelites" },
      { id: "philistines", name: "Philistines" },
    ],
    events: [
      {
        id: "settlement",
        name: "Highland settlement",
        laneId: "israelites",
        from: -1200,
        to: -1150,
        certainty: "textual",
        provenance: "biblical",
        participants: [],
      },
      {
        id: "david-anointed",
        name: "David anointed",
        laneId: "israelites",
        from: -1025,
        to: -1005,
        certainty: "textual",
        provenance: "biblical",
        participants: [],
      },
      {
        id: "battle-aphek",
        name: "Battle at Aphek",
        laneId: "philistines",
        from: -1050,
        to: -1050,
        certainty: "attested",
        provenance: "archaeological",
        participants: [],
      },
    ],
    frameworks: [],
    eras: [
      { id: "settlement-era", title: "Settlement", from: -1250, to: -1100, dating: "debated", order: 1 },
      { id: "monarchy", title: "United Monarchy", from: -1100, to: -1000, dating: "anchored", order: 2 },
    ],
  };

  it("renders era chips and a per-era, per-lane vertical event list", () => {
    setViewport(true);
    const { container } = render(<TimelineBoard projection={mobileFixture} />);
    const mobile = container.querySelector<HTMLElement>("[data-timeline-mobile]");
    expect(mobile).toBeTruthy();

    // Era picker chips, in spine order.
    expect(within(mobile!).getByRole("button", { name: "Settlement" })).toBeTruthy();
    expect(within(mobile!).getByRole("button", { name: "United Monarchy" })).toBeTruthy();

    // Default era (Settlement, -1250..-1100) → its lane header, event, and a
    // left-aligned year chip. The events of the other era are not listed.
    expect(within(mobile!).getByText("Israelites")).toBeTruthy();
    expect(within(mobile!).getByText("Highland settlement")).toBeTruthy();
    expect(within(mobile!).getByText("1200 BCE")).toBeTruthy();
    expect(within(mobile!).queryByText("David anointed")).toBeNull();
    expect(within(mobile!).queryByText("Battle at Aphek")).toBeNull();

    // Paging to the next era swaps the list.
    fireEvent.click(within(mobile!).getByRole("button", { name: "United Monarchy" }));
    expect(within(mobile!).getByText("David anointed")).toBeTruthy();
    expect(within(mobile!).getByText("Battle at Aphek")).toBeTruthy();
    expect(within(mobile!).queryByText("Highland settlement")).toBeNull();
  });

  it("does not augment the desktop DOM when the viewport is not mobile", () => {
    setViewport(false);
    const { container } = render(<TimelineBoard projection={mobileFixture} />);
    // The mobile variant is absent entirely — the desktop board is untouched.
    expect(container.querySelector("[data-timeline-mobile]")).toBeNull();
    expect(container.querySelector("[data-timeline-track]")).toBeTruthy();
    // Every lane name still resolves uniquely, exactly as the desktop suite expects.
    expect(screen.getByText("Israelites")).toBeTruthy();
    expect(screen.getByText("Highland settlement")).toBeTruthy();
  });

  it("tapping an event's 'what else, then?' drops the same cursor as a board click", () => {
    setViewport(true);
    const { container } = render(<TimelineBoard projection={mobileFixture} />);
    const mobile = container.querySelector<HTMLElement>("[data-timeline-mobile]")!;

    // No cursor yet → no Meanwhile panel.
    expect(screen.queryByRole("region", { name: /meanwhile/i })).toBeNull();

    // Tap the meanwhile affordance on the default-era event (midpoint -1175).
    fireEvent.click(within(mobile).getByRole("button", { name: /what else, then/i }));

    // The single shared answer panel appears, cursored at the event's midpoint,
    // showing the tapped event as happening now — identical to a board click at
    // -1175 (both route through the board's cursor-drop).
    const panel = screen.getByRole("region", { name: /meanwhile/i });
    expect(within(panel).getByText("1175 BCE")).toBeTruthy();
    expect(within(panel).getByText("Highland settlement")).toBeTruthy();
    expect(within(panel).getByText(/happening now/i)).toBeTruthy();
  });
});
