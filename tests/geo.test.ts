import { describe, it, expect } from "vitest";
import {
  ANCHOR,
  DEAD_SEA,
  FRAME_BOTTOM,
  FRAME_LEFT,
  FRAME_RIGHT,
  FRAME_TOP,
  HEIGHT,
  LAT_MAX,
  LAT_MIN,
  LON_MAX,
  LON_MIN,
  LON_SCALE,
  SEA_OF_GALILEE,
  WIDTH,
  beyondFrame,
  haversineKm,
  inFrame,
  pathFromCoords,
  project,
} from "@/lib/geo/levant";

/** Average lat/lng of a polygon's vertices — a cheap centroid for shape checks. */
function centroid(pts: { lat: number; lng: number }[]) {
  const lat = pts.reduce((s, p) => s + p.lat, 0) / pts.length;
  const lng = pts.reduce((s, p) => s + p.lng, 0) / pts.length;
  return { lat, lng };
}

describe("levant projection", () => {
  it("uses a cos(midLat) longitude correction (< 1, ≈0.85)", () => {
    expect(LON_SCALE).toBeGreaterThan(0.8);
    expect(LON_SCALE).toBeLessThan(0.9);
  });

  it("projects the frame corners to the inner rectangle bounds", () => {
    const nw = project(LAT_MAX, LON_MIN);
    const se = project(LAT_MIN, LON_MAX);
    expect(nw.x).toBeCloseTo(FRAME_LEFT, 3);
    expect(nw.y).toBeCloseTo(FRAME_TOP, 3);
    expect(se.x).toBeCloseTo(FRAME_RIGHT, 3);
    expect(se.y).toBeCloseTo(FRAME_BOTTOM, 3);
    expect(WIDTH).toBeGreaterThan(FRAME_RIGHT);
    expect(HEIGHT).toBeGreaterThan(FRAME_BOTTOM);
  });

  it("places Jerusalem inside the frame at a sane relative position", () => {
    const jerusalem = project(31.7767, 35.2345);
    expect(jerusalem.x).toBeGreaterThan(FRAME_LEFT);
    expect(jerusalem.x).toBeLessThan(FRAME_RIGHT);
    expect(jerusalem.y).toBeGreaterThan(FRAME_TOP);
    expect(jerusalem.y).toBeLessThan(FRAME_BOTTOM);
  });

  it("orders known cities correctly: north is up, east is right", () => {
    const jerusalem = project(31.7767, 35.2345);
    const bethShan = project(32.504, 35.503); // north of Jerusalem
    const gath = project(31.702, 34.847); // west of Jerusalem
    const deadSeaShore = project(31.5, 35.5); // east of Jerusalem

    // Jerusalem is SOUTH of Beth-shan → larger screen y.
    expect(jerusalem.y).toBeGreaterThan(bethShan.y);
    // Jerusalem is EAST of Gath → larger screen x.
    expect(jerusalem.x).toBeGreaterThan(gath.x);
    // Jerusalem is WEST of the Dead Sea shore → smaller screen x.
    expect(jerusalem.x).toBeLessThan(deadSeaShore.x);
  });

  it("knows what is inside vs outside the frame", () => {
    expect(inFrame(31.7767, 35.2345)).toBe(true); // Jerusalem
    expect(inFrame(30.55, 31.95)).toBe(true); // Goshen (west edge, in band)
    expect(inFrame(32.5424, 44.4211)).toBe(false); // Babylon — far east
    expect(inFrame(28.5395, 33.9751)).toBe(false); // Mount Sinai — far south
  });
});

describe("beyond-the-frame gutter", () => {
  it("docks Babylon on the east edge with the right distance", () => {
    const b = beyondFrame(32.5424, 44.4211);
    expect(b).not.toBeNull();
    expect(b!.direction).toBe("east");
    expect(b!.km).toBe(870); // ≈869 km Jerusalem→Babylon, rounded to 10
    expect(b!.distanceLabel).toBe("870 km east");
    expect(b!.edge.x).toBeCloseTo(FRAME_RIGHT, 3); // clamped to the east border
    expect(b!.arrow).toEqual({ dx: 1, dy: 0 });
  });

  it("docks Mount Sinai on the south edge", () => {
    const s = beyondFrame(28.5395, 33.9751);
    expect(s).not.toBeNull();
    expect(s!.direction).toBe("south");
    expect(s!.edge.y).toBeCloseTo(FRAME_BOTTOM, 3);
    expect(s!.arrow).toEqual({ dx: 0, dy: 1 });
    expect(s!.km).toBeGreaterThan(300);
    expect(s!.km).toBeLessThan(450);
  });

  it("returns null for an in-frame point", () => {
    expect(beyondFrame(31.7767, 35.2345)).toBeNull();
  });

  it("anchors distances at Jerusalem (zero to itself)", () => {
    expect(haversineKm(ANCHOR, ANCHOR)).toBe(0);
  });
});

describe("basemap geometry", () => {
  it("aligns the Jordan rift lakes near 35.5°E", () => {
    expect(centroid(SEA_OF_GALILEE).lng).toBeCloseTo(35.5, 0);
    expect(centroid(DEAD_SEA).lng).toBeCloseTo(35.5, 0);
  });

  it("places the Sea of Galilee north (≈32.8°N) of the Dead Sea (≈31.5°N)", () => {
    const galilee = centroid(SEA_OF_GALILEE);
    const dead = centroid(DEAD_SEA);
    expect(galilee.lat).toBeGreaterThan(32.6);
    expect(galilee.lat).toBeLessThan(33.0);
    expect(dead.lat).toBeGreaterThan(31.3);
    expect(dead.lat).toBeLessThan(31.7);
    expect(galilee.lat).toBeGreaterThan(dead.lat);
  });

  it("builds an SVG path that begins with a move and projects its vertices", () => {
    const d = pathFromCoords(SEA_OF_GALILEE, true);
    expect(d.startsWith("M")).toBe(true);
    expect(d.endsWith("Z")).toBe(true);
    const first = project(SEA_OF_GALILEE[0].lat, SEA_OF_GALILEE[0].lng);
    expect(d).toContain(`M${first.x.toFixed(2)} ${first.y.toFixed(2)}`);
  });

  it("bounds the frame degrees sensibly (Goshen→Damascus band)", () => {
    expect(LON_MIN).toBeLessThan(32);
    expect(LON_MAX).toBeGreaterThanOrEqual(37);
    expect(LAT_MIN).toBeLessThanOrEqual(29);
    expect(LAT_MAX).toBeGreaterThanOrEqual(34);
  });
});
