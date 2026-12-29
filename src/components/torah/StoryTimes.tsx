"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { Cite } from "@/lib/torah/cite";
import { place, type Span, type StoryTime, type StoryTimeGroup } from "@/lib/torah/story-times";
import { cn } from "@/lib/utils";
import { Cites, type SourceNames } from "./Cites";
import { LAYER_INK, Layers, LAYERS_AT_FIRST, type LayersOn } from "./Layers";
import { Words } from "./Words";

const TICKS = [[-1800, "1800 BCE"], [-1400, "1400"], [-1000, "1000"], [-600, "600"], [-200, "200"], [200, "200 CE"]] as const;
const ORDERS = [["set", "Oldest story first"], ["wrote", "Oldest writing first"]] as const;
const link = "text-lapis underline underline-offset-2";
const box = (from: number, to: number) => ({ left: `${place(from)}%`, width: `${place(to) - place(from)}%` });

const guess = (color: string) => ({ borderColor: color, background: `color-mix(in srgb, ${color} 40%, transparent)` });
/** A bar for each kind of date, one under the other, and the thread from the story to its writing. */
function Track({ s, on }: { s: StoryTime; on: LayersOn }) {
  const last = s.set.length > 0 ? Math.max(...s.set.map((x) => x.to)) : undefined;
  const rows = ([["biblical", s.set], ["scholarship", s.history?.spans ?? []], ["authorship", [s.wrote]]] as const).filter(([id]) => on[id]);
  if (rows.length === 0) return null;
  const middle = (id: keyof LayersOn) => rows.findIndex(([x]) => x === id) * 10 + 5;
  return (
    <span aria-hidden className="relative block" style={{ height: rows.length * 10 }}>
      {on.biblical && on.authorship && last !== undefined && last < s.wrote.from && <span className="absolute border-t border-dotted border-foreground/45" style={{ ...box(last, s.wrote.from), top: (middle("biblical") + middle("authorship")) / 2 }} />}
      {rows.flatMap(([id, spans], i) => spans.map((x) => (
        <span key={`${id}${x.from}${x.label}`} className={cn("absolute h-2 min-w-2 rounded-[2px] border", x.guess && "border-dashed")} style={{ ...box(x.from, x.to), top: i * 10 + 1, ...(x.guess ? guess(LAYER_INK[id]) : { borderColor: LAYER_INK[id], background: LAYER_INK[id] }) }} />
      )))}
    </span>
  );
}

const Dates = ({ spans }: { spans: Span[] }) => spans.filter((x) => x.title).map((x) => <p key={x.title} className="leading-relaxed text-foreground/85"><strong className="font-semibold">{x.title}</strong>, {x.label}. {x.text && <Words text={x.text} />}</p>);
const Sources = ({ cites, sources }: { cites: Cite[]; sources: SourceNames }) => <Cites cites={[...new Map(cites.map((c) => [`${c.sourceId}|${c.locus}`, c])).values()]} sources={sources} />;

function Row({ s, sources, on, open, toggle, ask }: { s: StoryTime; sources: SourceNames; on: LayersOn; open: boolean; toggle: () => void; /** Turns modern scholarship on. */ ask: () => void }) {
  return (
    <li id={s.id} className="scroll-mt-6">
      <button type="button" aria-expanded={open} aria-controls={`more-${s.id}`} onClick={toggle} className="block w-full space-y-1 py-2.5 text-left hover:bg-foreground/5">
        <span className="flex items-baseline gap-3">
          <span className="flex-1 font-display text-lg font-semibold leading-tight">{s.title}
            {s.kept.map((k) => <span key={k.name} className="ml-2 inline-block rounded-full border border-foreground/40 px-2 align-[0.1em] font-sans text-xs font-medium leading-5"><span className="sr-only">Still kept: </span>{k.name}</span>)}
          </span>
          <ChevronDown className={cn("size-4 shrink-0 self-center text-foreground/60 transition-transform", open && "rotate-180")} aria-hidden />
        </span>
        <span className="block text-sm leading-snug text-foreground/80 sm:flex sm:flex-wrap sm:gap-x-6">
          {([["biblical", "Takes place", s.setLabel], ["scholarship", "Historians say", s.history?.label], ["authorship", "Written", s.wroteLabel]] as const).map(([id, name, says]) => on[id] && says && <span key={id} className="block"><span className="font-medium text-foreground">{name}:</span> {says}</span>)}
        </span>
        <Track s={s} on={on} />
      </button>
      {open && (
        <div id={`more-${s.id}`} className="mb-4 max-w-3xl space-y-5 border-l-2 border-bronze bg-background py-1 pl-4">
          <div className="space-y-2">
            <p className="font-prose text-lg leading-relaxed"><Words text={s.line} /></p>
            <Cites cites={s.cites} sources={sources} />
            {s.href ? <Link href={s.href} className={link}>Read the story</Link> : <p className="text-sm text-foreground/70">We have only this short card for it so far.</p>}
          </div>
          {on.biblical && (
            <div className="space-y-2">
              <h3 className="font-semibold">When it takes place: {s.setLabel}</h3>
              {s.setText && <p className="leading-relaxed text-foreground/85"><Words text={s.setText} /></p>}
              <Dates spans={s.set.filter((x) => !s.history?.spans.includes(x))} />
              <Sources cites={[...s.setCites, ...s.set.filter((x) => !s.history?.spans.includes(x)).flatMap((x) => x.cites)]} sources={sources} />
            </div>
          )}
          {on.authorship && (
            <div className="space-y-2">
              <h3 className="font-semibold">When it was written: {s.wroteLabel}</h3>
              {s.wrote.text && <p className="leading-relaxed text-foreground/85"><Words text={s.wrote.text} /></p>}
              <Cites cites={s.wrote.cites} sources={sources} />
              <Dates spans={s.wroteMore} />
            </div>
          )}
          {s.history && (on.scholarship ? (
            <div className="space-y-2">
              <h3 className="font-semibold">What historians say: {s.history.label}</h3>
              {s.history.text && <p className="leading-relaxed text-foreground/85"><Words text={s.history.text} /></p>}
              <Dates spans={s.history.spans} />
              <Sources cites={[...s.history.cites, ...s.history.spans.flatMap((x) => x.cites)]} sources={sources} />
            </div>
          ) : <button type="button" onClick={ask} className={`${link} min-h-9 text-left`}>Show modern scholarship</button>)}
          {s.kept.map((k) => (
            <div key={k.name} className="space-y-2">
              <h3 className="font-semibold">Still kept: {k.href ? <Link href={k.href} className={link}>{k.name}</Link> : k.name}</h3>
              <p className="leading-relaxed text-foreground/85"><Words text={k.text} /> When: {k.when}.</p>
              <Cites cites={k.cites} sources={sources} />
            </div>
          ))}
        </div>
      )}
    </li>
  );
}

/** Every story by when it is set and when it was written. A row opens in place. */
export function StoryTimes({ groups, sources }: { groups: StoryTimeGroup[]; sources: SourceNames }) {
  const [order, setOrder] = useState<"set" | "wrote">("set");
  const [on, setOn] = useState(LAYERS_AT_FIRST);
  const [keptOnly, setKeptOnly] = useState(false);
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const toggle = (id: string) => setOpen((was) => { const now = new Set(was); if (!now.delete(id)) now.add(id); return now; });
  // A link to one story opens its row.
  useEffect(() => {
    const look = () => { const id = decodeURIComponent(window.location.hash.slice(1)); if (id) { setOpen((was) => new Set(was).add(id)); document.getElementById(id)?.scrollIntoView(); } };
    look();
    window.addEventListener("hashchange", look);
    return () => window.removeEventListener("hashchange", look);
  }, []);
  const wanted = (s: StoryTime) => !keptOnly || s.kept.length > 0;
  const shown: StoryTimeGroup[] = order === "set"
    ? groups.map((g) => ({ ...g, stories: g.stories.filter(wanted) })).filter((g) => g.stories.length > 0)
    : [{ id: "all", label: "Oldest writing first", note: "Dates of writing are the best guesses of scholars.", stories: groups.flatMap((g) => g.stories).filter(wanted).sort((a, b) => a.wrote.from + a.wrote.to - b.wrote.from - b.wrote.to) }];
  const chip = "min-h-9 rounded-full border px-3 py-1 text-sm font-medium aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background border-foreground/40 hover:border-foreground";

  return (
    <div className="space-y-6">
      <Layers on={on} set={setOn} says={{ biblical: "When the story takes place, as the Bible tells it. Later stories use their own books.", authorship: "When people probably wrote it down.", scholarship: "What historians say about whether and when it happened." }} />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div role="group" aria-label="Put in order by" className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-foreground/75">Order</span>
          {ORDERS.map(([id, label]) => <button key={id} type="button" aria-pressed={order === id} onClick={() => setOrder(id)} className={chip}>{label}</button>)}
        </div>
        <button type="button" aria-pressed={keptOnly} onClick={() => setKeptOnly(!keptOnly)} className={chip}>Only stories behind a holiday or custom</button>
      </div>
      <p className="flex items-center gap-2 text-sm text-foreground/80"><span aria-hidden className="h-2 w-6 shrink-0 rounded-[2px] border border-dashed" style={guess("var(--foreground)")} />A pale bar with a broken edge is a best guess.</p>
      <div className="space-y-10">
        {shown.map((g) => (
          <section key={g.id} aria-labelledby={`t-${g.id}`} className="space-y-2">
            <h2 id={`t-${g.id}`} className="font-display text-2xl font-semibold tracking-tight">{g.label}{g.note && <span className="ml-3 font-sans text-sm font-normal tracking-normal text-foreground/70">{g.note}</span>}</h2>
            <div className="relative">
              <div aria-hidden className="relative h-5 text-xs tabular-nums text-foreground/70">
                {TICKS.map(([y, label], i) => <span key={y} className={cn("absolute -translate-x-1/2 whitespace-nowrap", i % 2 === 1 && i < 5 && "max-sm:hidden")} style={{ left: `${place(y)}%` }}>{label}</span>)}
              </div>
              <div className="relative">
                <div aria-hidden className="pointer-events-none absolute inset-0">
                  <span className="absolute inset-y-0 left-0 bg-foreground/[0.04]" style={{ width: `${place(-1800)}%` }} />
                  <span className="absolute inset-y-0 right-0 bg-foreground/[0.04]" style={{ left: `${place(200)}%` }} />
                  {TICKS.map(([y]) => <span key={y} className="absolute inset-y-0 w-px bg-[var(--limestone-line)]" style={{ left: `${place(y)}%` }} />)}
                </div>
                <ol className="relative divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
                  {g.stories.map((s) => <Row key={s.id} s={s} sources={sources} on={on} ask={() => setOn((was) => ({ ...was, scholarship: true }))} open={open.has(s.id)} toggle={() => toggle(s.id)} />)}
                </ol>
              </div>
            </div>
          </section>
        ))}
      </div>
      <p className="max-w-2xl text-sm leading-relaxed text-foreground/75">The shaded ends are squeezed. The left one covers two thousand years, back to Adam on the traditional Jewish count. The right one runs from 200 CE to today.</p>
    </div>
  );
}
