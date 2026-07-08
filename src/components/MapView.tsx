import Link from "next/link";
import type { MapPlace, MapProjection } from "@/lib/projections/types";
import {
  HEIGHT,
  WIDTH,
  boundingBox,
  computeLabelLayout,
  type PlacedMarker,
} from "@/lib/map-layout";
import { FigureFrame } from "@/components/FigureFrame";
import { StoryChip } from "@/components/StoryChip";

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

/** Unique stories a place hosts scenes for, in first-appearance order. */
function storiesFor(place: MapPlace): { id: string; title: string }[] {
  const seen = new Set<string>();
  const out: { id: string; title: string }[] = [];
  for (const s of place.scenes) {
    if (seen.has(s.storyId)) continue;
    seen.add(s.storyId);
    out.push({ id: s.storyId, title: s.storyTitle });
  }
  return out;
}

export function MapView({ projection }: { projection: MapProjection }) {
  const { places } = projection;
  const box = boundingBox(places);
  const { markers, labels } = computeLabelLayout(places, box);
  const markerById = new Map(markers.map((m) => [m.place.id, m]));

  return (
    <div className="space-y-8">
      {/* The tablet: a dark basalt survey slab with light marks. */}
      <FigureFrame
        title="The survey"
        legend={<Legend />}
        caption="A schematic survey, not a precise map — coordinates projected onto a flat grid. Dashed rings mark debated identifications; click a mark to open the place."
      >
        <svg
          width={WIDTH}
          height={HEIGHT}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label="Survey map of places, plotted by coordinate"
          className="mx-auto block max-w-full text-limestone"
        >
          <Graticule />

          {/* Leader lines first, so marks and labels sit on top. */}
          <g>
            {labels
              .filter((l) => l.leader)
              .map((l) => (
                <line
                  key={`leader-${l.placeId}`}
                  x1={l.markerX}
                  y1={l.markerY}
                  x2={l.textX}
                  y2={l.textY}
                  stroke="currentColor"
                  strokeOpacity={0.35}
                  strokeWidth={1}
                />
              ))}
          </g>

          {/* Marks. */}
          <g>
            {markers.map((m) => (
              <Marker key={m.place.id} marker={m} />
            ))}
          </g>

          {/* Labels, placed by the de-collision pass. */}
          <g>
            {labels.map((l) => {
              const m = markerById.get(l.placeId);
              return (
                <text
                  key={`label-${l.placeId}`}
                  data-label-for={l.placeId}
                  data-anchor={l.anchor}
                  data-label-x={Math.round(l.textX)}
                  data-label-y={Math.round(l.textY)}
                  x={l.textX}
                  y={l.textY}
                  textAnchor={l.textAnchor}
                  dominantBaseline="middle"
                  className="pointer-events-none fill-limestone/85 font-prose"
                  fontSize={12.5}
                >
                  {m?.place.name ?? l.text}
                </text>
              );
            })}
          </g>
        </svg>
      </FigureFrame>

      {/* Place cards: the survey, read out. */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {places.map((place) => (
          <PlaceCard key={place.id} place={place} />
        ))}
      </div>
    </div>
  );
}

function Marker({ marker }: { marker: PlacedMarker }) {
  const { place, x, y, r } = marker;
  return (
    <g
      data-place-id={place.id}
      data-debated={place.debated ? "true" : "false"}
    >
      <title>{markerTitle(place)}</title>
      <Link href={`/places/${place.id}`} aria-label={place.name}>
        <circle
          cx={x}
          cy={y}
          r={r}
          fill={place.debated ? "none" : "currentColor"}
          fillOpacity={place.debated ? undefined : 0.9}
          stroke="currentColor"
          strokeWidth={place.debated ? 1.75 : 1.25}
          strokeOpacity={place.debated ? 0.9 : 0.5}
          strokeDasharray={place.debated ? "3 2" : undefined}
        />
        {place.debated && (
          <text
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={8}
            fontWeight={700}
            className="fill-limestone"
          >
            ?
          </text>
        )}
      </Link>
    </g>
  );
}

function PlaceCard({ place }: { place: MapPlace }) {
  const stories = storiesFor(place);
  const mid = place.modernIdentification;
  return (
    <div className="flex flex-col gap-2 rounded-sm border border-[var(--limestone-line)] bg-background/40 px-4 py-3">
      {place.region ? <span className="eyebrow">{place.region}</span> : null}
      <Link
        href={`/places/${place.id}`}
        className="font-display text-lg font-medium leading-tight text-foreground hover:text-lapis"
      >
        {place.name}
      </Link>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-foreground/60">
        <span>{eventCountLabel(place.eventIds.length)}</span>
        {place.debated && (
          <span className="inline-flex items-center rounded-full border border-dashed border-bronze/50 px-1.5 py-0.5 text-xs text-bronze">
            debated identification
          </span>
        )}
      </div>

      {mid?.statement ? (
        <p className="font-prose text-sm italic text-foreground/70">{mid.statement}</p>
      ) : null}

      {stories.length > 0 && (
        <div className="mt-1 space-y-1">
          <span className="eyebrow">Scenes set here</span>
          <div className="flex flex-wrap gap-1.5">
            {stories.map((s) => (
              <StoryChip key={s.id} id={s.id} title={s.title} />
            ))}
          </div>
        </div>
      )}

      {place.pleiades && (
        <a
          href={`https://pleiades.stoa.org/places/${place.pleiades}`}
          target="_blank"
          rel="noreferrer"
          className="mt-auto pt-1 text-xs text-lapis underline-offset-2 hover:underline"
        >
          Pleiades {place.pleiades} ↗
        </a>
      )}
    </div>
  );
}

/** A faint survey graticule incised into the basalt. */
function Graticule() {
  const lines = [];
  const vstep = WIDTH / 8;
  for (let x = vstep; x < WIDTH; x += vstep) {
    lines.push(
      <line key={`v${x}`} x1={x} y1={0} x2={x} y2={HEIGHT} stroke="currentColor" strokeOpacity={0.07} />,
    );
  }
  const hstep = HEIGHT / 6;
  for (let y = hstep; y < HEIGHT; y += hstep) {
    lines.push(
      <line key={`h${y}`} x1={0} y1={y} x2={WIDTH} y2={y} stroke="currentColor" strokeOpacity={0.07} />,
    );
  }
  return (
    <g>
      <rect
        x={2}
        y={2}
        width={WIDTH - 4}
        height={HEIGHT - 4}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.15}
        strokeWidth={1}
      />
      {lines}
    </g>
  );
}

/** Legend for the tablet's legend slot. Marks are light; encoding is by stroke. */
function Legend() {
  return (
    <>
      <span className="flex items-center gap-1.5 text-limestone/70">
        <svg width={16} height={16} className="text-limestone" aria-hidden>
          <circle cx={8} cy={8} r={5} fill="currentColor" fillOpacity={0.9} />
        </svg>
        Identified
      </span>
      <span className="flex items-center gap-1.5 text-limestone/70">
        <svg width={16} height={16} className="text-limestone" aria-hidden>
          <circle
            cx={8}
            cy={8}
            r={5}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeDasharray="3 2"
          />
        </svg>
        Debated (?)
      </span>
    </>
  );
}
