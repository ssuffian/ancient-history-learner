/**
 * The Levant, honestly drawn.
 *
 * A fixed equirectangular projection over a Goshen→Damascus band of the eastern
 * Mediterranean, with a cos(midLat) correction so a degree of longitude is
 * compressed relative to a degree of latitude exactly as it is on the ground.
 * The basemap — coastline, the Jordan rift lakes, the river — is hand-authored
 * as real lat/lng vertices, run through the SAME `project()` the markers use.
 * Nothing here is pre-projected pixel art: the geometry is honest and testable.
 *
 * PURE + deterministic. No I/O, no randomness. Verified against the real
 * coastline: the smooth SW→NE sweep, the Nile-delta/Gaza dip, the Carmel
 * headland west of the coastal trend, and the Galilee→Jordan→Dead Sea rift
 * aligned near 35.5°E.
 */

export interface LatLng {
  lat: number;
  lng: number;
}

// --- The frame -------------------------------------------------------------
// A fixed window: Nile delta / Sinai in the south-west up to the Phoenician
// coast and the Damascus band in the north-east. Places outside it are not
// dropped — they surface in the beyond-the-frame gutter (see beyondFrame).
export const LON_MIN = 31.5;
export const LON_MAX = 37.5;
export const LAT_MIN = 29.0;
export const LAT_MAX = 34.5;

const MID_LAT = (LAT_MIN + LAT_MAX) / 2; // 31.75°
/** Longitude compression at the frame's mid-latitude (≈0.851). */
export const LON_SCALE = Math.cos((MID_LAT * Math.PI) / 180);

// Pixels. The inner (geographic) rectangle is sized so equal ground distance
// maps to equal pixels — the map is not stretched. The margin is the gutter
// where beyond-the-frame places dock with a direction + distance.
const PX_PER_DEG_LAT = 112;
export const MARGIN = 84;
export const FRAME_W = (LON_MAX - LON_MIN) * PX_PER_DEG_LAT * LON_SCALE;
export const FRAME_H = (LAT_MAX - LAT_MIN) * PX_PER_DEG_LAT;
export const WIDTH = FRAME_W + MARGIN * 2;
export const HEIGHT = FRAME_H + MARGIN * 2;

// The inner rectangle's screen bounds.
export const FRAME_LEFT = MARGIN;
export const FRAME_RIGHT = MARGIN + FRAME_W;
export const FRAME_TOP = MARGIN;
export const FRAME_BOTTOM = MARGIN + FRAME_H;

/**
 * Project a geographic point to SVG pixels. Equirectangular with a cos(midLat)
 * longitude correction; latitude inverts for screen y (north is up). Points
 * outside the frame project OUTSIDE the inner rectangle — callers decide what
 * to do with them (markers clip to the frame; beyondFrame docks them).
 */
export function project(lat: number, lng: number): { x: number; y: number } {
  const x = FRAME_LEFT + ((lng - LON_MIN) / (LON_MAX - LON_MIN)) * FRAME_W;
  const y = FRAME_TOP + ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * FRAME_H;
  return { x, y };
}

/** True when a point falls within the geographic frame (inclusive). */
export function inFrame(lat: number, lng: number): boolean {
  return lat >= LAT_MIN && lat <= LAT_MAX && lng >= LON_MIN && lng <= LON_MAX;
}

// --- Distance + direction (for the gutter) ---------------------------------

/**
 * Jerusalem — the region's focal point, and the origin distances are measured
 * from ("Babylon · 870 km east"). A neutral, meaningful anchor for this corpus.
 */
export const ANCHOR: LatLng = { lat: 31.7767, lng: 35.2345 };

const EARTH_KM = 6371;
const toRad = (d: number) => (d * Math.PI) / 180;

/** Great-circle distance in km between two points (haversine). */
export function haversineKm(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const la1 = toRad(a.lat);
  const la2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.sqrt(h));
}

export interface BeyondFrame {
  /** Compass word: "east", "south", "north-east"… */
  direction: string;
  /** Rounded great-circle distance from the anchor, e.g. 870. */
  km: number;
  /** Human string: "870 km east". */
  distanceLabel: string;
  /** Where the chip docks on the frame border (screen px). */
  edge: { x: number; y: number };
  /** Outward arrow direction in screen space (dx to the right, dy down). */
  arrow: { dx: number; dy: number };
}

/**
 * Describe an out-of-frame point for the gutter: the compass direction it lies
 * in (from which frame edges it exits), the distance from the anchor, and the
 * border point its chip should dock against with an outward arrow. Returns null
 * for points that are inside the frame.
 */
export function beyondFrame(lat: number, lng: number): BeyondFrame | null {
  if (inFrame(lat, lng)) return null;

  const ew = lng > LON_MAX ? "east" : lng < LON_MIN ? "west" : "";
  const ns = lat > LAT_MAX ? "north" : lat < LAT_MIN ? "south" : "";
  const direction = [ns, ew].filter(Boolean).join("-");

  const km = Math.round(haversineKm(ANCHOR, { lat, lng }) / 10) * 10;

  // Dock point: the point's projection, clamped to the inner rectangle border.
  const p = project(lat, lng);
  const edge = {
    x: Math.min(FRAME_RIGHT, Math.max(FRAME_LEFT, p.x)),
    y: Math.min(FRAME_BOTTOM, Math.max(FRAME_TOP, p.y)),
  };
  const arrow = {
    dx: ew === "east" ? 1 : ew === "west" ? -1 : 0,
    dy: ns === "south" ? 1 : ns === "north" ? -1 : 0,
  };

  return { direction, km, distanceLabel: `${km} km ${direction}`, edge, arrow };
}

// --- Basemap geometry (real lat/lng, projected on render) ------------------

/** Build an SVG path `d` from geographic vertices, projected through project(). */
export function pathFromCoords(points: LatLng[], close = false): string {
  if (points.length === 0) return "";
  const cmds = points.map((pt, i) => {
    const { x, y } = project(pt.lat, pt.lng);
    return `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`;
  });
  return cmds.join(" ") + (close ? " Z" : "");
}

const ll = (lat: number, lng: number): LatLng => ({ lat, lng });

/**
 * The Mediterranean coastline, south-west → north-east: the Nile-delta coast
 * enters at the west edge, dips along north Sinai, curves out at the Gaza
 * strip, then sweeps up the Levantine coast — noticeably west of the trend at
 * the Carmel headland (Haifa) — and on up the Phoenician coast past Tyre,
 * Sidon and Beirut to the northern edge. Vertices are real to ~±0.1°.
 */
export const COASTLINE: LatLng[] = [
  ll(31.45, 31.5), // Nile delta coast at the west edge (Damietta band)
  ll(31.4, 32.3), // Port Said
  ll(31.2, 33.2), // north Sinai coast (the dip)
  ll(31.15, 33.8), // El-Arish
  ll(31.28, 34.25), // Rafah — the Gaza strip curve begins
  ll(31.52, 34.44), // Gaza City
  ll(31.67, 34.55), // Ashkelon
  ll(31.8, 34.64), // Ashdod
  ll(32.05, 34.76), // Tel Aviv – Jaffa
  ll(32.33, 34.85), // Netanya
  ll(32.55, 34.905), // Caesarea
  ll(32.71, 34.94), // Atlit
  ll(32.83, 34.985), // Haifa / Carmel headland (west of the coastal trend)
  ll(32.9, 35.05), // into Haifa Bay
  ll(32.95, 35.08), // Akko
  ll(33.09, 35.11), // Rosh HaNikra headland
  ll(33.27, 35.2), // Tyre
  ll(33.56, 35.37), // Sidon
  ll(33.9, 35.51), // Beirut
  ll(34.12, 35.65), // Byblos
  ll(34.35, 35.78), // Tripoli
  ll(34.5, 35.9), // northern edge (north Lebanon coast)
];

/**
 * The sea polygon: the coastline, then closed across the top edge and down the
 * west edge so the whole north-western water body fills. Corners use frame
 * bounds (as lat/lng) so the fill tracks the frame exactly.
 */
export const SEA_POLYGON: LatLng[] = [
  ...COASTLINE,
  ll(LAT_MAX, LON_MIN), // north-west corner (west edge close is implicit)
];

/** Sea of Galilee (Kinneret): a small pear-shaped lake, wider in the north. */
export const SEA_OF_GALILEE: LatLng[] = [
  ll(32.9, 35.58),
  ll(32.88, 35.63),
  ll(32.83, 35.65),
  ll(32.78, 35.64),
  ll(32.72, 35.59),
  ll(32.75, 35.55),
  ll(32.82, 35.53),
  ll(32.88, 35.55),
];

/** The Dead Sea: elongated N–S, pinched at the Lisan peninsula (~31.43°N). */
export const DEAD_SEA: LatLng[] = [
  ll(31.78, 35.53), // north tip
  ll(31.76, 35.58),
  ll(31.55, 35.55),
  ll(31.46, 35.53),
  ll(31.43, 35.58), // Lisan (east)
  ll(31.42, 35.5), // pinch
  ll(31.3, 35.52),
  ll(31.16, 35.5), // south tip
  ll(31.2, 35.43),
  ll(31.42, 35.45), // pinch (west)
  ll(31.46, 35.42),
  ll(31.6, 35.44),
  ll(31.76, 35.46), // north-west
];

/** The Jordan, from the Galilee outflow south to the Dead Sea's north end. */
export const JORDAN_RIVER: LatLng[] = [
  ll(32.72, 35.59), // Galilee outflow
  ll(32.55, 35.56),
  ll(32.3, 35.55),
  ll(32.0, 35.54),
  ll(31.9, 35.52),
  ll(31.81, 35.53), // Dead Sea, north end
];

/**
 * Subtle land tints. The central highland spine (Hebron → Jerusalem → Samaria
 * ridge) and the arid east/south (Transjordan plateau + the Negev). Drawn very
 * faint — texture, not false precision.
 */
export const HIGHLANDS: LatLng[] = [
  ll(31.4, 34.95),
  ll(31.78, 35.05),
  ll(32.05, 35.12),
  ll(32.35, 35.15),
  ll(32.5, 35.25),
  ll(32.2, 35.3),
  ll(31.85, 35.32),
  ll(31.5, 35.28),
  ll(31.35, 35.1),
];

export const EASTERN_DESERT: LatLng[] = [
  ll(34.5, 35.9),
  ll(34.5, 37.5),
  ll(29.0, 37.5),
  ll(29.0, 35.6),
  ll(31.2, 35.6),
  ll(31.8, 35.55),
  ll(32.72, 35.62),
  ll(33.0, 35.7),
  ll(33.9, 35.6),
];

/** Water labels, placed in open water within the frame. */
export interface WaterLabel {
  text: string;
  lat: number;
  lng: number;
}
export const WATER_LABELS: WaterLabel[] = [
  { text: "The Great Sea", lat: 32.7, lng: 33.5 },
  { text: "Sea of Galilee", lat: 32.99, lng: 35.63 },
  // East of the river's mid-course, clear of the Judea label cluster.
  { text: "Jordan", lat: 32.25, lng: 35.75 },
  { text: "Dead Sea", lat: 31.35, lng: 35.85 },
];

/** Whole-degree graticule lines within the frame, for a surveyed feel. */
export function graticule(): {
  meridians: { lng: number; label: string }[];
  parallels: { lat: number; label: string }[];
} {
  const meridians: { lng: number; label: string }[] = [];
  for (let lng = Math.ceil(LON_MIN); lng <= Math.floor(LON_MAX); lng++) {
    meridians.push({ lng, label: `${lng}°E` });
  }
  const parallels: { lat: number; label: string }[] = [];
  for (let lat = Math.ceil(LAT_MIN); lat <= Math.floor(LAT_MAX); lat++) {
    parallels.push({ lat, label: `${lat}°N` });
  }
  return { meridians, parallels };
}
