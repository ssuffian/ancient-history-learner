// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MapView } from "@/components/MapView";
import type { MapProjection } from "@/lib/projections/types";
import { boundingBox, computeLabelLayout } from "@/lib/map-layout";

afterEach(cleanup);

const fixture: MapProjection = {
  places: [
    {
      id: "hebron",
      name: "Hebron",
      lat: 31.53,
      lng: 35.1,
      region: "Judean hill country",
      pleiades: "687915",
      modernIdentification: {
        statement: "Commonly identified with Hebron / Al-Khalil.",
        certainty: "debated",
      },
      debated: true,
      eventIds: ["david-anointed-king-of-judah", "abraham-purchases-machpelah"],
      scenes: [],
    },
    {
      id: "shiloh",
      name: "Shiloh",
      lat: 32.05,
      lng: 35.29,
      region: "Ephraim hill country",
      modernIdentification: null,
      debated: false,
      eventIds: ["ark-at-shiloh"],
      scenes: [
        { storyId: "the-ark-narrative", storyTitle: "The Ark Narrative", eventId: "ark-at-shiloh", eventName: "The ark at Shiloh" },
        { storyId: "the-ark-narrative", storyTitle: "The Ark Narrative", eventId: "ark-taken", eventName: "The ark is taken" },
        { storyId: "samuels-call", storyTitle: "Samuel's Call", eventId: "samuel-called", eventName: "Samuel is called" },
      ],
    },
    {
      id: "jabesh-gilead",
      name: "Jabesh-gilead",
      lat: 32.42,
      lng: 35.65,
      region: "Gilead",
      modernIdentification: null,
      debated: false,
      eventIds: [],
      scenes: [],
    },
  ],
};

describe("MapView", () => {
  it("renders every place name and links each marker to its profile", () => {
    render(<MapView projection={fixture} />);
    expect(screen.getAllByText("Hebron").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Shiloh").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Jabesh-gilead").length).toBeGreaterThan(0);

    expect(document.querySelector('a[href="/places/hebron"]')).toBeTruthy();
    expect(document.querySelector('a[href="/places/shiloh"]')).toBeTruthy();
    expect(document.querySelector('a[href="/places/jabesh-gilead"]')).toBeTruthy();
  });

  it("flags the debated place distinctly and lists it in the legend", () => {
    const { container } = render(<MapView projection={fixture} />);
    const hebronMarker = container.querySelector('[data-place-id="hebron"]');
    expect(hebronMarker).toBeTruthy();
    expect(hebronMarker?.getAttribute("data-debated")).toBe("true");

    const shilohMarker = container.querySelector('[data-place-id="shiloh"]');
    expect(shilohMarker?.getAttribute("data-debated")).toBe("false");

    // Legend calls out the debated encoding.
    expect(screen.getAllByText(/debated/i).length).toBeGreaterThan(0);
  });

  it("shows the event count for a place with linked events", () => {
    const { container } = render(<MapView projection={fixture} />);
    const titles = [...container.querySelectorAll("title")].map((t) => t.textContent ?? "");
    const hebronTitle = titles.find((t) => t.startsWith("Hebron"));
    expect(hebronTitle).toContain("2 events");

    const shilohTitle = titles.find((t) => t.startsWith("Shiloh"));
    expect(shilohTitle).toContain("1 event");

    const jabeshTitle = titles.find((t) => t.startsWith("Jabesh-gilead"));
    expect(jabeshTitle).toContain("0 events");
  });

  it("includes a pleiades external link when present", () => {
    render(<MapView projection={fixture} />);
    const pleiadesLink = document.querySelector(
      'a[href="https://pleiades.stoa.org/places/687915"]',
    );
    expect(pleiadesLink).toBeTruthy();
  });

  it("handles a single-point / zero-span projection without throwing", () => {
    const single: MapProjection = {
      places: [
        {
          id: "solo",
          name: "Solo Place",
          lat: 31.5,
          lng: 35.1,
          debated: false,
          eventIds: [],
          scenes: [],
        },
      ],
    };
    expect(() => render(<MapView projection={single} />)).not.toThrow();
    expect(screen.getAllByText("Solo Place").length).toBeGreaterThan(0);
  });

  it("renders a deduped StoryChip per story for a place's scenes", () => {
    render(<MapView projection={fixture} />);
    // Shiloh has three scenes across TWO stories → two chips, one per story.
    const arkChips = document.querySelectorAll('a[href="/stories/the-ark-narrative"]');
    expect(arkChips.length).toBe(1);
    const callChips = document.querySelectorAll('a[href="/stories/samuels-call"]');
    expect(callChips.length).toBe(1);
    expect(screen.getByText("The Ark Narrative")).toBeTruthy();
    expect(screen.getByText("Samuel's Call")).toBeTruthy();
  });
});

describe("map-layout de-collision", () => {
  // Three tightly-clustered places with near-identical coordinates — the
  // Benjamin-hill-country failure mode. The layout must place their labels at
  // DISTINCT positions (no shared anchor coordinate).
  const clustered: MapProjection = {
    places: [
      { id: "gibeah", name: "Gibeah", lat: 31.824, lng: 35.231, debated: true, eventIds: [], scenes: [] },
      { id: "ramah", name: "Ramah", lat: 31.825, lng: 35.232, debated: true, eventIds: [], scenes: [] },
      { id: "mizpah", name: "Mizpah", lat: 31.826, lng: 35.23, debated: true, eventIds: [], scenes: [] },
    ],
  };

  it("gives clustered labels distinct anchor coordinates", () => {
    const box = boundingBox(clustered.places);
    const { labels } = computeLabelLayout(clustered.places, box);
    expect(labels).toHaveLength(3);
    const keys = labels.map((l) => `${Math.round(l.textX)},${Math.round(l.textY)}`);
    expect(new Set(keys).size).toBe(labels.length);
  });

  it("produces no overlapping label boxes and no label/marker overlaps", () => {
    const box = boundingBox(clustered.places);
    const { markers, labels } = computeLabelLayout(clustered.places, box);
    const overlap = (a: { x: number; y: number; width: number; height: number }, b: typeof a) =>
      a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

    for (let i = 0; i < labels.length; i++) {
      for (let j = i + 1; j < labels.length; j++) {
        expect(overlap(labels[i].box, labels[j].box)).toBe(false);
      }
      for (const m of markers) {
        const mb = { x: m.x - m.r, y: m.y - m.r, width: m.r * 2, height: m.r * 2 };
        expect(overlap(labels[i].box, mb)).toBe(false);
      }
    }
  });
});
