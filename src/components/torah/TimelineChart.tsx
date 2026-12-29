"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { X } from "lucide-react";
import {
  aliveThen, ancestors, LANE, layout, PAD, relatives, SEAM, southern, TEXT_END, xOf, type ChartPerson, type Spot,
} from "@/lib/torah/chart";
import type { ChartData } from "@/lib/torah/chart-data";
import { VOICE_LABEL } from "@/lib/torah/voices";
import { cn } from "@/lib/utils";
import { Cites } from "./Cites";
import { Layers, LAYERS_AT_FIRST, type LayersOn } from "./Layers";
import { PillRow } from "./PillRow";
import { Words } from "./Words";

type Open = { kind: "person" | "gap" | "moment" | "writing"; id: string } | { kind: "seam" };

const HEAD = 104;
/** How far down the chart the row of years is. */
const RULER_FROM = 60;
const WRITING_LANE = 28;
const JUMPS: { label: string; to: string }[] = [
  { label: "Adam", to: "adam" }, { label: "Abraham", to: "abraham" }, { label: "Moses", to: "moses" }, { label: "King David", to: "david" },
  { label: "The exile", to: "jehoiachin" }, { label: "Jesus", to: "jesus" }, { label: "Muhammad", to: "muhammad" },
  { label: "Heads of the exile", to: "daniel-ben-hisdai" }, { label: "Today", to: "abdullah-ii" },
];
const INK = { stem: "var(--voice-torah)", isaac: "var(--voice-jewish)", jesus: "var(--voice-christian)", ishmael: "var(--voice-islamic)" };
/** The tint of the first stretch, as a solid color. */
const PAPER = "bg-[color-mix(in_srgb,var(--bronze)_10%,var(--background))]";
type Branch = keyof typeof INK;

/** Which of the main lines each person belongs to, for the color of the bar. */
function branches(chart: ChartData["chart"]): Map<string, Branch> {
  const south = southern(chart);
  const under = (root: string) => {
    const found = new Set([root]);
    for (let size = 0; size !== found.size;) { size = found.size; for (const p of chart.people) if ([p.father, p.mother].some((x) => x && found.has(x))) found.add(p.id); }
    return found;
  };
  const isaac = under("isaac");
  const gospel = new Set(["joseph-of-nazareth", "mary", "jesus"]);
  return new Map(chart.people.map((p) => [p.id,
    gospel.has(p.id) ? "jesus" : south.has(p.id) ? "ishmael" : isaac.has(p.id) || p.count === "history" || p.partners.some((x) => isaac.has(x)) ? "isaac" : "stem"]));
}

const tint = (color: string, amount: number) => `color-mix(in srgb, ${color} ${amount}%, var(--background))`;
/** An estimated end fades away; a sharp end is a date somebody gives. */
const fade = (about: ChartPerson["about"]): CSSProperties => {
  if (about.length === 0) return {};
  const mask = `linear-gradient(to right, ${about.includes("from") ? "transparent, #000 min(22px, 45%)" : "#000"}, ${about.includes("to") ? "#000 max(calc(100% - 22px), 55%), transparent" : "#000"})`;
  return { maskImage: mask, WebkitMaskImage: mask };
};
const calm = () => typeof matchMedia === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches;
const plain = (e: MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);

function Shape({ color, guess, about, on }: { color: string; guess?: boolean; about: ChartPerson["about"]; on?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn("absolute inset-0 rounded-[5px] border-[1.5px]", guess && "border-dashed")}
      style={{ borderColor: color, background: tint(color, guess ? 6 : on ? 42 : 24), ...(guess ? {} : fade(about)) }}
    />
  );
}

/** The window that says who, what and when. It does not cover the chart, so exploring can go on. */
function Panel({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); if (ref.current) ref.current.scrollTop = 0; }, [title]);
  return (
    <div
      ref={ref} role="dialog" aria-label={title} tabIndex={-1}
      onKeyDown={(e) => { if (e.key === "Escape" && !document.querySelector("dialog[open]")) onClose(); }}
      className="fixed inset-x-0 bottom-0 z-40 max-h-[46svh] overflow-y-auto overscroll-contain border-t-2 border-foreground/70 bg-card text-card-foreground shadow-2xl outline-none sm:inset-x-auto sm:right-4 sm:bottom-4 sm:max-h-[min(34rem,70svh)] sm:w-[25rem] sm:rounded-md sm:border-2"
    >
      <div className="sticky top-0 z-10 flex items-start justify-between gap-3 bg-card px-4 pt-3 pb-2 sm:px-5">
        <h2 className="font-display text-2xl font-semibold leading-tight tracking-tight">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="-mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-sm text-foreground/70 hover:text-foreground"><X className="size-5" aria-hidden /></button>
      </div>
      <div className="space-y-3 px-4 pb-5 sm:px-5">{children}</div>
    </div>
  );
}

function People({ label, people, onPick }: { label: string; people: ChartPerson[]; onPick: (id: string) => void }) {
  if (people.length === 0) return null;
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-semibold">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {people.map((p) => (
          <button key={p.id} type="button" onClick={() => onPick(p.id)} className="min-h-9 rounded-sm border border-foreground/25 px-2.5 text-sm font-medium hover:border-lapis">{p.short}</button>
        ))}
      </div>
    </div>
  );
}

const link = "text-lapis underline underline-offset-2";

export function TimelineChart({ data }: { data: ChartData }) {
  const { chart, stretches, moments, writings, seam, stories, sources } = data;
  const [extra, setExtra] = useState<ReadonlySet<string>>(new Set());
  const [on, setOn] = useState(LAYERS_AT_FIRST);
  const [open, setOpen] = useState<Open | null>(null);
  const [at, setAt] = useState("adam");
  const scroller = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLSpanElement>(null);
  const ruler = useRef<HTMLDivElement>(null);
  const pan = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const goal = useRef<string | null>(null);

  const by = useMemo(() => new Map(chart.people.map((p) => [p.id, p])), [chart]);
  const branch = useMemo(() => branches(chart), [chart]);
  const main = useMemo(() => new Set(chart.main), [chart]);
  const shown = useMemo(() => new Set([...main, ...extra]), [main, extra]);
  const plan = useMemo(() => layout(chart, shown), [chart, shown]);
  const everyone = shown.size === chart.people.length;

  const person = open?.kind === "person" ? by.get(open.id) : undefined;
  const lit = useMemo(() => (person ? ancestors(chart, person.id) : null), [chart, person]);
  const moment = open?.kind === "moment" ? moments.find((m) => m.id === open.id) : undefined;
  const gap = open?.kind === "gap" ? chart.gaps.find((g) => g.id === open.id) : undefined;
  const writing = open?.kind === "writing" ? writings.find((w) => w.title === open.id) : undefined;
  const alive = useMemo(() => (moment ? aliveThen(chart.people, moment) : []), [chart, moment]);
  const living = new Set(alive.map((p) => p.id));

  /** The two bands under the family: what was written, and what scholars did later. */
  const bands = useMemo(() => {
    const pack = (list: typeof writings) => {
      const ends: number[] = [];
      const bars = list.map((w) => {
        const x = xOf({ count: "history", year: w.from });
        const room = Math.max(xOf({ count: "history", year: w.to }), x + w.title.length * 6.6 + 18) + 8;
        let lane = ends.findIndex((e) => e <= x);
        if (lane < 0) lane = ends.length;
        ends[lane] = room;
        return { ...w, x, end: xOf({ count: "history", year: w.to }), room: room - 8, lane };
      });
      return { bars, tall: 30 + ends.length * WRITING_LANE + 6 };
    };
    return {
      authorship: { title: "Authorship: what was written, and when", ...pack(writings.filter((w) => w.voice !== "scholars")) },
      scholarship: { title: "Modern scholarship: what was found and argued", ...pack(writings.filter((w) => w.voice === "scholars")) },
    };
  }, [writings]);
  const deep = HEAD + (on.biblical ? plan.lanes * LANE : 0) + 8;
  const under = (["authorship", "scholarship"] as const).filter((id) => on[id]).map((id, i, ids) => ({ id, ...bands[id], top: deep + ids.slice(0, i).reduce((sum, x) => sum + bands[x].tall, 0) }));
  const height = Math.max(deep + under.reduce((sum, b) => sum + b.tall, 0) + 20, 200);

  const scrollTo = useCallback((x: number, smooth = true) => {
    const box = scroller.current;
    box?.scrollTo?.({ left: x - box.clientWidth * 0.3, behavior: smooth && !calm() ? "smooth" : "auto" });
  }, []);
  const showBar = useCallback((id: string, smooth = true) => {
    const bar = document.getElementById(`bar-${id}`);
    if (!bar) return false;
    scrollTo(parseFloat(bar.style.left), smooth);
    // Bring the row into the part of the window the panel leaves free.
    const { top, bottom } = bar.getBoundingClientRect();
    const floor = window.innerHeight * (window.innerWidth < 640 ? 0.5 : 0.9);
    if (top < 8 || bottom > floor) window.scrollBy({ top: top - floor / 2, behavior: smooth && !calm() ? "smooth" : "auto" });
    return true;
  }, [scrollTo]);

  const pick = useCallback((id: string, smooth = true) => {
    if (!by.has(id)) return;
    setOpen({ kind: "person", id });
    setAt(id);
    setOn((was) => (was.biblical ? was : { ...was, biblical: true }));
    if (!main.has(id)) setExtra((was) => (was.has(id) ? was : new Set([...was, id])));
    window.history.replaceState(window.history.state, "", `#${id}`);
    // A hidden person's bar appears only after the chart is drawn again.
    goal.current = showBar(id, smooth) ? null : id;
  }, [by, main, showBar]);
  useEffect(() => { if (goal.current && showBar(goal.current)) goal.current = null; }, [plan, on, showBar]);

  useEffect(() => {
    const read = () => { const id = decodeURIComponent(window.location.hash.slice(1)); if (by.has(id)) pick(id, false); };
    const soon = requestAnimationFrame(read);
    window.addEventListener("hashchange", read);
    return () => { cancelAnimationFrame(soon); window.removeEventListener("hashchange", read); };
  }, [by, pick]);

  const close = () => {
    const id = person?.id;
    setOpen(null);
    window.history.replaceState(window.history.state, "", window.location.pathname);
    if (id) document.getElementById(`bar-${id}`)?.focus({ preventScroll: true });
  };
  const change = (next: LayersOn) => {
    // A window about something that is now hidden would be left over.
    if ((!next.biblical && open && open.kind !== "writing") || (writing && !next[writing.voice === "scholars" ? "scholarship" : "authorship"])) close();
    setOn(next);
  };
  const track = () => {
    const box = scroller.current;
    if (box && ruler.current) {
      // The years follow down the page once their own row has scrolled away.
      const { top, bottom } = box.getBoundingClientRect();
      ruler.current.style.visibility = top < -RULER_FROM && bottom > 60 ? "visible" : "hidden";
      (ruler.current.firstElementChild as HTMLElement).style.transform = `translateX(${-box.scrollLeft}px)`;
    }
    if (box && view.current) { view.current.style.left = `${(box.scrollLeft / plan.width) * 100}%`; view.current.style.width = `${(box.clientWidth / plan.width) * 100}%`; }
  };
  useEffect(() => {
    track();
    window.addEventListener("resize", track);
    window.addEventListener("scroll", track, { passive: true });
    return () => { window.removeEventListener("resize", track); window.removeEventListener("scroll", track); };
  });

  const onKey = (e: KeyboardEvent) => {
    const list = plan.bars.map((b) => b.id);
    const i = list.indexOf(at);
    const me = by.get(at);
    const kin = me && relatives(chart.people, at);
    const next = e.key === "ArrowRight" ? list[i + 1] : e.key === "ArrowLeft" ? list[i - 1] : e.key === "Home" ? list[0] : e.key === "End" ? list.at(-1)
      : e.key === "ArrowUp" ? kin?.parents.find((p) => shown.has(p.id))?.id ?? chart.gaps.find((g) => g.to === at)?.from
      : e.key === "ArrowDown" ? kin?.children.find((p) => shown.has(p.id))?.id ?? chart.gaps.find((g) => g.from === at)?.to : undefined;
    if (!["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    if (!next) return;
    setAt(next);
    document.getElementById(`bar-${next}`)?.focus({ preventScroll: true });
    showBar(next);
  };

  // A mouse can drag the chart. Touch already scrolls it.
  const drag = {
    onPointerDown: (e: PointerEvent) => { if (e.pointerType === "mouse" && e.button === 0 && scroller.current) pan.current = { x: e.clientX, left: scroller.current.scrollLeft, moved: false }; },
    onPointerMove: (e: PointerEvent) => {
      const p = pan.current;
      if (!p || !scroller.current) return;
      if (e.buttons === 0) { pan.current = null; return; }
      if (Math.abs(e.clientX - p.x) > 4) p.moved = true;
      if (p.moved) scroller.current.scrollLeft = p.left - (e.clientX - p.x);
    },
    onClickCapture: (e: MouseEvent) => { if (pan.current?.moved) { e.preventDefault(); e.stopPropagation(); } pan.current = null; },
    onDragStart: (e: MouseEvent) => e.preventDefault(),
  };
  const seek = (e: PointerEvent<HTMLElement>) => {
    if (e.type === "pointermove" && e.buttons === 0) return;
    const box = e.currentTarget.getBoundingClientRect();
    if (scroller.current) scroller.current.scrollLeft = ((e.clientX - box.left) / box.width) * plan.width - scroller.current.clientWidth / 2;
  };

  const seamX = PAD + TEXT_END, historyX = seamX + SEAM;
  const ticks: { x: number; label: string }[] = [
    ...Array.from({ length: 15 }, (_, i) => ({ x: xOf({ count: "text", year: i * 200 }), label: i === 0 ? "Year 0" : `${i * 200}` })),
    ...Array.from({ length: 30 }, (_, i) => -900 + i * 100).filter((y) => y < chart.thisYear).map((y) => ({ x: xOf({ count: "history", year: y === 0 ? 1 : y }), label: y < 0 ? `${-y} BCE` : y === 0 ? "1 CE" : `${y} CE` })),
  ];
  const kin = person && relatives(chart.people, person.id);
  const hidden = kin ? [...new Set([...kin.parents, ...kin.partners, ...kin.children, ...kin.siblings])].filter((p) => !shown.has(p.id)) : [];
  const above = person && chart.gaps.find((g) => g.to === person.id);
  const beyond = person ? chart.gaps.filter((g) => g.from === person.id) : [];
  const him = person?.gender === "m" ? "his" : "her";
  const sorted = useMemo(() => [...chart.people].sort((a, b) => a.name.localeCompare(b.name)), [chart]);
  const band = (s: Spot & { to: number }) => ({ left: xOf(s), width: xOf({ count: s.count, year: s.to }) - xOf(s) });

  return (
    <section aria-label="Chart" className="space-y-4">
      <Layers on={on} set={change} says={{ biblical: "The families and events in the Bible, and the families that trace themselves to them.", authorship: "The books and letters about them, by when they were written.", scholarship: "Digs, finds and studies, from the 1700s to today. At the bottom of the chart." }} />
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 space-y-1.5">
          <p id="jump" className="text-sm font-medium">Jump to</p>
          <PillRow><div role="group" aria-labelledby="jump" className="flex w-max gap-2 lg:w-auto lg:flex-wrap">
            {JUMPS.map((j) => (
              <button key={j.to} type="button" onClick={() => pick(j.to)} className="min-h-10 shrink-0 rounded-full border border-foreground/40 px-3.5 text-sm font-medium hover:border-foreground">{j.label}</button>
            ))}
          </div></PillRow>
        </div>
        <label className="block shrink-0 space-y-1.5 text-sm font-medium lg:w-64">
          <span>Find a person</span>
          <select value={person?.id ?? ""} onChange={(e) => e.target.value && pick(e.target.value)} className="block h-11 w-full rounded-sm border border-foreground/30 bg-card px-3 text-base">
            <option value="">Choose a name</option>
            {sorted.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
      </div>

      <div className="space-y-2">
        <div aria-hidden onPointerDown={seek} onPointerMove={seek} className="relative h-9 cursor-pointer touch-none overflow-hidden rounded-sm border border-[var(--limestone-line)] bg-card">
          <span className="absolute inset-y-0 left-0 bg-bronze/20" style={{ width: `${(seamX / plan.width) * 100}%` }} />
          <svg viewBox={`0 0 ${plan.width} ${plan.lanes + 2}`} preserveAspectRatio="none" className="absolute inset-0 size-full">
            {plan.bars.map((b) => <rect key={b.id} x={b.x} y={b.lane + 1.2} width={Math.max(b.end - b.x, 14)} height={0.7} style={{ fill: INK[branch.get(b.id)!] }} opacity={0.75} />)}
          </svg>
          <span ref={view} className="absolute inset-y-0 border-2 border-lapis bg-lapis/15" />
        </div>

        <div aria-hidden className="pointer-events-none sticky top-0 z-20 -mx-4 h-0 sm:mx-0">
          <div ref={ruler} className="h-6 overflow-hidden border-b border-[var(--limestone-line)] bg-background" style={{ visibility: "hidden" }}>
            <div className="relative h-full" style={{ width: plan.width }}>
              <span className={cn("absolute inset-y-0 left-0", PAPER)} style={{ width: seamX }} />
              {ticks.map((t) => <span key={t.x} className="absolute border-l border-foreground/35 pl-1 text-xs leading-6 whitespace-nowrap text-foreground/80 tabular-nums" style={{ left: t.x }}>{t.label}</span>)}
            </div>
          </div>
        </div>

        <div
          ref={scroller} onScroll={track} {...drag}
          className="relative -mx-4 cursor-grab overflow-x-auto overscroll-x-contain border-y border-[var(--limestone-line)] bg-background select-none active:cursor-grabbing sm:mx-0 sm:border-x"
        >
          <div className="relative" style={{ width: plan.width, height }}>
            {/* The two counts */}
            <div className={cn("absolute inset-y-0 left-0", PAPER)} style={{ width: seamX }}>
              <p className="sticky left-0 inline-block px-3 pt-2 text-sm font-semibold">Years from Adam, by the Bible’s own numbers</p>
            </div>
            <div className="absolute inset-y-0" style={{ left: historyX, right: 0 }}>
              <p className="sticky left-0 inline-block px-3 pt-2 text-sm font-semibold">Years BCE and CE, by historians</p>
            </div>
            <div className="absolute inset-y-0 border-x-2 border-double border-bronze bg-background" style={{ left: seamX, width: SEAM }}>
              <button type="button" onClick={() => setOpen({ kind: "seam" })} className="block w-full space-y-0.5 px-3 pt-2 text-left">
                <span className="block font-display text-base leading-tight font-semibold">{seam.title}</span>
                <span className="block text-sm leading-snug text-foreground/80">Year 2924 from Adam on the left, about 970 BCE on the right. <span className={link}>Why?</span></span>
              </button>
            </div>

            {stretches.map((s) => {
              const box = band(s);
              const text = <span className="sticky left-2 inline-block max-w-full truncate px-2 align-top">{s.title}</span>;
              const look = "absolute h-6 border-l border-foreground/35 text-xs leading-6 text-foreground/80";
              return s.href
                ? <Link key={s.title} href={s.href} draggable={false} tabIndex={-1} title={s.title} className={cn(look, "hover:text-lapis hover:underline")} style={{ ...box, top: 34 }}>{text}</Link>
                : <span key={s.title} title={s.title} className={look} style={{ ...box, top: 34 }}>{text}</span>;
            })}
            {ticks.map((t) => (
              <span key={t.x} aria-hidden className="absolute w-px bg-[var(--limestone-line)]" style={{ left: t.x, top: 60, height: height - 60 }}>
                <span className="absolute left-1 text-xs whitespace-nowrap text-foreground/70 tabular-nums">{t.label}</span>
                <span className="absolute bottom-1 left-1 text-xs whitespace-nowrap text-foreground/70 tabular-nums">{t.label}</span>
              </span>
            ))}
            {on.biblical && moments.map((m) => (
              <span key={m.id} className={cn("absolute w-0.5", moment?.id === m.id ? "z-10 bg-bronze" : "bg-bronze/40")} style={{ left: xOf(m), top: 80, height: deep - 80 }}>
                <button type="button" onClick={() => { setOpen({ kind: "moment", id: m.id }); scrollTo(xOf(m)); }} className="absolute left-0 h-6 rounded-r-sm bg-bronze px-2 text-xs font-medium whitespace-nowrap text-white">{m.title}</button>
              </span>
            ))}
            <span aria-hidden className="absolute w-0.5 bg-foreground/60" style={{ left: xOf({ count: "history", year: chart.thisYear }), top: 80, height: height - 80 }}>
              <span className="absolute left-1.5 text-xs font-semibold">Today</span>
            </span>

            {/* Family lines, behind the bars */}
            {on.biblical && <svg aria-hidden width={plan.width} height={plan.lanes * LANE} className="pointer-events-none absolute left-0 overflow-visible" style={{ top: HEAD }}>
              {plan.links.map((l) => {
                const on = lit?.has(l.from) && lit.has(l.to) && l.kind !== "partner";
                const color = l.kind === "partner" ? "var(--foreground)" : INK[branch.get(l.to)!];
                return <path key={l.id} d={l.d} fill="none" style={{ stroke: color }} strokeWidth={l.kind === "partner" ? 1 : on ? 3 : 1.5} strokeDasharray={l.kind === "gap" ? "2 5" : l.kind === "raised" ? "5 4" : undefined} opacity={on ? 1 : lit ? 0.2 : l.kind === "partner" ? 0.5 : 0.7} />;
              })}
            </svg>}

            {on.biblical && <div role="group" aria-label="Lives on the chart. Use the arrow keys: left and right through time, up to a parent, down to a child. The same people are in a list below." onKeyDown={onKey}>
              {plan.bars.map((b) => {
                const p = by.get(b.id)!;
                const color = INK[branch.get(b.id)!];
                const dim = lit ? !lit.has(b.id) : moment ? !living.has(b.id) : false;
                const on = person?.id === b.id;
                return (
                  <a
                    key={b.id} id={`bar-${b.id}`} href={`#list-${b.id}`} draggable={false} tabIndex={b.id === at ? 0 : -1}
                    aria-label={`${p.name}. ${p.when}.${p.guess ? " Its place on the chart is a guess." : ""}`}
                    aria-current={on || undefined}
                    onClick={(e) => { if (plain(e)) { e.preventDefault(); pick(b.id); } }}
                    className="group absolute block rounded-[5px]"
                    style={{ left: b.x, top: HEAD + b.lane * LANE + 3, width: b.room - b.x, height: LANE - 6 }}
                  >
                    {/* Solid behind the name, so no family line runs through it. */}
                    <span aria-hidden className={cn("absolute inset-0 rounded-[5px]", p.count === "text" ? PAPER : "bg-background")} />
                    <span className={cn("absolute inset-y-0 left-0 transition-opacity", dim && "opacity-35 group-hover:opacity-100")} style={{ width: b.end - b.x }}><Shape color={color} guess={Boolean(p.guess)} about={p.about} on={on || (lit?.has(b.id) ?? false) || living.has(b.id)} /></span>
                    <span className={cn("sticky left-1 inline-block px-2 text-[0.8125rem] leading-7 whitespace-nowrap", on ? "font-bold underline underline-offset-2" : "font-medium", dim && "text-foreground/60 group-hover:text-foreground")}>{p.short}</span>
                  </a>
                );
              })}
              {plan.gaps.map((g) => {
                const it = chart.gaps.find((x) => x.id === g.id)!;
                const color = INK[branch.get(it.to)!];
                const dim = lit ? !(lit.has(it.from) && lit.has(it.to)) : Boolean(moment);
                return (
                  <button
                    key={g.id} type="button" id={`gap-${g.id}`} onClick={() => setOpen({ kind: "gap", id: g.id })} aria-label={`${it.title}: ${it.label}`}
                    className={cn("group absolute overflow-clip rounded-[3px] bg-background text-left", gap?.id === g.id && "outline-2 outline-foreground")}
                    style={{ left: g.x, width: g.end - g.x, top: HEAD + g.lane * LANE + 5, height: LANE - 10 }}
                  >
                    <span aria-hidden className={cn("absolute inset-0 transition-opacity", dim && "opacity-35 group-hover:opacity-100")} style={{ background: `repeating-linear-gradient(115deg, ${tint(color, 26)} 0 4px, ${tint(color, 6)} 4px 10px)` }} />
                    <span className="sticky left-2 mx-2 inline-block max-w-[calc(100%-1rem)] truncate rounded-[3px] bg-background px-1.5 align-top text-xs leading-6"><span className={cn(dim && "text-foreground/60 group-hover:text-foreground")}>{it.label}</span></span>
                  </button>
                );
              })}
            </div>}

            {/* What was written, and what scholars did later */}
            {under.map((b) => (
              <div key={b.id} role="group" aria-label={b.title} className="absolute inset-x-0 border-t border-foreground/25" style={{ top: b.top, height: b.tall }}>
                <p className="sticky left-0 inline-block px-3 pt-1.5 text-sm font-semibold">{b.title}{b.id === "scholarship" && <> <button type="button" onClick={() => scrollTo(xOf({ count: "history", year: 1780 }))} className={cn(link, "ml-2 font-medium")}>Go to the 1700s</button></>}</p>
                {b.bars.map((w, i) => (
                  <button
                    key={`${w.title}${i}`} type="button" onClick={() => setOpen({ kind: "writing", id: w.title })}
                    className="absolute text-left" style={{ left: w.x, width: w.room - w.x, top: 30 + w.lane * WRITING_LANE, height: WRITING_LANE - 4 }}
                  >
                    <span className="absolute inset-y-0 left-0 min-w-1.5" style={{ width: Math.max(w.end - w.x, 6) }}><Shape color={`var(--voice-${w.voice})`} about={w.guess ? ["from", "to"] : []} /></span>
                    <span className="sticky left-1 inline-block px-2 text-xs leading-6 whitespace-nowrap">{w.title}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <ul aria-label="Key" className="flex max-w-3xl flex-wrap gap-x-5 gap-y-2 text-sm text-foreground/80">
          {([["A text or record gives the dates", undefined, []], ["Faded end: an estimate", undefined, ["from", "to"]], ["Dashed: no date, placed by a rule", true, []]] as const).map(([label, guess, about]) => (
            <li key={label} className="flex items-center gap-2"><span className="relative h-4 w-9"><Shape color={INK.stem} guess={guess} about={[...about]} /></span>{label}</li>
          ))}
          <li className="flex items-center gap-2"><span aria-hidden className="h-4 w-9 rounded-[3px]" style={{ background: `repeating-linear-gradient(115deg, ${tint(INK.stem, 40)} 0 3px, ${tint(INK.stem, 6)} 3px 7px)` }} />People not shown</li>
          <li className="flex items-center gap-2"><span aria-hidden className="h-0.5 w-6 bg-foreground/70" />Parent to child</li>
          <li className="flex items-center gap-2"><span aria-hidden className="h-4 w-1.5 border-x border-foreground/60" />Couple</li>
          {([["stem", "Adam to Abraham"], ["isaac", "Isaac’s side"], ["jesus", "Jesus’ family"], ["ishmael", "Ishmael’s side"]] as const).map(([b, label]) => (
            <li key={b} className="flex items-center gap-2"><span aria-hidden className="size-3 rounded-[3px]" style={{ background: INK[b] }} />{label}</li>
          ))}
        </ul>
        <label className="flex min-h-11 shrink-0 items-center gap-2.5 text-sm font-medium">
          <input type="checkbox" checked={everyone} onChange={(e) => setExtra(e.target.checked ? new Set(chart.people.map((p) => p.id)) : new Set())} className="size-5 accent-[var(--lapis)]" />
          Show all {chart.people.length - main.size} other relatives
        </label>
      </div>

      {person && kin && (
        <Panel title={person.name} onClose={close}>
          <p className="font-semibold">{person.when}.</p>
          {person.guess && <p className="border-l-2 border-dashed border-foreground/40 pl-3 text-sm leading-relaxed text-foreground/80">{person.guess}</p>}
          {person.note && <p className="leading-relaxed"><Words text={person.note} /></p>}
          {person.ends && <p className="leading-relaxed">{person.ends}</p>}
          <People label={person.raised ? "Mother, and the man who raised him" : kin.parents.length > 1 ? "Parents" : "Parent"} people={kin.parents} onPick={pick} />
          {above && <p className="text-sm">Earlier: <button type="button" className={cn(link, "min-h-9 text-left")} onClick={() => setOpen({ kind: "gap", id: above.id })}>{above.label}</button></p>}
          <People label={kin.partners.length > 1 ? "Partners" : "Partner"} people={kin.partners} onPick={pick} />
          <People label="Children shown here" people={kin.children} onPick={pick} />
          {beyond.map((g) => <p key={g.id} className="text-sm">Later: <button type="button" className={cn(link, "min-h-9 text-left")} onClick={() => setOpen({ kind: "gap", id: g.id })}>{g.label}</button></p>)}
          <People label="Brothers and sisters" people={kin.siblings} onPick={pick} />
          {hidden.length > 0 && (
            <button type="button" onClick={() => setExtra((was) => new Set([...was, ...hidden.map((p) => p.id)]))} className="min-h-11 w-full rounded-sm bg-foreground px-4 text-sm font-medium text-background hover:opacity-90">
              Show {him} whole family on the chart
            </button>
          )}
          {(stories[person.id] ?? []).length > 0 && (
            <p className="text-sm">Appears in {stories[person.id].map((s, i) => <span key={s.id}>{i > 0 && ", "}<Link href={`/stories/${s.id}`} className={link}>{s.title}</Link></span>)}</p>
          )}
          <Cites cites={person.cites} sources={sources} />
          {person.href && <Link href={person.href} className={cn(link, "inline-block text-sm")}>More about {person.short}</Link>}
        </Panel>
      )}
      {gap && (
        <Panel title={gap.title} onClose={close}>
          {gap.claim && <p className="font-semibold">A claim, not a record.</p>}
          <p className="leading-relaxed"><Words text={gap.text} /></p>
          {gap.lists.map((l) => <p key={l.name} className="text-sm leading-relaxed"><strong className="font-semibold">{l.name}:</strong> {l.names.join(", ")}.</p>)}
          <People label="On either side" people={[by.get(gap.from)!, by.get(gap.to)!]} onPick={pick} />
          <Cites cites={gap.cites} sources={sources} />
        </Panel>
      )}
      {moment && (
        <Panel title={moment.title} onClose={close}>
          <p className="font-semibold">{moment.label}</p>
          {alive.length > 0 ? <People label={moment.count === "text" ? `Alive in year ${moment.year}, by the text’s own ages` : "On the chart at this time"} people={alive} onPick={pick} /> : <p className="leading-relaxed">Nobody on this chart has firm enough dates to place here.</p>}
          <Link href={moment.href} className={cn(link, "inline-block text-sm")}>Read more: {moment.title}</Link>
          {moment.count === "text" && <Link href={`/when-where/${moment.id}`} className={cn(link, "ml-4 inline-block text-sm")}>When & where</Link>}
        </Panel>
      )}
      {writing && (
        <Panel title={writing.title} onClose={close}>
          <p className="font-semibold">{writing.when}</p>
          <p className="text-sm text-foreground/75">{VOICE_LABEL[writing.voice]}</p>
          {writing.text && <p className="leading-relaxed"><Words text={writing.text} /></p>}
          <Cites cites={writing.cites} sources={sources} />
          <Link href="/tellers" className={cn(link, "inline-block text-sm")}>Who the tellers are</Link>
        </Panel>
      )}
      {open?.kind === "seam" && (
        <Panel title={seam.title} onClose={close}>
          <p className="leading-relaxed"><Words text={seam.text} /></p>
          <Cites cites={seam.cites} sources={sources} />
        </Panel>
      )}
    </section>
  );
}
