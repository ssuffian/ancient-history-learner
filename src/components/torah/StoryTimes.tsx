"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { place, type StoryTime, type StoryTimeGroup } from "@/lib/torah/story-times";
import { cn } from "@/lib/utils";
import { Cites, type SourceNames } from "./Cites";
import { EraJumps } from "./EraJumps";
import { Words } from "./Words";

const TICKS = [[-1800, "1800 BCE"], [-1400, "1400"], [-1000, "1000"], [-600, "600"], [-200, "200"], [200, "200 CE"]] as const;
const ORDERS = [["set", "Oldest story first"], ["wrote", "Oldest writing first"]] as const;
const link = "text-lapis underline underline-offset-2";
const box = (from: number, to: number) => ({ left: `${place(from)}%`, width: `${place(to) - place(from)}%` });

/** The two bars of one story, and the thread between them. */
function Track({ s }: { s: StoryTime }) {
  const last = s.set.length > 0 ? Math.max(...s.set.map((x) => x.to)) : undefined;
  return (
    <span aria-hidden className="relative block h-5">
      {last !== undefined && last < s.wrote.from && <span className="absolute top-1/2 border-t border-dotted border-foreground/45" style={box(last, s.wrote.from)} />}
      {s.set.map((x) => <span key={`${x.from}${x.label}`} className={cn("absolute top-0.5 h-2 min-w-2 rounded-[2px] border border-bronze", x.guess ? "border-dashed bg-bronze/35" : "bg-bronze")} style={box(x.from, x.to)} />)}
      <span className="absolute bottom-0.5 h-2 min-w-2 rounded-[2px] border border-dashed border-lapis bg-lapis/45" style={box(s.wrote.from, s.wrote.to)} />
    </span>
  );
}

function Row({ s, sources, open, toggle }: { s: StoryTime; sources: SourceNames; open: boolean; toggle: () => void }) {
  return (
    <li id={s.id} className="scroll-mt-6">
      <button type="button" aria-expanded={open} aria-controls={`more-${s.id}`} onClick={toggle} className="block w-full space-y-1 py-2.5 text-left hover:bg-foreground/5">
        <span className="flex items-baseline gap-3">
          <span className="flex-1 font-display text-lg font-semibold leading-tight">{s.title}
            {s.kept.map((k) => <span key={k.name} className="ml-2 inline-block rounded-full border border-foreground/40 px-2 align-[0.1em] font-sans text-xs font-medium leading-5"><span className="sr-only">Still kept: </span>{k.name}</span>)}
          </span>
          <ChevronDown className={cn("size-4 shrink-0 self-center text-foreground/60 transition-transform", open && "rotate-180")} aria-hidden />
        </span>
        <span className="block text-sm leading-snug text-foreground/80 sm:flex sm:gap-x-6"><span className="block"><span className="font-medium text-foreground">Takes place:</span> {s.setLabel}</span><span className="block"><span className="font-medium text-foreground">Written:</span> {s.wroteLabel}</span></span>
        <Track s={s} />
      </button>
      {open && (
        <div id={`more-${s.id}`} className="mb-4 max-w-3xl space-y-5 border-l-2 border-bronze bg-background py-1 pl-4">
          <div className="space-y-2">
            <p className="font-prose text-lg leading-relaxed"><Words text={s.line} /></p>
            <Cites cites={s.cites} sources={sources} />
            {s.href ? <Link href={s.href} className={link}>Read the story</Link> : <p className="text-sm text-foreground/70">We have only this short card for it so far.</p>}
          </div>
          <div className="space-y-2">
            <h3 className="font-semibold">When it takes place: {s.setLabel}</h3>
            {s.setText && <p className="leading-relaxed text-foreground/85"><Words text={s.setText} /></p>}
            {s.set.filter((x) => x.title).map((x) => <p key={x.title} className="leading-relaxed text-foreground/85"><strong className="font-semibold">{x.title}</strong>, {x.label}. {x.text && <Words text={x.text} />}</p>)}
            <Cites cites={[...new Map([...s.setCites, ...s.set.flatMap((x) => x.cites)].map((c) => [`${c.sourceId}|${c.locus}`, c])).values()]} sources={sources} />
          </div>
          <div className="space-y-2">
            <h3 className="font-semibold">When it was written: {s.wroteLabel}</h3>
            {s.wrote.text && <p className="leading-relaxed text-foreground/85"><Words text={s.wrote.text} /></p>}
            <Cites cites={s.wrote.cites} sources={sources} />
            {s.wroteMore.length > 0 && <ul className="space-y-1.5">{s.wroteMore.map((x) => <li key={x.title} className="leading-relaxed text-foreground/85"><strong className="font-semibold">{x.title}</strong>, {x.label}. {x.text && <Words text={x.text} />}</li>)}</ul>}
          </div>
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
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div role="group" aria-label="Put in order by" className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-foreground/75">Order</span>
          {ORDERS.map(([id, label]) => <button key={id} type="button" aria-pressed={order === id} onClick={() => setOrder(id)} className={chip}>{label}</button>)}
        </div>
        <button type="button" aria-pressed={keptOnly} onClick={() => setKeptOnly(!keptOnly)} className={chip}>Only stories behind a holiday or custom</button>
      </div>
      {order === "set" && <EraJumps groups={shown} />}
      <ul className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-foreground/80">
        <li className="flex items-center gap-2"><span aria-hidden className="h-2 w-6 rounded-[2px] bg-bronze" />When it takes place</li>
        <li className="flex items-center gap-2"><span aria-hidden className="h-2 w-6 rounded-[2px] border border-dashed border-lapis bg-lapis/45" />When it was probably written</li>
        <li className="flex items-center gap-2"><span aria-hidden className="h-2 w-6 rounded-[2px] border border-dashed border-bronze bg-bronze/35" />A broken edge is a best guess</li>
      </ul>
      <div className="space-y-10">
        {shown.map((g) => (
          <section key={g.id} aria-labelledby={`t-${g.id}`} className="space-y-2">
            <h2 id={`t-${g.id}`} className="scroll-mt-4 font-display text-[1.75rem] leading-tight font-semibold tracking-tight">{g.label}{g.note && <span className="ml-3 font-sans text-sm font-normal tracking-normal text-foreground/70">{g.note}</span>}</h2>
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
                  {g.stories.map((s) => <Row key={s.id} s={s} sources={sources} open={open.has(s.id)} toggle={() => toggle(s.id)} />)}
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
