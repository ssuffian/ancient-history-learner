"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as Press } from "react";
import { Minus, Pause, Play, Plus, X } from "lucide-react";
import { BOUNDS, HEIGHT, LAKES, LAND, project, RIVERS, WIDTH } from "@/lib/geo/ancient-world";
import { formatYear } from "@/lib/format";
import { FIRST, history, holds, LAST, outline, rooms, spanAt, type Shapes, type Window } from "@/lib/torah/territories";
import { cn } from "@/lib/utils";
import type { Territories, Territory } from "@/lib/torah/schema";
import type { PeopleAbout } from "@/lib/find/build";
import { Cites, type SourceNames } from "./Cites";
import { PeopleWindow } from "./PeopleWindow";
import { PillRow } from "./PillRow";
import { Words } from "./Words";

export interface MapPlace { name: string; lat: number; lng: number; href?: string; stories: { id: string; title: string; from: number; to: number }[] }
interface Spot { lat: number; lng: number; name?: string }

const STEP = 10;
/** A window from its north, west, east and south edges. */
function box(north: number, west: number, east: number, south: number): Window {
  const [a, b] = [project(north, west), project(south, east)];
  return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
}
const VIEWS = [
  { label: "Israel and its neighbors", window: box(34.3, 33.2, 37.6, 29.3) },
  { label: "Egypt to Iraq", window: box(38.2, 29.5, 49.5, 26.5) },
  { label: "Rome to Persia", window: box(44, 12, 62.5, 20) },
];
const span = (from: number, to: number) =>
  from < 0 && to < 0 ? `${-from}–${-to} BCE` : from > 0 ? `${from}–${to} CE` : `${formatYear(from)} – ${formatYear(to)}`;
/** The map has a first and a last year. Peoples do not begin or end there. */
const during = (from: number, to: number) =>
  from <= FIRST ? (to >= LAST ? "the whole time" : `until ${formatYear(to)}`) : to >= LAST ? `from ${formatYear(from)}, and still here when the map ends` : span(from, to);
const color = (hue: number) => `oklch(var(--land-l) var(--land-c) ${hue})`;
const label = (y: number) => (y === FIRST ? `${formatYear(y)} or earlier` : formatYear(y));
/** There is no year 0. */
const real = (y: number) => (y === 0 ? 1 : y);

/** Fits a window to the shape of the screen and keeps it on the map. */
function fit(v: Window, ratio: number): Window {
  const w = Math.max(60, Math.min(Math.max(v.w, v.h / ratio), WIDTH, HEIGHT / ratio));
  const h = w * ratio;
  const hold = (at: number, max: number) => Math.max(0, Math.min(at, max));
  return { x: hold(v.x + v.w / 2 - w / 2, WIDTH - w), y: hold(v.y + v.h / 2 - h / 2, HEIGHT - h), w, h };
}

export function PlacesMap({ territories, moments, places, sources, titles, about = {} }: {
  /** What each window says, by id. */
  about?: Record<string, PeopleAbout>;
  /** Story titles, by id. */
  titles: Record<string, string>;
  territories: Territory[]; moments: Territories["moments"]; places: MapPlace[]; sources: SourceNames;
}) {
  const [shapes, setShapes] = useState<Shapes | null>(null);
  const [failed, setFailed] = useState(false);
  const [year, setYear] = useState(-850);
  const [playing, setPlaying] = useState(false);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  /** The land a link asked for. It is shown above the others. */
  const [lead, setLead] = useState<string | null>(null);
  /** Whose window is open. */
  const [reading, setReading] = useState<string | null>(null);
  const [size, setSize] = useState({ w: 800, h: 560 });
  const [aim, setAim] = useState<Window>(VIEWS[1].window);
  const [still, setStill] = useState(aim);
  const frame = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(0);

  const ratio = size.h / size.w;
  const view = fit(aim, ratio);
  const unit = view.w / size.w; // one CSS pixel
  const byId = useMemo(() => new Map(territories.map((t) => [t.id, t])), [territories]);

  useEffect(() => {
    fetch("/geo/territories.json").then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then(setShapes, () => setFailed(true));
  }, []);

  useEffect(() => {
    const el = frame.current;
    if (!el || !window.ResizeObserver) return;
    const watch = new ResizeObserver(([e]) => { if (e.contentRect.width > 0) setSize({ w: e.contentRect.width, h: e.contentRect.height }); });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  // Names are placed again only when the map has come to rest.
  useEffect(() => {
    const id = setTimeout(() => setStill(aim), 140);
    return () => clearTimeout(id);
  }, [aim]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setYear((y) => Math.min(LAST, (y === 1 ? 0 : y) + STEP) || 1), 130);
    return () => clearInterval(id);
  }, [playing]);
  if (playing && year >= LAST) setPlaying(false);

  // Links such as #year=-701 and #who=assyria open the map at that point, and #about=assyria opens the window.
  const follow = useCallback(() => {
    const at = new URLSearchParams(window.location.hash.slice(1));
    const y = Number(at.get("year"));
    if (at.has("year") && y >= FIRST && y <= LAST) setYear(real(y));
    const open = at.get("about");
    setReading(open && about[open] ? open : null);
    const who = at.get("who") ?? open;
    const spans = who ? shapes?.[who] : undefined;
    if (!who || !spans) return;
    const [from, , rings] = spans.reduce((a, b) => (b[2].flat().length > a[2].flat().length ? b : a));
    setYear(real(from));
    setChosen(who);
    setLead(who);
    setSpot(null);
    const xs = rings.flatMap((r) => r.filter((_, i) => i % 2 === 0)).map((v) => v / 100);
    const ys = rings.flatMap((r) => r.filter((_, i) => i % 2 === 1)).map((v) => v / 100);
    const pad = Math.max(1.2, (Math.max(...xs) - Math.min(...xs)) * 0.2);
    setAim(box(Math.min(BOUNDS.north, Math.max(...ys) + pad), Math.max(BOUNDS.west, Math.min(...xs) - pad), Math.min(BOUNDS.east, Math.max(...xs) + pad), Math.max(BOUNDS.south, Math.min(...ys) - pad)));
    if (!open) top.current?.scrollIntoView?.({ block: "start" });
  }, [shapes, about]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [follow]);

  const now = useMemo(() => {
    if (!shapes) return [];
    return territories.flatMap((t) => { const s = spanAt(shapes[t.id], year); return s ? [{ t, rings: s[2], key: `${t.id}${s[0]}`, size: s[2].reduce((a, r) => a + r.length, 0) }] : []; });
  }, [shapes, territories, year]);
  const paths = useMemo(() => new Map(now.map((n) => [n.key, outline(n.rings)])), [now]);

  const told = places.filter((p) => p.stories.some((s) => s.from <= year && year <= s.to));
  const close = view.w < 450;
  const dots = useMemo(() => places.filter((p) => (close && p.href) || p.stories.some((s) => s.from <= year && year <= s.to))
    .map((p) => ({ ...p, ...project(p.lat, p.lng), told: p.stories.some((s) => s.from <= year && year <= s.to) }))
    .sort((a, b) => Number(b.told) - Number(a.told) || b.stories.length - a.stories.length), [places, close, year]);

  const [names, labels] = useMemo(() => {
    const v = fit(still, ratio);
    const px = v.w / size.w;
    const taken: Window[] = [];
    const clear = (b: Window) => b.x > v.x && b.x + b.w < v.x + v.w && b.y > v.y && b.y + b.h < v.y + v.h && !taken.some((t) => b.x < t.x + t.w && t.x < b.x + b.w && b.y < t.y + t.h && t.y < b.y + b.h);
    const lands = now.map((n) => ({ ...n, rooms: rooms(n.rings, v) })).filter((n) => n.rooms.length > 0)
      // Small lands first: a large one has other places for its name.
      .sort((a, b) => a.rooms[0].r - b.rooms[0].r)
      .flatMap((n) => {
        const best = n.rooms[0].r / px;
        if (best < 5) return [];
        const font = Math.max(11.5, Math.min(17, 9 + best / 8));
        const [w, h] = [n.t.name.length * font * 0.62 * px, font * 1.3 * px];
        const at = n.rooms.find((r) => r.r > n.rooms[0].r * 0.35 && clear({ x: r.x - w / 2, y: r.y - h / 2, w, h }));
        if (!at) return [];
        taken.push({ x: at.x - w / 2, y: at.y - h / 2, w, h });
        return [{ t: n.t, x: at.x, y: at.y, font }];
      });
    // Then places, where there is still room beside the dot. Stories told now come first.
    const beside = dots.flatMap((d) => {
      const [w, h] = [d.name.length * 6.6 * px, 15 * px];
      const right = { x: d.x + 5 * px, y: d.y - h / 2, w, h };
      const left = { ...right, x: d.x - 5 * px - w };
      const at = [right, left].find(clear);
      if (!at) return [];
      taken.push(at);
      return [{ name: d.name, x: at === right ? d.x + 7 * px : d.x - 7 * px, y: d.y, end: at === left }];
    });
    return [lands, beside];
  }, [now, dots, still, ratio, size.w]);

  const here = spot ? now.filter((n) => holds(n.rings, spot.lat, spot.lng)) : [];
  const past = useMemo(() => (spot && shapes ? history(shapes, spot.lat, spot.lng) : []), [spot, shapes]);
  const moment = moments.find((m) => m.year === year);
  const shown = lead ? byId.get(lead) : undefined;

  const go = (y: number) => { setPlaying(false); setYear(real(y)); };
  const zoom = (by: number, at?: { x: number; y: number }) => setAim(() => {
    const v = view;
    const w = Math.max(60, Math.min(v.w * by, WIDTH, HEIGHT / ratio));
    const [fx, fy] = at ? [(at.x - v.x) / v.w, (at.y - v.y) / v.h] : [0.5, 0.5];
    const h = w * ratio;
    return { x: v.x + fx * (v.w - w), y: v.y + fy * (v.h - h), w, h };
  });
  const onMap = (e: { clientX: number; clientY: number }) => {
    const r = frame.current!.getBoundingClientRect();
    return { x: view.x + (e.clientX - r.left) * unit, y: view.y + (e.clientY - r.top) * unit };
  };
  const reveal = () => { if (window.innerWidth < 1024) requestAnimationFrame(() => panel.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" })); };
  const pick = (p: { x: number; y: number }) => {
    const dot = dots.map((d) => ({ d, far: Math.hypot(d.x - p.x, d.y - p.y) / unit })).filter((d) => d.far < 16).sort((a, b) => a.far - b.far)[0]?.d;
    const zero = project(0, 0);
    const one = project(1, 1);
    setSpot(dot ? { lat: dot.lat, lng: dot.lng, name: dot.name } : { lat: (p.y - zero.y) / (one.y - zero.y), lng: (p.x - zero.x) / (one.x - zero.x) });
    setChosen(null);
    reveal();
  };

  const down = (e: Press) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (fingers.current.size === 0) moved.current = 0;
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const move = (e: Press) => {
    const was = fingers.current.get(e.pointerId);
    if (!was) return;
    const other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1];
    const to = { x: e.clientX, y: e.clientY };
    moved.current += Math.hypot(to.x - was.x, to.y - was.y) + (other ? 10 : 0);
    fingers.current.set(e.pointerId, to);
    if (moved.current < 6) return;
    if (other) {
      const before = Math.hypot(was.x - other.x, was.y - other.y);
      const after = Math.hypot(to.x - other.x, to.y - other.y);
      zoom(before / Math.max(after, 1), onMap({ clientX: (to.x + other.x) / 2, clientY: (to.y + other.y) / 2 }));
    } else setAim({ ...view, x: view.x - (to.x - was.x) * unit, y: view.y - (to.y - was.y) * unit });
  };
  const up = (e: Press) => {
    const known = fingers.current.delete(e.pointerId);
    if (known && e.type === "pointerup" && fingers.current.size === 0 && moved.current < 6) pick(onMap(e));
  };

  const card = (t: Territory) => (
    <div className="space-y-2 pb-1 text-sm leading-relaxed text-foreground/85">
      <p><Words text={t.text} /></p>
      <p className="text-foreground/70">{t.dates ?? (shapes?.[t.id] ? `On this map: ${during(real(shapes[t.id][0][0]), real(shapes[t.id].at(-1)![1]))}.` : "")}</p>
      {about[t.id] && <button type="button" aria-haspopup="dialog" onClick={() => setReading(t.id)} className="min-h-9 rounded-full border border-foreground/40 px-3 py-1.5 text-left font-medium text-foreground hover:border-foreground">Read more: {t.name}</button>}
      {t.stories.map((s) => <p key={s}>Story: <Link href={`/stories/${s}`} className="text-lapis underline underline-offset-2">{titles[s]}</Link></p>)}
      <Cites cites={t.cites} sources={sources} />
    </div>
  );
  const chip = (t: Territory) => <span aria-hidden className={cn("size-3.5 shrink-0 rounded-[3px] border-2", t.kind === "people" && "border-dashed")} style={{ borderColor: color(t.hue), background: `color-mix(in oklab, ${color(t.hue)} 45%, transparent)` }} />;
  const row = (t: Territory, note?: string) => (
    <li key={`${t.id}${note ?? ""}`}>
      <button type="button" aria-expanded={chosen === t.id} onClick={() => setChosen(chosen === t.id ? null : t.id)} className="flex min-h-10 w-full items-center gap-2.5 text-left font-medium hover:underline">
        {chip(t)}
        <span>{t.name}</span>
      </button>
      {chosen === t.id && card(t)}
    </li>
  );

  /** At a spot, everyone is described at once. There are only a few. */
  const resident = (t: Territory) => (
    <li key={t.id}>
      <h4 className="flex min-h-10 items-center gap-2.5 font-medium">{chip(t)}{t.name}</h4>
      {card(t)}
    </li>
  );

  const shut = () => {
    setReading(null);
    // So that the same link opens it again.
    if (window.location.hash.startsWith("#about")) window.history.replaceState(null, "", window.location.pathname + window.location.search);
  };

  return (
    <section aria-label="Map" ref={top} className="scroll-mt-2">
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-foreground/70">Look at</span>
        {VIEWS.map((v) => (
          <button key={v.label} type="button" onClick={() => setAim(v.window)} className="rounded-full border border-[var(--limestone-line)] px-3 py-1.5 hover:border-foreground/50">{v.label}</button>
        ))}
      </div>
      <div className="grid gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-4">
          <div ref={frame} className="relative -mx-4 h-[56svh] max-h-[42rem] min-h-80 overflow-hidden border-y border-[var(--limestone-line)] bg-[var(--map-water)] sm:mx-0 sm:rounded-sm sm:border-x lg:h-[68svh]">
            <svg
              viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} role="img" preserveAspectRatio="none"
              aria-label={`Map of ${label(year)}: ${now.map((n) => n.t.name).join(", ")}`}
              className="absolute inset-0 size-full cursor-pointer touch-none select-none"
              onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
              onWheel={(e) => { if (e.ctrlKey || e.metaKey) zoom(Math.exp(e.deltaY * 0.01), onMap(e)); }}
            >
              <defs><clipPath id="dry-land"><path d={LAND} clipRule="evenodd" /></clipPath></defs>
              <path d={LAND} fill="var(--map-land)" fillRule="evenodd" />
              <g clipPath="url(#dry-land)">
                {now.map((n) => {
                  const on = chosen === n.t.id || (!chosen && here.includes(n));
                  const quiet = (chosen !== null || here.length > 0) && !on;
                  return (
                    <path
                      key={n.t.id} data-land={n.t.id} d={paths.get(n.key)} fillRule="evenodd" fill={color(n.t.hue)} fillOpacity={quiet ? 0.16 : on ? 0.6 : 0.4}
                      stroke={color(n.t.hue)} strokeOpacity={quiet ? 0.4 : 1} strokeWidth={(on ? 2.4 : 1.3) * unit} strokeDasharray={n.t.kind === "people" ? `${4 * unit} ${3 * unit}` : undefined}
                    />
                  );
                })}
              </g>
              <path d={LAKES} fill="var(--map-water)" />
              <path d={RIVERS} fill="none" stroke="var(--map-river)" strokeWidth={1.2 * unit} strokeLinejoin="round" />
              <path d={LAND} fill="none" stroke="var(--map-line)" strokeWidth={0.8 * unit} />
              {names.map((n) => (
                <text key={n.t.id} x={n.x} y={n.y} textAnchor="middle" dominantBaseline="central" fontSize={n.font * unit} fontWeight={600} fontStyle={n.t.kind === "people" ? "italic" : undefined} fill="var(--foreground)" stroke="var(--map-land)" strokeOpacity={0.75} strokeWidth={3 * unit} paintOrder="stroke" strokeLinejoin="round" opacity={chosen && chosen !== n.t.id ? 0.45 : 1}>{n.t.name}</text>
              ))}
              {dots.map((d) => (
                <g key={d.name} data-dot={d.name}>
                  <circle cx={d.x} cy={d.y} r={(d.told ? 4 : 3) * unit} fill={d.told ? "var(--foreground)" : "var(--map-land)"} stroke="var(--foreground)" strokeWidth={1.2 * unit} />
                </g>
              ))}
              {labels.map((l) => (
                <text key={l.name} data-place={l.name} x={l.x} y={l.y} textAnchor={l.end ? "end" : undefined} dominantBaseline="central" fontSize={11.5 * unit} fill="var(--foreground)" stroke="var(--map-land)" strokeWidth={3 * unit} paintOrder="stroke" strokeLinejoin="round">{l.name}</text>
              ))}
              {spot && <circle cx={project(spot.lat, spot.lng).x} cy={project(spot.lat, spot.lng).y} r={9 * unit} fill="none" stroke="var(--foreground)" strokeWidth={2.5 * unit} />}
            </svg>
            <p className="pointer-events-none absolute left-3 top-3 rounded-sm bg-background/90 px-2.5 py-1 font-display text-xl font-semibold tabular-nums">{formatYear(year)}</p>
            <div className="absolute right-3 top-3 flex flex-col overflow-hidden rounded-sm border border-[var(--limestone-line)] bg-background">
              <button type="button" aria-label="Closer" onClick={() => zoom(0.62)} className="grid size-10 place-items-center"><Plus className="size-4" aria-hidden /></button>
              <button type="button" aria-label="Farther" onClick={() => zoom(1.6)} className="grid size-10 place-items-center border-t border-[var(--limestone-line)]"><Minus className="size-4" aria-hidden /></button>
            </div>
            {!shapes && <p className="absolute inset-x-0 bottom-4 text-center text-sm">{failed ? "The map could not load. Everyone on it is listed below." : "Drawing the map…"}</p>}
          </div>

          <div className="flex items-center gap-3">
            <button type="button" onClick={() => { if (!playing && year >= LAST) setYear(FIRST); setPlaying(!playing); }} aria-label={playing ? "Stop" : "Play through time"} className="grid size-11 shrink-0 place-items-center rounded-full bg-foreground text-background">
              {playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
            </button>
            <div className="min-w-0 flex-1">
              <input type="range" min={FIRST} max={LAST} step={1} value={year} aria-label="Year" aria-valuetext={formatYear(year)} onChange={(e) => go(Number(e.target.value))}
                onKeyDown={(e) => { const by = { ArrowLeft: -STEP, ArrowDown: -STEP, ArrowRight: STEP, ArrowUp: STEP }[e.key]; if (by) { e.preventDefault(); go(Math.max(FIRST, Math.min(LAST, year + by))); } }}
                className="h-8 w-full accent-[var(--foreground)]" />
              <div aria-hidden className="relative h-4 text-xs tabular-nums text-foreground/70">
                {[-2000, -1500, -1000, -500, 1, 500].map((y) => <span key={y} className={cn("absolute whitespace-nowrap", (y === -1500 || y === -500) && "hidden sm:inline", y > FIRST && "-translate-x-1/2")} style={{ left: `${((y - FIRST) / (LAST - FIRST)) * 100}%` }}>{formatYear(y)}</span>)}
              </div>
            </div>
          </div>

          <PillRow at={moment?.year}>
            <ul aria-label="Moments" className="flex w-max gap-2 lg:w-auto lg:flex-wrap">
              {moments.map((m) => (
                <li key={m.year}><button type="button" aria-pressed={m.year === year} onClick={() => go(m.year)} className={cn("rounded-full border px-3 py-1.5 text-sm whitespace-nowrap", m.year === year ? "border-foreground bg-foreground text-background" : "border-[var(--limestone-line)] hover:border-foreground/50")}>{m.title}</button></li>
              ))}
            </ul>
          </PillRow>
          {moment && (
            <p className="max-w-2xl leading-relaxed text-foreground/85">
              <strong className="font-semibold text-foreground">{formatYear(moment.year)}.</strong> <Words text={moment.text} />{" "}
              {moment.story && <Link href={`/stories/${moment.story}`} className="text-lapis underline underline-offset-2">{titles[moment.story] ? `Story: ${titles[moment.story]}` : "Read the story"}</Link>}
            </p>
          )}
          <p className="max-w-2xl text-sm leading-relaxed text-foreground/70">Solid edge: a kingdom or empire, with borders as historians draw them. Dashed edge: a rough guess, drawn by us, of where a people lived.</p>
        </div>

        <div ref={panel} aria-live="polite" className="scroll-mb-4 space-y-5">
          {spot ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display text-2xl font-semibold tracking-tight">{spot.name ?? "Who lived here?"}</h2>
                <button type="button" onClick={() => { setSpot(null); setChosen(null); }} aria-label="Clear the spot" className="-mt-1 grid size-10 shrink-0 place-items-center text-foreground/70"><X className="size-5" aria-hidden /></button>
              </div>
              <div>
                <h3 className="mb-1 text-sm font-semibold text-foreground/70">In {formatYear(year)}</h3>
                {here.length > 0 ? <ul className="space-y-3">{here.map((n) => resident(n.t))}</ul> : <p className="text-sm leading-relaxed text-foreground/85">Nobody on our list. That does not mean that nobody lived here.</p>}
              </div>
              {(() => {
                const p = places.find((x) => x.name === spot.name);
                return p && (p.href || p.stories.length > 0) ? (
                  <ul className="space-y-1.5 text-sm">
                    {p.href && <li><Link href={p.href} className="text-lapis underline underline-offset-2">About {p.name}</Link></li>}
                    {p.stories.map((s) => <li key={s.id}>Story: <Link href={`/stories/${s.id}`} className="text-lapis underline underline-offset-2">{s.title}</Link></li>)}
                  </ul>
                ) : null;
              })()}
              {past.length > 0 && (
                <div>
                  <h3 className="mb-1 text-sm font-semibold text-foreground/70">Who the map shows here, {formatYear(FIRST)} to {formatYear(LAST)}</h3>
                  <ol className="border-l-2 border-[var(--limestone-line)] pl-3">
                    {past.map((h) => {
                      const t = byId.get(h.id)!;
                      const on = h.from <= year && year <= h.to;
                      return (
                        <li key={`${h.id}${h.from}`}>
                          <button type="button" onClick={() => { go(Math.max(h.from, FIRST)); setChosen(null); }} className={cn("flex min-h-9 w-full items-baseline gap-2 py-1 text-left text-sm hover:underline", on ? "font-semibold" : "text-foreground/80")}>
                            <span aria-hidden className="size-2.5 shrink-0 rounded-[2px]" style={{ background: color(t.hue) }} />
                            <span>{t.name} <span className="font-normal tabular-nums text-foreground/65">{during(real(h.from), real(h.to))}</span></span>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}
            </>
          ) : (
            <>
              <p className="leading-relaxed text-foreground/85"><strong className="font-semibold text-foreground">Tap any spot</strong> to see who was there, then and at every other time.</p>
              {shown && <ul>{row(shown)}</ul>}
              {told.length > 0 && (
                <div>
                  <h2 className="mb-1.5 text-sm font-semibold text-foreground/70">Stories set around {formatYear(year)}</h2>
                  <ul className="space-y-1.5 text-sm">
                    {[...new Map(told.flatMap((p) => p.stories).filter((s) => s.from <= year && year <= s.to).map((s) => [s.id, s])).values()].map((s) => (
                      <li key={s.id}><Link href={`/stories/${s.id}`} className="text-lapis underline underline-offset-2">{s.title}</Link></li>
                    ))}
                  </ul>
                </div>
              )}
              <div>
                <h2 className="mb-1 text-sm font-semibold text-foreground/70">On the map in {formatYear(year)}</h2>
                <ul className="lg:max-h-[30rem] lg:overflow-y-auto">{now.filter((n) => n.t !== shown).map((n) => row(n.t))}</ul>
              </div>
            </>
          )}
        </div>
      </div>
      {reading && about[reading] && byId.has(reading) && (
        <PeopleWindow key={reading} land={byId.get(reading)!} about={about[reading]} titles={titles} sources={sources} onClose={shut}
          onShow={() => { window.history.replaceState(null, "", `#who=${reading}`); follow(); }} />
      )}
    </section>
  );
}
