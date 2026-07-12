// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MapView } from "@/components/MapView";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { buildMap } from "@/lib/projections/build";
import type { MapPlace, MapProjection } from "@/lib/projections/types";
import { computeLabelLayout, filterPlacesByEra, partitionPlaces } from "@/lib/map-layout";
import { inFrame } from "@/lib/geo/levant";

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

  it("renders the water basemap labels (the map reads as the Levant)", () => {
    render(<MapView projection={fixture} />);
    expect(screen.getByText("The Great Sea")).toBeTruthy();
    expect(screen.getByText("Dead Sea")).toBeTruthy();
    expect(screen.getByText("Sea of Galilee")).toBeTruthy();
  });

  it("handles a single-point projection without throwing", () => {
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

describe("beyond-the-frame gutter", () => {
  const spread: MapProjection = {
    places: [
      { id: "jerusalem", name: "Jerusalem", lat: 31.7767, lng: 35.2345, debated: false, eventIds: ["e1"], scenes: [] },
      { id: "babylon", name: "Babylon", lat: 32.5424, lng: 44.4211, debated: false, eventIds: ["e2"], scenes: [] },
      { id: "mount-sinai", name: "Mount Sinai", lat: 28.5395, lng: 33.9751, debated: false, eventIds: [], scenes: [] },
    ],
  };

  it("docks out-of-frame places at the edge instead of dropping them", () => {
    const { container } = render(<MapView projection={spread} />);
    const babylon = container.querySelector('[data-place-id="babylon"]');
    const sinai = container.querySelector('[data-place-id="mount-sinai"]');
    expect(babylon?.getAttribute("data-beyond")).toBe("true");
    expect(sinai?.getAttribute("data-beyond")).toBe("true");
    // The in-frame place is a plain marker, not a gutter chip.
    const jerusalem = container.querySelector('[data-place-id="jerusalem"]');
    expect(jerusalem?.getAttribute("data-beyond")).toBeNull();
    // Bearing + distance surface on the gutter chip.
    expect(screen.getAllByText(/km east/).length).toBeGreaterThan(0);
  });

  it("CORPUS: every place with coordinates renders somewhere (none silently dropped)", async () => {
    const kb = await loadKnowledgeBase(process.cwd());
    const graph = buildGraph(kb);
    const projection = buildMap(kb, graph);
    expect(projection.places.length).toBeGreaterThan(0);

    const { container } = render(<MapView projection={projection} />);
    for (const place of projection.places) {
      const el = container.querySelector(`[data-place-id="${place.id}"]`);
      expect(el, `place "${place.id}" must render as a marker or a gutter chip`).toBeTruthy();
      // Beyond-frame places carry the gutter flag; in-frame ones do not.
      const beyond = inFrame(place.lat, place.lng) ? null : "true";
      expect(el?.getAttribute("data-beyond")).toBe(beyond);
    }
  });
});

describe("era filter", () => {
  const places: MapPlace[] = fixture.places;
  const placesByEra: Record<string, string[]> = {
    judges: ["shiloh"],
    "united-monarchy": ["hebron"],
  };

  it('"all" (or falsy) returns every place', () => {
    expect(filterPlacesByEra(places, "all", placesByEra)).toHaveLength(3);
    expect(filterPlacesByEra(places, null, placesByEra)).toHaveLength(3);
    expect(filterPlacesByEra(places, undefined, placesByEra)).toHaveLength(3);
  });

  it("keeps only the places an era reaches", () => {
    const judges = filterPlacesByEra(places, "judges", placesByEra);
    expect(judges.map((p) => p.id)).toEqual(["shiloh"]);
    const monarchy = filterPlacesByEra(places, "united-monarchy", placesByEra);
    expect(monarchy.map((p) => p.id)).toEqual(["hebron"]);
  });

  it("an era with no places yields an empty list", () => {
    expect(filterPlacesByEra(places, "exile", placesByEra)).toHaveLength(0);
  });

  it("renders era filter chips when eras are supplied", () => {
    render(
      <MapView
        projection={fixture}
        eras={[{ id: "judges", title: "The Judges" }]}
        placesByEra={placesByEra}
      />,
    );
    expect(screen.getByText("All eras")).toBeTruthy();
    expect(screen.getByText("The Judges")).toBeTruthy();
  });
});

describe("map-layout de-collision (fixed Levant frame)", () => {
  // The Benjamin-hill-country failure mode: Jerusalem and its close northern
  // neighbours sit within ~0.1° of each other. On the FIXED frame that is a
  // handful of pixels, genuinely forcing the de-collision pass to walk past the
  // default "right" anchor — no auto-fit trickery needed.
  const clustered: MapProjection = {
    places: [
      { id: "jerusalem", name: "Jerusalem", lat: 31.7767, lng: 35.2345, debated: false, eventIds: [], scenes: [] },
      { id: "gibeah", name: "Gibeah", lat: 31.824, lng: 35.231, debated: true, eventIds: [], scenes: [] },
      { id: "ramah", name: "Ramah", lat: 31.85, lng: 35.232, debated: true, eventIds: [], scenes: [] },
      { id: "mizpah", name: "Mizpah", lat: 31.885, lng: 35.216, debated: true, eventIds: [], scenes: [] },
    ],
  };
  const ids = clustered.places.map((p) => p.id);

  it("proves the fixture forces collisions: the cluster projects within a label-width", () => {
    const { markers } = computeLabelLayout(clustered.places);
    expect(markers).toHaveLength(4);
    for (let i = 0; i < markers.length; i++) {
      for (let j = i + 1; j < markers.length; j++) {
        const dist = Math.hypot(markers[i].x - markers[j].x, markers[i].y - markers[j].y);
        expect(dist).toBeLessThan(50);
      }
    }
  });

  it("gives clustered labels distinct anchor coordinates and resolves the collision", () => {
    const { labels } = computeLabelLayout(clustered.places);
    expect(labels).toHaveLength(4);
    const keys = labels.map((l) => `${Math.round(l.textX)},${Math.round(l.textY)}`);
    expect(new Set(keys).size).toBe(labels.length);

    const nonDefaultAnchor = labels.some((l) => l.anchor !== "right");
    const usesLeader = labels.some((l) => l.leader);
    expect(nonDefaultAnchor || usesLeader).toBe(true);
  });

  it("produces no overlapping label boxes and no label/marker overlaps", () => {
    const { markers, labels } = computeLabelLayout(clustered.places);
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

  it("partitions in-frame vs beyond-frame places", () => {
    const { within, beyond } = partitionPlaces([
      ...clustered.places,
      { id: "babylon", name: "Babylon", lat: 32.5424, lng: 44.4211, debated: false, eventIds: [], scenes: [] },
    ]);
    expect(within.map((p) => p.id).sort()).toEqual([...ids].sort());
    expect(beyond.map((p) => p.id)).toEqual(["babylon"]);
  });

  it("exposes the de-collided anchors through the rendered component", () => {
    const { container } = render(<MapView projection={clustered} />);
    const texts = ids.map(
      (id) => container.querySelector(`text[data-label-for="${id}"]`) as SVGTextElement | null,
    );
    for (const el of texts) expect(el).toBeTruthy();
    const anchors = texts.map((el) => el?.getAttribute("data-anchor"));
    const nonDefault = anchors.some((a) => a !== "right");
    const leaderLines = container.querySelectorAll("line");
    expect(nonDefault || leaderLines.length > 0).toBe(true);
  });
});
