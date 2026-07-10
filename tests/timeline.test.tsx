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
    // The empty Egypt lane is quiet.
    expect(within(panel).getByText(/the sources go quiet\./i)).toBeTruthy();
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
