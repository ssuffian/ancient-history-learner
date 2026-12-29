"use client";

import { useEffect, useRef, useState } from "react";
import { HEIGHT, LAKES, LAND, project, RIVERS, WIDTH } from "@/lib/geo/near-east";
import { cn } from "@/lib/utils";
import type { TorahPlace } from "@/lib/torah/schema";

interface Mark { key: string; label: string; x: number; y: number; unsure: boolean; placeId: string; voice: string }
interface Box { x: number; y: number; w: number; h: number }

const SHAPE = 1.1; // width to height
const KM_PER_UNIT = 111.2 / 40; // the map draws 40 units to a degree of latitude

/** Faint names that say where on earth this is. Drawn only where there is room. */
const REGIONS = [
  { name: "Mediterranean Sea", lat: 33.2, lng: 31.6 }, { name: "Mediterranean", lat: 31.9, lng: 33.6 },
  { name: "Egypt", lat: 29.2, lng: 30 }, { name: "Nile Delta", lat: 30.9, lng: 31.1 }, { name: "Sinai", lat: 29.6, lng: 33.8 },
  { name: "Canaan", lat: 31.35, lng: 34.75 }, { name: "Red Sea", lat: 26.5, lng: 35 }, { name: "Dead Sea", lat: 31.25, lng: 35.9 },
  { name: "Arabia", lat: 27.5, lng: 40 }, { name: "Anatolia", lat: 38.8, lng: 36 },
  { name: "Euphrates", lat: 34.1, lng: 40.5 }, { name: "Tigris", lat: 34.3, lng: 44.4 }, { name: "Mesopotamia", lat: 32.9, lng: 43.6 },
].map((r) => ({ name: r.name, ...project(r.lat, r.lng) }));

/** Today's countries, to say where this is. */
const TODAY = [
  { name: "TURKEY", lat: 38.9, lng: 33.2 }, { name: "SYRIA", lat: 35, lng: 38.6 }, { name: "IRAQ", lat: 33.2, lng: 42.6 },
  { name: "IRAN", lat: 34.4, lng: 48 }, { name: "EGYPT", lat: 28.3, lng: 30.2 }, { name: "SAUDI ARABIA", lat: 27.6, lng: 41.5 },
  { name: "JORDAN", lat: 31.2, lng: 37 }, { name: "ISRAEL", lat: 31, lng: 34.8 }, { name: "CYPRUS", lat: 35.1, lng: 33.2 },
  { name: "KUWAIT", lat: 29.35, lng: 47.6 }, { name: "ARMENIA", lat: 40.5, lng: 45 },
  // Second positions, for close views that miss the first. Each country is named once.
  { name: "TURKEY", lat: 38.6, lng: 41 }, { name: "IRAQ", lat: 36.1, lng: 43.4 }, { name: "IRAN", lat: 37, lng: 46.4 }, { name: "IRAQ", lat: 31, lng: 44 },
].map((r) => ({ name: r.name, today: true, ...project(r.lat, r.lng) }));
const SEAS = ["Mediterranean Sea", "Red Sea", "Euphrates", "Tigris"];

const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

function marksFor(places: TorahPlace[]): Mark[] {
  return places.flatMap((p): Mark[] =>
    p.candidates.length > 0
      ? p.candidates.map((c) => ({
          key: `${p.id}-${c.name}`, label: `${c.name}?`, ...project(c.lat, c.lng), unsure: true, placeId: p.id, voice: p.voice,
        }))
      : [{ key: p.id, label: p.name, ...project(p.lat!, p.lng!), unsure: false, placeId: p.id, voice: p.voice }],
  );
}

/** The window onto the map that holds these marks, never tighter than `least` (110 is about 300 km). */
function frame(marks: Mark[], least = 110): Box {
  const xs = marks.map((m) => m.x);
  const ys = marks.map((m) => m.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const w = Math.min(WIDTH, Math.max(least, (x1 - x0) * 1.75, (y1 - y0) * 1.3 * SHAPE));
  const h = Math.min(HEIGHT, w / SHAPE);
  const clamp = (v: number, max: number) => Math.max(0, Math.min(v, max));
  return { x: clamp((x0 + x1) / 2 - w / 2, WIDTH - w), y: clamp((y0 + y1) / 2 - h / 2, HEIGHT - h), w, h };
}

/** The whole Near East, moved south only if a mark needs it. */
function wide(marks: Mark[]): Box {
  const h = WIDTH / SHAPE;
  const low = Math.max(...marks.map((m) => m.y)) + 40;
  return { x: 0, y: Math.max(0, Math.min(low - h, HEIGHT - h)), w: WIDTH, h };
}

/** Moves the window smoothly to its next target. Jumps for readers who ask for less motion. */
function useGlide(target: Box): Box {
  const [view, setView] = useState(target);
  const now = useRef(target);
  const { x, y, w, h } = target;
  useEffect(() => {
    const from = now.current;
    const to = { x, y, w, h };
    if (from.x === x && from.y === y && from.w === w && from.h === h) return;
    const still = !window.matchMedia || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let id = 0;
    let start: number | undefined;
    const step = (t: number) => {
      start ??= t;
      const p = still ? 1 : Math.min(1, (t - start) / 800);
      const e = 1 - (1 - p) ** 3;
      const mix = (a: number, b: number) => a + (b - a) * e;
      now.current = p === 1 ? to : { x: mix(from.x, x), y: mix(from.y, y), w: mix(from.w, w), h: mix(from.h, h) };
      setView(now.current);
      if (p < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [x, y, w, h]);
  return view;
}

/** Splits off places so distant that showing them would shrink the Torah's own places to a dot. */
function split(marks: Mark[]): { near: Mark[]; far: Mark[] } {
  const own = marks.filter((m) => m.voice === "torah");
  if (own.length < 3) return { near: marks, far: [] };
  const limit = frame(own).w * 2;
  const near = marks.filter((m) => m.voice === "torah" || frame([...own, m]).w <= limit);
  return { near, far: marks.filter((m) => !near.includes(m)) };
}

/**
 * Places on real outlines. Places nobody is sure of are dashed and carry a question mark.
 * With `focus`, the map shows the whole region ("wide") or closes in on the named places.
 */
export function NearEastMap({ places, active, title, className, focus }: {
  places: TorahPlace[]; active?: string; title: string; className?: string; focus?: "wide" | string[];
}) {
  const all = marksFor(places);
  const aim = Array.isArray(focus) ? all.filter((m) => focus.includes(m.placeId)) : [];
  const { near, far } = focus ? { near: all, far: [] } : split(all);
  // When every place is within a day or two on foot, come closer still, or the dots would pile up.
  const local = all.length > 1 && frame(all, 1).w < 60;
  // The target window decides where labels go, so they hold still while the map moves.
  const view = all.length === 0 ? { x: 0, y: 0, w: WIDTH, h: WIDTH / SHAPE } : !focus ? frame(near, local ? 45 : undefined) : aim.length === 0 ? wide(all) : frame(local ? all : aim, local ? 45 : 300);
  const seen = useGlide(view);
  if (all.length === 0) return null;
  const unit = view.w / 460; // one CSS pixel at the usual width
  const font = 13 * unit;
  const grow = seen.w / view.w; // keeps text and dots the same size on screen while moving
  const inView = (m: Mark) => m.x > view.x && m.x < view.x + view.w && m.y > view.y && m.y < view.y + view.h;
  const marks = near.filter(inView);

  const taken: Box[] = marks.map((m) => ({ x: m.x - 6 * unit, y: m.y - 6 * unit, w: 12 * unit, h: 12 * unit }));
  const labels = marks.map((m) => {
    const w = m.label.length * font * 0.56;
    const h = font * 1.25;
    const spots = [0, 1, -1, 2, -2, 3, -3].flatMap((row) => [
      { x: m.x + 10 * unit, y: m.y - h / 2 + row * h },
      { x: m.x - 10 * unit - w, y: m.y - h / 2 + row * h },
    ]);
    const fits = (s: { x: number; y: number }) =>
      s.x > view.x && s.x + w < view.x + view.w && s.y > view.y && s.y + h < view.y + view.h &&
      !taken.some((t) => overlaps({ ...s, w, h }, t));
    const spot = spots.find(fits) ?? spots[0];
    taken.push({ ...spot, w, h });
    return { ...spot, w, h, moved: Math.abs(spot.y + h / 2 - m.y) > h * 0.6 };
  });

  // A far place becomes a pointer on the edge nearest to it.
  const pointers = far.map((m) => {
    const [cx, cy] = [view.x + view.w / 2, view.y + view.h / 2];
    const km = Math.round((Math.hypot(m.x - cx, m.y - cy) * KM_PER_UNIT) / 100) * 100;
    const label = `${m.label}, about ${km.toLocaleString("en-US")} km`;
    const w = label.length * font * 0.56;
    const pad = 14 * unit;
    const t = Math.min((view.w / 2 - pad) / Math.abs(m.x - cx || 1e-6), (view.h / 2 - pad) / Math.abs(m.y - cy || 1e-6));
    const [x, y] = [cx + (m.x - cx) * t, cy + (m.y - cy) * t];
    const spot = { x: x - 12 * unit - w < view.x ? x + 12 * unit : x - 12 * unit - w, y: y - font * 0.6 };
    taken.push({ ...spot, w, h: font * 1.25 });
    return { key: m.key, voice: m.voice, on: active === m.placeId, label, x, y, textX: spot.x, turn: (Math.atan2(m.y - cy, m.x - cx) * 180) / Math.PI };
  });

  const whole = focus !== undefined && aim.length === 0;
  const names: { name: string; x: number; y: number; today?: boolean }[] = whole
    ? [...TODAY, ...REGIONS.filter((r) => SEAS.includes(r.name))]
    : focus ? [...REGIONS, ...TODAY] : REGIONS;
  const named = new Set<string>();
  const regions = names.flatMap((r) => {
    if (named.has(r.name)) return [];
    const size = font * 0.92;
    const w = r.name.length * size * (r.today ? 0.74 : 0.56);
    const box = { x: r.x - w / 2, y: r.y - size * 0.62, w, h: size * 1.25 };
    const inside = box.x > view.x && box.x + w < view.x + view.w && box.y > view.y && box.y + box.h < view.y + view.h;
    if (!inside || taken.some((t) => overlaps(box, t))) return [];
    taken.push(box);
    named.add(r.name);
    return [{ ...r, size }];
  });

  return (
    <svg
      viewBox={`${seen.x} ${seen.y} ${seen.w} ${seen.h}`}
      role="img"
      aria-label={`${title}: ${all.map((m) => m.label).join(", ")}`}
      className={cn("block h-auto w-full rounded-sm border border-[var(--limestone-line)] bg-[var(--map-water)]", className)}
    >
      <path d={LAND} fill="var(--map-land)" fillRule="evenodd" stroke="var(--map-line)" strokeWidth={0.8 * unit} />
      <path d={LAKES} fill="var(--map-water)" stroke="var(--map-line)" strokeWidth={0.5 * unit} />
      <path d={RIVERS} fill="none" stroke="var(--map-river)" strokeWidth={1.4 * unit} strokeLinejoin="round" />
      {regions.map((r) => (
        <text key={r.name} transform={grow === 1 ? undefined : `translate(${r.x} ${r.y}) scale(${grow}) translate(${-r.x} ${-r.y})`} x={r.x} y={r.y} textAnchor="middle" dominantBaseline="central" fontSize={r.size * (r.today ? 0.9 : 1)} fontStyle={r.today ? undefined : "italic"} letterSpacing={r.today ? r.size * 0.08 : undefined} fill="var(--foreground)" opacity={0.62}>
          {r.name}
        </text>
      ))}
      {pointers.map((p) => (
        <g key={p.key}>
          {p.on && <circle cx={p.x} cy={p.y} r={11 * unit} fill={`var(--voice-${p.voice})`} opacity={0.22} />}
          <path d={`M${7 * unit},0L${-5 * unit},${5.5 * unit}L${-5 * unit},${-5.5 * unit}Z`} transform={`translate(${p.x} ${p.y}) rotate(${p.turn})`} fill={`var(--voice-${p.voice})`} />
          <text
            x={p.textX} y={p.y} textAnchor="start" dominantBaseline="central" fontSize={font} fontWeight={p.on ? 700 : 500}
            fill="var(--foreground)" stroke="var(--map-land)" strokeWidth={3 * unit} paintOrder="stroke" strokeLinejoin="round"
          >
            {p.label}
          </text>
        </g>
      ))}
      {marks.map((m, i) => {
        const l = labels[i];
        const on = active === m.placeId;
        const color = `var(--voice-${m.voice})`;
        const right = l.x > m.x;
        const quiet = aim.length > 0 && !aim.includes(m);
        return (
          <g key={m.key} opacity={quiet ? 0.5 : undefined} transform={grow === 1 ? undefined : `translate(${m.x} ${m.y}) scale(${grow}) translate(${-m.x} ${-m.y})`}>
            {l.moved && (
              <line x1={m.x} y1={m.y} x2={right ? l.x : l.x + l.w} y2={l.y + l.h / 2} stroke={color} strokeWidth={0.8 * unit} opacity={0.6} />
            )}
            {on && <circle cx={m.x} cy={m.y} r={11 * unit} fill={color} opacity={0.22} />}
            <circle
              cx={m.x} cy={m.y} r={5 * unit}
              fill={m.unsure ? "var(--map-land)" : color} stroke={color} strokeWidth={1.6 * unit}
              strokeDasharray={m.unsure ? `${2.4 * unit} ${1.8 * unit}` : undefined}
            />
            <text
              x={right ? l.x : l.x + l.w} y={l.y + l.h / 2} textAnchor={right ? "start" : "end"} dominantBaseline="central"
              fontSize={font} fontWeight={on ? 700 : 500} fill="var(--foreground)"
              stroke="var(--map-land)" strokeWidth={3 * unit} paintOrder="stroke" strokeLinejoin="round"
            >
              {m.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
