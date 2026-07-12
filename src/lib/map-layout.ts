import type { MapPlace } from "@/lib/projections/types";
import {
  FRAME_BOTTOM,
  FRAME_LEFT,
  FRAME_RIGHT,
  FRAME_TOP,
  inFrame,
  project,
} from "@/lib/geo/levant";

/**
 * Deterministic layout for the map: real places → SVG marks on the fixed
 * Levant frame, plus a simple label de-collision pass. NO randomness anywhere
 * — the same places always produce the same layout, so the render is stable and
 * unit-testable. Projection lives in geo/levant.ts; this module positions marks
 * and resolves label collisions on top of it.
 */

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
 * Split places into those that fall inside the geographic frame and those that
 * lie beyond it (rendered in the gutter, never dropped). Order is preserved.
 */
export function partitionPlaces(places: MapPlace[]): {
  within: MapPlace[];
  beyond: MapPlace[];
} {
  const within: MapPlace[] = [];
  const beyond: MapPlace[] = [];
  for (const p of places) {
    (inFrame(p.lat, p.lng) ? within : beyond).push(p);
  }
  return { within, beyond };
}

/**
 * Filter places to those referenced by an era. `eraId` of "all" (or falsy)
 * returns every place. Otherwise only places listed in `placesByEra[eraId]`
 * (the era's inherited-via-events place membership) survive. PURE.
 */
export function filterPlacesByEra(
  places: MapPlace[],
  eraId: string | null | undefined,
  placesByEra: Record<string, string[]>,
): MapPlace[] {
  if (!eraId || eraId === "all") return places;
  const allowed = new Set(placesByEra[eraId] ?? []);
  return places.filter((p) => allowed.has(p.id));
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
 * Lay out marks + labels for the IN-FRAME places. Each place is projected to
 * the fixed Levant frame; each label takes the first collision-free candidate
 * (visited in the given deterministic order) so it overlaps neither any marker
 * nor an already-placed label. If — pathologically — every candidate collides,
 * the last (furthest) candidate is used so the function is total.
 *
 * Beyond-frame places are NOT laid out here; the view docks them in the gutter.
 */
export function computeLabelLayout(places: MapPlace[]): MapLayout {
  const within = places.filter((p) => inFrame(p.lat, p.lng));

  const markers: PlacedMarker[] = within.map((place) => {
    const { x, y } = project(place.lat, place.lng);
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
      // Keep labels off the frame's outer edges where they would spill into the
      // gutter; treat that as a soft collision so the fan finds a better spot.
      const spills =
        cand.box.x < FRAME_LEFT - 4 ||
        cand.box.x + cand.box.width > FRAME_RIGHT + 4 ||
        cand.box.y < FRAME_TOP - 4 ||
        cand.box.y + cand.box.height > FRAME_BOTTOM + 4;
      if (!hitsMarker && !hitsLabel && !spills) {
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
