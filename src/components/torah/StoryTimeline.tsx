"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import type { Dated, ReadyStory, Voice, Work } from "@/lib/torah/schema";
import { bookOf, ownCount, sceneText, textOf } from "@/lib/torah/book";
import { useVoice } from "@/lib/torah/voice-store";
import { shows } from "@/lib/torah/voices";
import { cn } from "@/lib/utils";
import { Basis } from "./Basis";
import { Cites, type SourceNames } from "./Cites";
import { FullerBody } from "./Deeper";
import { Modal } from "./Modal";
import { VOICE_ICON } from "./VoiceMark";
import { WorkCard } from "./WorkCard";
import { Words } from "./Words";

const START = -3000, END = 2050;
const pct = (year: number) => ((year - START) / (END - START)) * 100;
const TICKS = [[-3000, "3000 BCE"], [-2000, "2000"], [-1000, "1000"], [1, "1 CE"], [1000, "1000"], [2000, "2000"]] as const;
type Mark = Dated & { voice: Voice };

const bar = (x: Mark) => {
  const color = `var(--voice-${x.voice})`;
  return { borderColor: color, background: x.guess ? `color-mix(in srgb, ${color} 30%, transparent)` : color };
};

/** One dated thing inside an open row: what it is, when, and what it rests on. */
function Entry({ entry, works, sources }: { entry: Mark; works: Work[]; sources: SourceNames }) {
  return (
    <li className="space-y-1">
      <p className="flex flex-wrap items-baseline gap-x-3">
        <span className="font-semibold"><span aria-hidden className={cn("mr-2 inline-block size-2.5 rounded-[3px]", entry.guess && "border border-dashed")} style={bar(entry)} />{entry.title}</span>
        <span className="text-sm text-foreground/75">{entry.when}{entry.guess && <span className="sr-only"> (a best guess)</span>}</span>
      </p>
      {entry.text && <p className="leading-relaxed text-foreground/85"><Words text={entry.text} /></p>}
      {works.filter((w) => entry.works.includes(w.id)).map((w) => <WorkCard key={w.id} work={w} sources={sources} />)}
      <Cites cites={entry.cites} sources={sources} />
    </li>
  );
}

/**
 * When the story is set, when it was written, and when each teller spoke, on one scale.
 * It is also the list of tellers, in the order they are heard. A row opens in place.
 */
export function StoryTimeline({ story, works, sources }: { story: ReadyStory; works: Work[]; sources: SourceNames }) {
  const filter = useVoice();
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const [full, setFull] = useState(false);
  const { timeline, torahTime, history, written, fuller } = story;
  const { band } = timeline;
  const seen = (items: Mark[]) => items.filter((x) => shows(filter, x.voice));
  const entries = (items: Mark[]) => items.length > 0 && <ul className="space-y-4">{items.map((x) => <Entry key={x.title} entry={x} works={works} sources={sources} />)}</ul>;
  const eyebrow = "eyebrow";

  /** Whose text the story itself is: the first scene decides. */
  const own = sceneText(story, story.scenes[0].cites).voice;

  const rows: { id: string; voice: Voice; name: string; when: string; marks: Mark[]; panel: ReactNode }[] = [
    {
      id: "set", voice: own, name: "When it is set", when: torahTime.label, marks: seen(timeline.set),
      panel: (
        <>
          <div className="space-y-1.5">
            <p className={eyebrow}>{ownCount(story)}</p>
            <p className="font-semibold">{torahTime.label} <Basis basis={torahTime.basis} /></p>
            <p className="leading-relaxed text-foreground/85"><Words text={torahTime.text} /></p>
            <Cites cites={torahTime.cites} sources={sources} />
          </div>
          <div className="space-y-1.5">
            <p className={eyebrow}>By history</p>
            <p className="font-semibold">{history.label}</p>
            <p className="leading-relaxed text-foreground/85"><Words text={history.text} /></p>
            <Cites cites={history.cites} sources={sources} />
            {history.windows.map((w) => (
              <div key={w.label} className="space-y-1 border-l-2 border-bronze pl-3 pt-1">
                <p className="font-semibold">{w.label}</p>
                <p className="leading-relaxed text-foreground/85"><Words text={w.text} /></p>
                <Cites cites={w.cites} sources={sources} />
              </div>
            ))}
          </div>
          <div className="space-y-2">
            <p className={eyebrow}>On the timeline</p>
            {entries(seen(timeline.set))}
          </div>
          <Link href={`/when-where/${story.id}`} className="inline-block text-lapis underline underline-offset-2">See who was alive and what else was happening</Link>
        </>
      ),
    },
    {
      id: "written", voice: own, name: `${bookOf(story)} is written`, when: written?.label ?? band.label, marks: seen(timeline.written),
      panel: (
        <>
          {written && <p className="leading-relaxed text-foreground/85"><Words text={written.short} /></p>}
          {entries(seen(timeline.written))}
          {written && <a href="#written" className="inline-block text-lapis underline underline-offset-2">Who might have written it, and why</a>}
        </>
      ),
    },
    ...story.cast.filter((m) => shows(filter, m.voice)).map((m) => {
      const marks = m.entries.map((x) => ({ ...x, voice: m.voice }));
      const named = new Set(marks.flatMap((x) => x.works));
      const rest = works.filter((w) => m.works.includes(w.id) && !named.has(w.id));
      return {
        id: m.id, voice: m.voice, name: m.name, when: m.when, marks,
        panel: (
          <>
            <p className="leading-relaxed text-foreground/85"><Words text={m.line} /></p>
            {m.voice === "scholars" && (
              <p className="border-l-2 border-dashed border-foreground/40 pl-3 text-sm leading-relaxed text-foreground/80">
                In the steps, <strong className="font-semibold">Theory</strong> and a broken line mark what scholars have worked out from clues. Nobody has found the text itself.
              </p>
            )}
            {entries(marks)}
            {rest.length > 0 && <div className="space-y-3">{rest.map((w) => <WorkCard key={w.id} work={w} sources={sources} />)}</div>}
            {fuller?.teller === m.id && (
              <button type="button" aria-haspopup="dialog" onClick={() => setFull(true)} className="min-h-9 rounded-full border border-foreground/40 px-3 py-1 text-left text-sm font-medium hover:border-foreground">
                Read it whole: {fuller.title}
              </button>
            )}
          </>
        ),
      };
    }),
  ];
  const toggle = (id: string) => setOpen((was) => { const now = new Set(was); if (!now.delete(id)) now.add(id); return now; });

  return (
    <section aria-labelledby="tellers" className="max-w-3xl space-y-3">
      <div className="space-y-1.5">
        <h3 id="tellers" className="scroll-mt-6 font-display text-xl font-semibold">When, and who is telling it</h3>
        <p className="leading-relaxed text-foreground/85">{timeline.line}</p>
      </div>
      <div>
        <div aria-hidden className="relative h-5 text-xs tabular-nums text-foreground/65">
          {TICKS.map(([y, label], i) => (
            <span key={y} className={cn("absolute whitespace-nowrap", i === TICKS.length - 1 ? "-translate-x-full" : i > 0 && "-translate-x-1/2", i === 1 && "max-sm:hidden")} style={{ left: i === TICKS.length - 1 ? "100%" : `${pct(y)}%` }}>{label}</span>
          ))}
        </div>
        <div className="relative border-y border-[var(--limestone-line)]">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            {TICKS.map(([y]) => <span key={y} className="absolute inset-y-0 w-px bg-[var(--limestone-line)]" style={{ left: `${pct(y)}%` }} />)}
            <span className="absolute inset-y-0 bg-bronze/15" style={{ left: `${pct(band.from)}%`, width: `${pct(band.to) - pct(band.from)}%` }} />
          </div>
          <ol className="relative">
            {rows.map((r, i) => {
              const Icon = VOICE_ICON[r.voice];
              const on = open.has(r.id);
              return (
                <li key={r.id} className={cn(i === 2 && "border-t border-[var(--limestone-line)]")}>
                  {i === 2 && <p className="relative pt-1.5 text-sm text-foreground/75">{story.scenes.every((s) => sceneText(story, s.cites).voice === "torah") ? `At each step the ${textOf(story)} speaks first, then:` : "At each step the main story comes first, then:"}</p>}
                  <button type="button" aria-expanded={on} aria-controls={`row-${r.id}`} onClick={() => toggle(r.id)} className="block min-h-11 w-full space-y-0.5 rounded-sm py-1.5 text-left hover:bg-foreground/5">
                    <span className="flex items-baseline gap-x-3">
                      <span className="flex flex-1 flex-wrap items-baseline gap-x-3">
                        <span className="inline-flex items-baseline gap-1.5 font-semibold">
                          {i > 1 && <Icon className="size-4 shrink-0 self-center" style={{ color: `var(--voice-${r.voice})` }} aria-hidden />}
                          {r.name}
                        </span>
                        <span className="text-sm text-foreground/75">{r.when}</span>
                      </span>
                      <ChevronDown className={cn("size-4 shrink-0 self-center text-foreground/60 transition-transform", on && "rotate-180")} aria-hidden />
                    </span>
                    <span aria-hidden className="relative block h-2.5">
                      {r.marks.map((x) => (
                        <span key={x.title} className={cn("absolute inset-y-0 min-w-1.5 rounded-[3px]", x.guess && "border border-dashed")} style={{ left: `${pct(x.from)}%`, width: `${pct(x.to) - pct(x.from)}%`, ...bar(x) }} />
                      ))}
                    </span>
                  </button>
                  {on && (
                    <div id={`row-${r.id}`} role="region" aria-label={r.name} className="relative mb-3 space-y-5 border-l-2 bg-background py-2 pl-4" style={{ borderColor: i > 1 ? `var(--voice-${r.voice})` : "var(--bronze, currentColor)" }}>
                      {r.panel}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-foreground/75">
        <li className="flex items-center gap-2"><span aria-hidden className="h-3 w-5 bg-bronze/25" />{band.label}</li>
        <li className="flex items-center gap-2"><span aria-hidden className="h-2.5 w-5 rounded-sm border border-dashed border-foreground" />A best guess</li>
      </ul>
      {full && fuller && <Modal title={fuller.title} onClose={() => setFull(false)}><FullerBody fuller={fuller} sources={sources} /></Modal>}
    </section>
  );
}
