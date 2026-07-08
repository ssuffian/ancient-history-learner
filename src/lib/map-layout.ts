import type { MapPlace } from "@/lib/projections/types";

/**
 * Deterministic geometry for the map tablet: lat/lng → SVG x/y, and a simple
 * label de-collision pass. NO randomness anywhere — the same places always
 * produce the same layout, so the render is stable and unit-testable.
 */

// Layout constants (pixels).
export const WIDTH = 820;
export const HEIGHT = 600;
const PADDING_FRACTION = 0.06;
export const MARKER_RADIUS = 5;
export const MARKER_RADIUS_DEBATED = 6;

// Label metrics. Widths are ESTIMATED (jsdom has no text metrics); the estimate
// only needs to be consistent for de-collision to be reproducible.
const LABEL_FONT = 12.5;
const CHAR_W = LABEL_FONT * 0.56;
const LABEL_H = 17;
const LABEL_PAD_X = 4; // inner horizontal breathing room inside a label box
const GAP = 5; // marker-edge → label-box gap

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Bounds {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

export type LabelAnchor = "right" | "left" | "above" | "below" | "leader";

export interface PlacedMarker {
  place: MapPlace;
  x: number;
  y: number;
  r: number;
}

export interface PlacedLabel {
  placeId: string;
  text: string;
  box: Box;
  /** Baseline is drawn with dominantBaseline="middle" at (textX, textY). */
  textX: number;
  textY: number;
  textAnchor: "start" | "middle" | "end";
  anchor: LabelAnchor;
  /** When true, the label is offset from its marker and joined by a leader line. */
  leader: boolean;
  markerX: number;
  markerY: number;
}

export interface MapLayout {
  markers: PlacedMarker[];
  labels: PlacedLabel[];
}

/**
 * Bounding box over the places, padded ~6% each side. Degenerate spans (single
 * place, or all sharing a lat/lng) collapse to zero — guarded so downstream
 * division never divides by zero.
 */
export function boundingBox(places: MapPlace[]): Bounds {
  if (places.length === 0) {
    return { minLat: -1, maxLat: 1, minLng: -1, maxLng: 1 };
  }
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const p of places) {
    minLat = Math.min(minLat, p.lat);
    maxLat = Math.max(maxLat, p.lat);
    minLng = Math.min(minLng, p.lng);
    maxLng = Math.max(maxLng, p.lng);
  }
  const latSpan = maxLat - minLat;
  const lngSpan = maxLng - minLng;
  const latPad = latSpan > 0 ? latSpan * PADDING_FRACTION : 0.5;
  const lngPad = lngSpan > 0 ? lngSpan * PADDING_FRACTION : 0.5;
  return {
    minLat: minLat - latPad,
    maxLat: maxLat + latPad,
    minLng: minLng - lngPad,
    maxLng: maxLng + lngPad,
  };
}

/** Project lat/lng into SVG x/y within [0,W]x[0,H]. Latitude inverts for screen y. */
export function project(p: { lat: number; lng: number }, box: Bounds): { x: number; y: number } {
  const latSpan = box.maxLat - box.minLat;
  const lngSpan = box.maxLng - box.minLng;
  const x = lngSpan > 0 ? ((p.lng - box.minLng) / lngSpan) * WIDTH : WIDTH / 2;
  const y = latSpan > 0 ? ((box.maxLat - p.lat) / latSpan) * HEIGHT : HEIGHT / 2;
  return { x, y };
}

function estimateLabelWidth(text: string): number {
  return text.length * CHAR_W + LABEL_PAD_X * 2;
}

/** Strict AABB overlap (touching edges do NOT count as a collision). */
function intersects(a: Box, b: Box): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function markerBox(m: PlacedMarker): Box {
  return { x: m.x - m.r, y: m.y - m.r, width: m.r * 2, height: m.r * 2 };
}

interface Candidate {
  box: Box;
  anchor: LabelAnchor;
  textAnchor: "start" | "middle" | "end";
  textX: number;
  leader: boolean;
}

/**
 * Ordered placement candidates for one label, from most to least preferred:
 * the four adjacent anchors first (no leader), then a deterministic fan of
 * leader-line offsets at growing distance. The order is fixed, so the winning
 * placement is a pure function of the marker set.
 */
function candidatesFor(m: PlacedMarker, width: number): Candidate[] {
  const h = LABEL_H;
  const mid = m.y - h / 2;
  const out: Candidate[] = [];

  // Adjacent anchors (no leader line).
  out.push({
    anchor: "right",
    box: { x: m.x + m.r + GAP, y: mid, width, height: h },
    textAnchor: "start",
    textX: m.x + m.r + GAP + LABEL_PAD_X,
    leader: false,
  });
  out.push({
    anchor: "left",
    box: { x: m.x - m.r - GAP - width, y: mid, width, height: h },
    textAnchor: "end",
    textX: m.x - m.r - GAP - LABEL_PAD_X,
    leader: false,
  });
  out.push({
    anchor: "above",
    box: { x: m.x - width / 2, y: m.y - m.r - GAP - h, width, height: h },
    textAnchor: "middle",
    textX: m.x,
    leader: false,
  });
  out.push({
    anchor: "below",
    box: { x: m.x - width / 2, y: m.y + m.r + GAP, width, height: h },
    textAnchor: "middle",
    textX: m.x,
    leader: false,
  });

  // Leader-line fallbacks: 8 compass directions at growing distance. Fixed order.
  const dirs: { dx: number; dy: number }[] = [
    { dx: 1, dy: -1 },
    { dx: -1, dy: -1 },
    { dx: 1, dy: 1 },
    { dx: -1, dy: 1 },
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: -1 },
    { dx: 0, dy: 1 },
  ];
  for (const dist of [26, 38, 52, 68, 86, 108, 132]) {
    for (const { dx, dy } of dirs) {
      // Box centre sits `dist` from the marker along (dx,dy).
      const cx = m.x + dx * (dist + width / 2);
      const cy = m.y + dy * dist;
      const box = { x: cx - width / 2, y: cy - h / 2, width, height: h };
      out.push({
        anchor: "leader",
        box,
        textAnchor: "middle",
        textX: cx,
        leader: true,
      });
    }
  }
  return out;
}

/**
 * Place each place's label so it overlaps neither any marker nor an
 * already-placed label. Markers are visited in the given (deterministic) order;
 * each label takes the first collision-free candidate. If — pathologically —
 * every candidate collides, the last (furthest) candidate is used so the
 * function is total.
 */
export function computeLabelLayout(places: MapPlace[], box: Bounds): MapLayout {
  const markers: PlacedMarker[] = places.map((place) => {
    const { x, y } = project(place, box);
    return { place, x, y, r: place.debated ? MARKER_RADIUS_DEBATED : MARKER_RADIUS };
  });

  const markerBoxes = markers.map(markerBox);
  const placedBoxes: Box[] = [];
  const labels: PlacedLabel[] = [];

  for (const m of markers) {
    const width = estimateLabelWidth(m.place.name);
    const candidates = candidatesFor(m, width);

    let chosen = candidates[candidates.length - 1];
    for (const cand of candidates) {
      const hitsMarker = markerBoxes.some((mb) => intersects(cand.box, mb));
      const hitsLabel = placedBoxes.some((lb) => intersects(cand.box, lb));
      if (!hitsMarker && !hitsLabel) {
        chosen = cand;
        break;
      }
    }

    placedBoxes.push(chosen.box);
    labels.push({
      placeId: m.place.id,
      text: m.place.name,
      box: chosen.box,
      textX: chosen.textX,
      textY: chosen.box.y + chosen.box.height / 2,
      textAnchor: chosen.textAnchor,
      anchor: chosen.anchor,
      leader: chosen.leader,
      markerX: m.x,
      markerY: m.y,
    });
  }

  return { markers, labels };
}
