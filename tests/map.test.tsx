// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MapView } from "@/components/MapView";
import type { MapProjection } from "@/lib/projections/types";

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
      scenes: [],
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
    const pleiadesLink = document.querySelector('a[href="https://pleiades.stoa.org/places/687915"]');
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
});
