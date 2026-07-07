import Link from "next/link";
import type { MapPlace, MapProjection } from "@/lib/projections/types";

// Deterministic layout constants (pixels).
const WIDTH = 800;
const HEIGHT = 600;
const PADDING_FRACTION = 0.05;
const MARKER_RADIUS = 6;
const MARKER_RADIUS_DEBATED = 7;

/**
 * Bounding box over a set of places, padded ~5% on each side. Degenerate
 * cases (a single place, or all places sharing a lat or lng) collapse a span
 * to zero — guarded here so downstream division never divides by zero.
 */
function boundingBox(places: MapPlace[]) {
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

/** Project a place's lat/lng into SVG x/y within [0,W]x[0,H]. Latitude inverts for screen y. */
function project(
  p: { lat: number; lng: number },
  box: { minLat: number; maxLat: number; minLng: number; maxLng: number },
): { x: number; y: number } {
  const latSpan = box.maxLat - box.minLat;
  const lngSpan = box.maxLng - box.minLng;
  const x = lngSpan > 0 ? ((p.lng - box.minLng) / lngSpan) * WIDTH : WIDTH / 2;
  const y = latSpan > 0 ? ((box.maxLat - p.lat) / latSpan) * HEIGHT : HEIGHT / 2;
  return { x, y };
}

function eventCountLabel(count: number): string {
  return count === 1 ? "1 event" : `${count} events`;
}

function markerTitle(place: MapPlace): string {
  const parts = [place.name];
  if (place.region) parts.push(place.region);
  parts.push(eventCountLabel(place.eventIds.length));
  if (place.debated) parts.push("debated identification");
  return parts.join(" — ");
}

export function MapView({ projection }: { projection: MapProjection }) {
  const { places } = projection;
  const box = boundingBox(places);

  return (
    <div className="space-y-4">
      <Legend />
      <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
        <svg
          width={WIDTH}
          height={HEIGHT}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label="Map of places"
          className="block max-w-full"
          style={{ maxWidth: "100%" }}
        >
          {/* Background + graticule */}
          <rect
            x={0}
            y={0}
            width={WIDTH}
            height={HEIGHT}
            className="fill-zinc-50 dark:fill-zinc-900"
          />
          <Graticule />

          {places.map((place) => {
            const { x, y } = project(place, box);
            const radius = place.debated ? MARKER_RADIUS_DEBATED : MARKER_RADIUS;
            return (
              <g
                key={place.id}
                data-place-id={place.id}
                data-debated={place.debated ? "true" : "false"}
                className="text-sky-700 dark:text-sky-400"
              >
                <title>{markerTitle(place)}</title>
                <Link href={`/places/${place.id}`} aria-label={place.name}>
                  <circle
                    cx={x}
                    cy={y}
                    r={radius}
                    fill={place.debated ? "none" : "currentColor"}
                    fillOpacity={place.debated ? undefined : 0.85}
                    stroke="currentColor"
                    strokeWidth={place.debated ? 2 : 1.5}
                    strokeDasharray={place.debated ? "3 2" : undefined}
                  />
                  {place.debated && (
                    <text
                      x={x}
                      y={y}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize={9}
                      fontWeight={700}
                      className="fill-current"
                    >
                      ?
                    </text>
                  )}
                  <text
                    x={x + radius + 5}
                    y={y}
                    dominantBaseline="middle"
                    fontSize={12}
                    className="fill-zinc-700 dark:fill-zinc-200"
                  >
                    {place.name}
                  </text>
                </Link>
              </g>
            );
          })}
        </svg>
      </div>

      <ul className="space-y-2 text-sm">
        {places.map((place) => (
          <li key={place.id} className="flex flex-wrap items-baseline gap-x-2">
            <Link
              href={`/places/${place.id}`}
              className="font-medium underline underline-offset-2"
            >
              {place.name}
            </Link>
            {place.region && (
              <span className="text-zinc-500 dark:text-zinc-400">{place.region}</span>
            )}
            <span className="text-zinc-500 dark:text-zinc-400">
              {eventCountLabel(place.eventIds.length)}
            </span>
            {place.debated && (
              <span className="rounded-full border border-dashed border-amber-600 px-1.5 py-0.5 text-xs text-amber-700 dark:border-amber-400 dark:text-amber-400">
                debated identification
              </span>
            )}
            {place.pleiades && (
              <a
                href={`https://pleiades.stoa.org/places/${place.pleiades}`}
                target="_blank"
                rel="noreferrer"
                className="text-zinc-500 underline underline-offset-2 dark:text-zinc-400"
              >
                Pleiades {place.pleiades}
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Graticule() {
  const lines = [];
  const step = WIDTH / 8;
  for (let x = step; x < WIDTH; x += step) {
    lines.push(
      <line
        key={`v${x}`}
        x1={x}
        y1={0}
        x2={x}
        y2={HEIGHT}
        stroke="currentColor"
        strokeOpacity={0.08}
      />,
    );
  }
  const vstep = HEIGHT / 6;
  for (let y = vstep; y < HEIGHT; y += vstep) {
    lines.push(
      <line
        key={`h${y}`}
        x1={0}
        y1={y}
        x2={WIDTH}
        y2={y}
        stroke="currentColor"
        strokeOpacity={0.08}
      />,
    );
  }
  return <g className="text-zinc-400 dark:text-zinc-600">{lines}</g>;
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-4 text-sm text-zinc-600 dark:text-zinc-400">
      <span className="font-medium">Legend:</span>
      <span className="flex items-center gap-1.5">
        <svg width={16} height={16} className="text-sky-700 dark:text-sky-400">
          <circle cx={8} cy={8} r={6} fill="currentColor" fillOpacity={0.85} />
        </svg>
        Identified place
      </span>
      <span className="flex items-center gap-1.5">
        <svg width={16} height={16} className="text-sky-700 dark:text-sky-400">
          <circle
            cx={8}
            cy={8}
            r={6}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeDasharray="3 2"
          />
        </svg>
        Debated identification (?)
      </span>
    </div>
  );
}
