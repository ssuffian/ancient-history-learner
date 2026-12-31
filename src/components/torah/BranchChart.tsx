"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ROW, rows, TAIL, xOf } from "@/lib/torah/branches";
import type { SplitGroup } from "@/lib/torah/schema";
import { FAITH_PEOPLE, type Faith } from "@/lib/torah/voices";
import { cn } from "@/lib/utils";
import type { SourceNames } from "./Cites";
import { Panel } from "./Panel";
import { PillRow } from "./PillRow";
import { SplitText } from "./SplitText";

export const INK: Record<SplitGroup["faith"], string> = {
  shared: "var(--voice-torah)", jewish: "var(--voice-jewish)", christian: "var(--voice-christian)", islamic: "var(--voice-islamic)", beside: "var(--voice-neighbors)",
};
const HEAD = 30;
const JUMPS = [{ label: "Second Temple", to: "second-temple" }, { label: "First Christians", to: "early-christians" }, { label: "First Muslims", to: "first-muslims" }, { label: "Protestants", to: "lutheran" }, { label: "Jews today", to: "reform" }];
const PILL = "min-h-10 shrink-0 rounded-full border border-foreground/40 px-3.5 text-sm font-medium hover:border-foreground aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background";
const tint = (color: string, n: number) => `color-mix(in srgb, ${color} ${n}%, var(--background))`;
const calm = () => typeof matchMedia === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches;
const label = (g: SplitGroup) => g.short ?? g.name;

/** Every group on one chart, from left to right through time. A line shows which group each one came out of. */
export function BranchChart({ groups, sources, thisYear }: { groups: SplitGroup[]; sources: SourceNames; thisYear: number }) {
  const list = useMemo(() => rows(groups), [groups]);
  const row = useMemo(() => new Map(list.map((g, i) => [g.id, i])), [list]);
  const by = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups]);
  const [at, setAt] = useState<string>();
  const [faith, setFaith] = useState<Faith>();
  const box = useRef<HTMLDivElement>(null);
  const years = useRef<HTMLDivElement>(null);
  const open = at ? by.get(at) : undefined;
  const width = xOf(thisYear) + TAIL, height = list.length * ROW + 12;
  const kids = open ? groups.filter((g) => g.parent === open.id) : [];

  /** The open group and everything it came from. Or, with a religion chosen, its groups and what they came from. */
  const lit = useMemo(() => {
    const ends = open ? [open] : faith ? groups.filter((g) => g.faith === faith) : [];
    if (ends.length === 0) return undefined;
    const on = new Set<string>();
    for (const e of ends) for (let g: SplitGroup | undefined = e; g; g = g.parent ? by.get(g.parent) : undefined) on.add(g.id);
    return on;
  }, [open, faith, groups, by]);

  const show = useCallback((id: string, smooth = true) => {
    const bar = document.getElementById(`bar-${id}`), scroller = box.current;
    if (!bar || !scroller) return;
    const behavior = smooth && !calm() ? "smooth" as const : "auto" as const;
    scroller.scrollTo?.({ left: parseFloat(bar.style.left) - scroller.clientWidth * 0.25, behavior });
    // Into the part of the window that the panel leaves free.
    const { top, bottom } = bar.getBoundingClientRect();
    const floor = window.innerHeight * 0.5;
    if (top < 40 || bottom > floor) window.scrollBy({ top: top - floor / 2, behavior });
  }, []);
  const pick = useCallback((id: string, smooth = true) => {
    if (!by.has(id)) return;
    setAt(id);
    window.history.replaceState(window.history.state, "", `#${id}`);
    show(id, smooth);
  }, [by, show]);
  const close = () => {
    const was = at;
    setAt(undefined);
    window.history.replaceState(window.history.state, "", window.location.pathname);
    if (was) document.getElementById(`bar-${was}`)?.focus({ preventScroll: true });
  };
  useEffect(() => {
    const read = () => pick(decodeURIComponent(window.location.hash.slice(1)), false);
    const soon = requestAnimationFrame(read);
    window.addEventListener("hashchange", read);
    return () => { cancelAnimationFrame(soon); window.removeEventListener("hashchange", read); };
  }, [pick]);

  const ticks = Array.from({ length: 15 }, (_, i) => -1000 + i * 200).map((y) => ({ x: xOf(y || 1), text: y < 0 ? `${-y} BCE` : y === 0 ? "1 CE" : `${y} CE` }));
  const others = (title: string, some: SplitGroup[]) => some.length > 0 && (
    <div className="space-y-1.5">
      <p className="text-sm font-semibold">{title}</p>
      <div className="flex flex-wrap gap-1.5">{some.map((g) => <button key={g.id} type="button" onClick={() => pick(g.id)} className="min-h-9 rounded-sm border border-foreground/25 px-2.5 text-left text-sm font-medium hover:border-lapis">{label(g)}</button>)}</div>
    </div>
  );

  return (
    <section aria-label="Chart" className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-1.5">
          <p id="show" className="text-sm font-medium">Show the branches of</p>
          <div role="group" aria-labelledby="show" className="flex flex-wrap gap-2">
            {FAITH_PEOPLE.map((f) => <button key={f.id} type="button" aria-pressed={faith === f.id} onClick={() => { setAt(undefined); setFaith(faith === f.id ? undefined : f.id); if (faith !== f.id) show(f.id === "jewish" ? "pharisees" : f.id === "christian" ? "early-christians" : "first-muslims"); }} className={PILL}>{f.label}</button>)}
          </div>
        </div>
        <div className="min-w-0 space-y-1.5">
          <p id="jump" className="text-sm font-medium">Jump to</p>
          <PillRow><div role="group" aria-labelledby="jump" className="flex w-max gap-2">{JUMPS.map((j) => <button key={j.to} type="button" onClick={() => pick(j.to)} className={PILL}>{j.label}</button>)}</div></PillRow>
        </div>
      </div>

      <div className="-mx-4 border-y border-[var(--limestone-line)] sm:mx-0 sm:border-x">
        {/* The years stay in view while the page moves down the chart. */}
        <div ref={years} aria-hidden className="sticky top-0 z-20 overflow-hidden border-b border-[var(--limestone-line)] bg-background" style={{ height: HEAD }}>
          <div className="relative h-full" style={{ width }}>
            {ticks.map((t) => <span key={t.x} className="absolute top-0 border-l border-foreground/35 pl-1 text-xs whitespace-nowrap text-foreground/80 tabular-nums" style={{ left: t.x, lineHeight: `${HEAD}px` }}>{t.text}</span>)}
            <span className="absolute top-0 border-l-2 border-foreground/70 bg-background pl-1 text-xs font-semibold" style={{ left: xOf(thisYear), lineHeight: `${HEAD}px` }}>Today</span>
          </div>
        </div>
        <div ref={box} onScroll={() => { if (years.current && box.current) years.current.scrollLeft = box.current.scrollLeft; }} className="relative overflow-x-auto overscroll-x-contain">
          <div className="relative" style={{ width, height }}>
            <svg aria-hidden width={width} height={height} className="absolute inset-0">
              {ticks.map((t) => <line key={t.x} x1={t.x} x2={t.x} y1={0} y2={height} stroke="var(--limestone-line)" />)}
              <line x1={xOf(thisYear)} x2={xOf(thisYear)} y1={0} y2={height} stroke="var(--foreground)" strokeWidth={2} opacity={0.5} />
              {list.map((g) => {
                if (!g.parent) return null;
                const x = xOf(g.from), a = row.get(g.parent)! * ROW + ROW / 2, b = row.get(g.id)! * ROW + ROW / 2;
                const on = lit?.has(g.id);
                return <line key={g.id} x1={x} x2={x} y1={a + (b > a ? 11 : -11)} y2={b} strokeWidth={on ? 3 : 2} strokeDasharray={g.slow ? "4 4" : undefined} opacity={lit && !on ? 0.25 : 0.85} style={{ stroke: INK[g.faith] }} />;
              })}
            </svg>
            {list.map((g, i) => {
              const left = xOf(g.from), size = xOf(g.to ?? thisYear) - left, color = INK[g.faith], dim = lit && !lit.has(g.id);
              const fade = g.about ? `linear-gradient(90deg, transparent, #000 ${Math.min(24, size / 3)}px)` : undefined;
              return (
                <a
                  key={g.id} id={`bar-${g.id}`} href={`#${g.id}`} draggable={false} aria-label={`${g.name}. ${g.when}`} aria-current={g.id === at || undefined}
                  onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); pick(g.id); }}
                  className="group absolute block min-w-8" style={{ left, width: size, top: i * ROW + 4, height: ROW - 8 }}
                >
                  <span aria-hidden className="absolute inset-0 rounded-[4px] bg-background" />
                  <span aria-hidden className={cn("absolute inset-0 rounded-[4px] border-[1.5px]", dim && "opacity-35")} style={{ borderColor: color, background: tint(color, g.id === at ? 45 : 22), maskImage: fade, WebkitMaskImage: fade }} />
                  <span className={cn("sticky left-1 inline-block rounded-[3px] px-1.5 text-[0.8125rem] leading-[1.625rem] font-medium whitespace-nowrap group-hover:underline", g.id === at && "font-bold underline", dim && "text-foreground/55", label(g).length * 7.4 > size && "bg-background/85")}>{label(g)}</span>
                </a>
              );
            })}
          </div>
        </div>
      </div>

      <ul aria-label="Key" className="flex max-w-4xl flex-wrap gap-x-5 gap-y-2 text-sm text-foreground/80">
        {([["jewish", "Jews"], ["christian", "Christians"], ["islamic", "Muslims"], ["shared", "Before the religions parted"], ["beside", "A religion of its own"]] as const).map(([f, text]) => (
          <li key={f} className="flex items-center gap-2"><span aria-hidden className="size-3 rounded-[3px]" style={{ background: INK[f] }} />{text}</li>
        ))}
        <li className="flex items-center gap-2"><span aria-hidden className="h-4 border-l-2 border-foreground/70" />Came out of this group</li>
        <li className="flex items-center gap-2"><span aria-hidden className="h-4 border-l-2 border-dashed border-foreground/70" />Grew apart slowly</li>
        <li className="flex items-center gap-2"><span aria-hidden className="h-4 w-8 rounded-[3px]" style={{ background: "linear-gradient(90deg, transparent, var(--foreground))", opacity: 0.5 }} />Start is not exact</li>
        <li>The years before 200 BCE are drawn closer together.</li>
      </ul>

      {open && (
        <Panel title={open.name} onClose={close}>
          <SplitText g={open} sources={sources} />
          <p className="text-sm text-foreground/75">This is a simplified summary, written mostly by AI.</p>
          {open.parent && others("Came out of", [by.get(open.parent)!])}
          {others("Came out of this group", kids)}
        </Panel>
      )}
    </section>
  );
}
