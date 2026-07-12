"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { MapPlace, MapProjection } from "@/lib/projections/types";
import {
  computeLabelLayout,
  filterPlacesByEra,
  partitionPlaces,
  type PlacedMarker,
} from "@/lib/map-layout";
import {
  COASTLINE,
  DEAD_SEA,
  EASTERN_DESERT,
  FRAME_BOTTOM,
  FRAME_H,
  FRAME_LEFT,
  FRAME_RIGHT,
  FRAME_TOP,
  FRAME_W,
  HEIGHT,
  HIGHLANDS,
  JORDAN_RIVER,
  SEA_OF_GALILEE,
  SEA_POLYGON,
  WATER_LABELS,
  WIDTH,
  beyondFrame,
  graticule,
  pathFromCoords,
  project,
} from "@/lib/geo/levant";
import { cn } from "@/lib/utils";
import { FigureFrame } from "@/components/FigureFrame";
import { StoryChip } from "@/components/StoryChip";

export interface MapEra {
  id: string;
  title: string;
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

export function MapView({
  projection,
  eras,
  placesByEra,
}: {
  projection: MapProjection;
  eras?: MapEra[];
  placesByEra?: Record<string, string[]>;
}) {
  const { places } = projection;
  const [era, setEra] = useState<string>("all");

  const filtered = useMemo(
    () => filterPlacesByEra(places, era, placesByEra ?? {}),
    [places, era, placesByEra],
  );
  const { within, beyond } = useMemo(() => partitionPlaces(filtered), [filtered]);
  const { markers, labels } = useMemo(() => computeLabelLayout(within), [within]);
  const markerById = useMemo(() => new Map(markers.map((m) => [m.place.id, m])), [markers]);

  // Dock beyond-frame places to the gutter, stacked per edge so several on one
  // side don't overprint. Deterministic: grouped by direction, sorted by name.
  const gutter = useMemo(() => layoutGutter(beyond), [beyond]);

  return (
    <div className="space-y-6">
      {eras && eras.length > 0 && (
        <EraFilter eras={eras} value={era} onChange={setEra} />
      )}

      <FigureFrame
        title="The Levant"
        legend={<Legend />}
        caption="Real coordinates on an equirectangular projection of the eastern Mediterranean — the Great Sea to the west, the Jordan rift with the Sea of Galilee, the river and the Dead Sea to the east. Dashed rings mark debated identifications; sites beyond the frame are docked at the edge with their bearing. Click a mark to open the place."
      >
        <svg
          width={WIDTH}
          height={HEIGHT}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label="Map of the Levant, showing places by coordinate against the coastline and the Jordan rift"
          className="mx-auto block max-w-full text-limestone"
        >
          <defs>
            <clipPath id="levant-frame">
              <rect x={FRAME_LEFT} y={FRAME_TOP} width={FRAME_W} height={FRAME_H} />
            </clipPath>
          </defs>

          {/* Basemap, clipped to the geographic frame. */}
          <g clipPath="url(#levant-frame)">
            {/* Faint land tints — highland spine + arid east/south. */}
            <path d={pathFromCoords(EASTERN_DESERT, true)} fill="var(--bronze)" fillOpacity={0.05} />
            <path d={pathFromCoords(HIGHLANDS, true)} fill="currentColor" fillOpacity={0.04} />

            <Graticule />

            {/* The Great Sea — the coastline closed across the frame's NW. */}
            <path
              d={pathFromCoords(SEA_POLYGON, true)}
              fill="var(--lapis)"
              fillOpacity={0.3}
            />
            {/* Crisp coastline over the fill. */}
            <path
              d={pathFromCoords(COASTLINE)}
              fill="none"
              stroke="var(--lapis)"
              strokeOpacity={0.85}
              strokeWidth={1.5}
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {/* The Jordan, drawn before the lakes it joins. */}
            <path
              d={pathFromCoords(JORDAN_RIVER)}
              fill="none"
              stroke="var(--lapis)"
              strokeOpacity={0.8}
              strokeWidth={1.75}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {/* Rift lakes. */}
            <path
              d={pathFromCoords(SEA_OF_GALILEE, true)}
              fill="var(--lapis)"
              fillOpacity={0.5}
              stroke="var(--lapis)"
              strokeOpacity={0.85}
              strokeWidth={1}
            />
            <path
              d={pathFromCoords(DEAD_SEA, true)}
              fill="var(--lapis)"
              fillOpacity={0.5}
              stroke="var(--lapis)"
              strokeOpacity={0.85}
              strokeWidth={1}
            />

            <WaterLabels />
          </g>

          {/* Frame border. */}
          <rect
            x={FRAME_LEFT}
            y={FRAME_TOP}
            width={FRAME_W}
            height={FRAME_H}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.18}
            strokeWidth={1}
          />
          <DegreeTicks />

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
                  className="pointer-events-none fill-limestone/90 font-prose"
                  fontSize={12.5}
                  paintOrder="stroke"
                  stroke="var(--basalt)"
                  strokeWidth={2.5}
                  strokeOpacity={0.55}
                >
                  {m?.place.name ?? l.text}
                </text>
              );
            })}
          </g>

          {/* Beyond-the-frame gutter. */}
          <g>
            {gutter.map((g) => (
              <GutterChip key={g.place.id} chip={g} />
            ))}
          </g>
        </svg>
      </FigureFrame>

      {/* Place cards: the map, read out. */}
      {filtered.length === 0 ? (
        <p className="font-prose text-sm italic text-foreground/60">
          No places are attached to events in this era.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((place) => (
            <PlaceCard key={place.id} place={place} />
          ))}
        </div>
      )}
    </div>
  );
}

// --- Gutter -----------------------------------------------------------------

interface GutterEntry {
  place: MapPlace;
  x: number;
  y: number;
  textAnchor: "start" | "middle" | "end";
  arrow: string; // arrow glyph pointing outward
  distanceLabel: string;
}

/** Arrow glyph for an outward direction. */
function arrowGlyph(dx: number, dy: number): string {
  if (dx > 0) return "→";
  if (dx < 0) return "←";
  if (dy > 0) return "↓";
  if (dy < 0) return "↑";
  return "•";
}

/**
 * Position beyond-frame chips against the frame border. Grouped by which edge
 * they exit, sorted by name, and stacked along that edge so they never
 * overprint. Deterministic.
 */
function layoutGutter(beyond: MapPlace[]): GutterEntry[] {
  const byEdge = new Map<string, MapPlace[]>();
  for (const p of beyond) {
    const b = beyondFrame(p.lat, p.lng);
    if (!b) continue;
    const key = `${Math.sign(b.arrow.dx)},${Math.sign(b.arrow.dy)}`;
    (byEdge.get(key) ?? byEdge.set(key, []).get(key)!).push(p);
  }

  const out: GutterEntry[] = [];
  for (const [, group] of byEdge) {
    const sorted = [...group].sort((a, b) => a.name.localeCompare(b.name));
    sorted.forEach((p, i) => {
      const b = beyondFrame(p.lat, p.lng)!;
      const step = 30;
      let x = b.edge.x;
      let y = b.edge.y;
      let textAnchor: "start" | "middle" | "end" = "middle";

      if (b.arrow.dx > 0) {
        // East edge: text runs right into the gutter, stacked vertically.
        x = FRAME_RIGHT + 8;
        y = clampEdge(b.edge.y + (i - (sorted.length - 1) / 2) * step, FRAME_TOP, FRAME_BOTTOM);
        textAnchor = "start";
      } else if (b.arrow.dx < 0) {
        x = FRAME_LEFT - 8;
        y = clampEdge(b.edge.y + (i - (sorted.length - 1) / 2) * step, FRAME_TOP, FRAME_BOTTOM);
        textAnchor = "end";
      } else if (b.arrow.dy > 0) {
        // South edge: text below, stacked horizontally.
        y = FRAME_BOTTOM + 22 + i * 20;
        x = clampEdge(b.edge.x, FRAME_LEFT + 40, FRAME_RIGHT - 40);
        textAnchor = "middle";
      } else {
        y = FRAME_TOP - 14 - i * 20;
        x = clampEdge(b.edge.x, FRAME_LEFT + 40, FRAME_RIGHT - 40);
        textAnchor = "middle";
      }

      out.push({
        place: p,
        x,
        y,
        textAnchor,
        arrow: arrowGlyph(b.arrow.dx, b.arrow.dy),
        distanceLabel: b.distanceLabel,
      });
    });
  }
  return out;
}

function clampEdge(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

function GutterChip({ chip }: { chip: GutterEntry }) {
  const { place, x, y, textAnchor, arrow, distanceLabel } = chip;
  const lead = textAnchor === "end" ? `${arrow} ` : "";
  const trail = textAnchor === "start" ? ` ${arrow}` : textAnchor === "middle" ? ` ${arrow}` : "";
  return (
    <g data-place-id={place.id} data-beyond="true">
      <title>{`${place.name} — ${distanceLabel}`}</title>
      <Link href={`/places/${place.id}`} aria-label={`${place.name}, ${distanceLabel}`}>
        <text
          x={x}
          y={y - 6}
          textAnchor={textAnchor}
          dominantBaseline="middle"
          className="fill-limestone/90 font-prose"
          fontSize={12}
          fontWeight={500}
        >
          {lead}
          {place.name}
          {trail}
        </text>
        <text
          x={x}
          y={y + 7}
          textAnchor={textAnchor}
          dominantBaseline="middle"
          className="fill-limestone/55 font-prose"
          fontSize={10}
        >
          {distanceLabel}
        </text>
      </Link>
    </g>
  );
}

// --- Marks + labels ---------------------------------------------------------

function Marker({ marker }: { marker: PlacedMarker }) {
  const { place, x, y, r } = marker;
  return (
    <g data-place-id={place.id} data-debated={place.debated ? "true" : "false"}>
      <title>{markerTitle(place)}</title>
      <Link href={`/places/${place.id}`} aria-label={place.name}>
        <circle
          cx={x}
          cy={y}
          r={r}
          fill={place.debated ? "none" : "currentColor"}
          fillOpacity={place.debated ? undefined : 0.92}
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

// --- Chrome -----------------------------------------------------------------

function EraFilter({
  eras,
  value,
  onChange,
}: {
  eras: MapEra[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="eyebrow">Show places active in</span>
      <div className="flex flex-wrap gap-1.5">
        <ChipButton active={value === "all"} onClick={() => onChange("all")}>
          All eras
        </ChipButton>
        {eras.map((e) => (
          <ChipButton key={e.id} active={value === e.id} onClick={() => onChange(e.id)}>
            {e.title}
          </ChipButton>
        ))}
      </div>
    </div>
  );
}

function ChipButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-full border px-3 py-1 text-sm transition-colors",
        active
          ? "border-lapis bg-lapis/10 text-lapis"
          : "border-[var(--limestone-line)] text-foreground/70 hover:bg-foreground/5",
      )}
    >
      {children}
    </button>
  );
}

/** A faint whole-degree graticule incised into the basalt, within the frame. */
function Graticule() {
  const { meridians, parallels } = graticule();
  return (
    <g>
      {meridians.map((m) => {
        const { x } = project(0, m.lng);
        return (
          <line
            key={`mer-${m.lng}`}
            x1={x}
            y1={FRAME_TOP}
            x2={x}
            y2={FRAME_BOTTOM}
            stroke="currentColor"
            strokeOpacity={0.06}
          />
        );
      })}
      {parallels.map((p) => {
        const { y } = project(p.lat, 0);
        return (
          <line
            key={`par-${p.lat}`}
            x1={FRAME_LEFT}
            y1={y}
            x2={FRAME_RIGHT}
            y2={y}
            stroke="currentColor"
            strokeOpacity={0.06}
          />
        );
      })}
    </g>
  );
}

/** Degree tick labels along the frame's bottom and left, in the gutter. */
function DegreeTicks() {
  const { meridians, parallels } = graticule();
  return (
    <g className="fill-limestone/40" fontSize={9}>
      {meridians.map((m) => {
        const { x } = project(0, m.lng);
        return (
          <text key={`mt-${m.lng}`} x={x} y={FRAME_BOTTOM + 12} textAnchor="middle">
            {m.label}
          </text>
        );
      })}
      {parallels.map((p) => {
        const { y } = project(p.lat, 0);
        return (
          <text key={`pt-${p.lat}`} x={FRAME_LEFT - 6} y={y} textAnchor="end" dominantBaseline="middle">
            {p.label}
          </text>
        );
      })}
    </g>
  );
}

/** Water body labels, set in the sea and beside the rift lakes. */
function WaterLabels() {
  return (
    <g className="pointer-events-none fill-lapis font-prose" fontStyle="italic">
      {WATER_LABELS.map((w) => {
        const { x, y } = project(w.lat, w.lng);
        return (
          <text
            key={w.text}
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={w.text === "The Great Sea" ? 13 : 10.5}
            fillOpacity={0.9}
          >
            {w.text}
          </text>
        );
      })}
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
      <span className="flex items-center gap-1.5 text-limestone/70">
        <svg width={16} height={16} aria-hidden>
          <rect x={2} y={4} width={12} height={8} fill="var(--lapis)" fillOpacity={0.4} />
        </svg>
        Water
      </span>
    </>
  );
}
