"use client";

import { useState } from "react";
import type { ReadyStory, Work } from "@/lib/torah/schema";
import { useVoice } from "@/lib/torah/voice-store";
import { VOICE_LABEL, shows } from "@/lib/torah/voices";
import { cn } from "@/lib/utils";
import { Cites, type SourceNames } from "./Cites";
import { Modal } from "./Modal";
import { VoiceMark } from "./VoiceMark";
import { WorkCard } from "./WorkCard";
import { Words } from "./Words";

const START = -3000, END = 2050;
const pct = (year: number) => ((year - START) / (END - START)) * 100;
const TICKS = [[-3000, "3000 BCE"], [-2000, "2000"], [-1000, "1000"], [1, "1 CE"], [1000, "1000"], [2000, "2000"]] as const;
type Item = NonNullable<ReadyStory["timeline"]>["groups"][number]["items"][number];

const Axis = () => (
  <div aria-hidden className="relative h-5 text-xs tabular-nums text-foreground/65">
    {TICKS.map(([y, label], i) => (
      <span key={y} className={cn("absolute whitespace-nowrap", i === TICKS.length - 1 ? "-translate-x-full" : i > 0 && "-translate-x-1/2", i === 1 && "max-sm:hidden")} style={{ left: i === TICKS.length - 1 ? "100%" : `${pct(y)}%` }}>{label}</span>
    ))}
  </div>
);

/** When the story is set, written and retold, on one scale. A tap on a row says more. */
export function Timeline({ timeline, works, sources }: { timeline: NonNullable<ReadyStory["timeline"]>; works: Work[]; sources: SourceNames }) {
  const filter = useVoice();
  const [open, setOpen] = useState<Item>();
  const { band } = timeline;
  const groups = timeline.groups.map((g) => ({ ...g, items: g.items.filter((x) => shows(filter, x.voice)) })).filter((g) => g.items.length > 0);
  return (
    <section aria-labelledby="timeline" className="space-y-5">
      <div className="max-w-2xl space-y-2">
        <h2 id="timeline" className="font-display text-2xl font-semibold tracking-tight">{timeline.title}</h2>
        <p className="font-prose text-lg leading-relaxed">{timeline.line}</p>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-foreground/75">
          <li className="flex items-center gap-2"><span aria-hidden className="h-3 w-6 bg-bronze/25" />{band.label}</li>
          <li className="flex items-center gap-2"><span aria-hidden className="h-2.5 w-6 rounded-sm border border-dashed border-foreground" />Date is a best guess</li>
        </ul>
      </div>
      <div className="max-w-4xl">
        <Axis />
        <div className="relative space-y-5 border-y border-[var(--limestone-line)] py-3">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            {TICKS.map(([y]) => <span key={y} className="absolute inset-y-0 w-px bg-[var(--limestone-line)]" style={{ left: `${pct(y)}%` }} />)}
            <span className="absolute inset-y-0 bg-bronze/15" style={{ left: `${pct(band.from)}%`, width: `${pct(band.to) - pct(band.from)}%` }} />
          </div>
          {groups.map((g) => (
            <div key={g.title} className="relative space-y-1">
              <h3 className="font-display text-lg font-semibold">{g.title}</h3>
              <ul>
                {g.items.map((x) => {
                  const color = `var(--voice-${x.voice})`;
                  return (
                    <li key={x.title}>
                      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(x)} className="block w-full space-y-1 rounded-sm py-1.5 text-left hover:bg-foreground/5">
                        <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                          <span className="font-medium underline decoration-foreground/40 decoration-dotted underline-offset-4">{x.title}</span>
                          <span className="text-sm text-foreground/75">{x.when}</span>
                        </span>
                        <span className="sr-only">, {VOICE_LABEL[x.voice]}</span>
                        <span aria-hidden className="relative block h-3">
                          <span
                            className={cn("absolute inset-y-0 min-w-2 rounded-[4px]", x.guess && "border border-dashed")}
                            style={{ left: `${pct(x.from)}%`, width: `${pct(x.to) - pct(x.from)}%`, borderColor: color, background: x.guess ? `color-mix(in srgb, ${color} 30%, transparent)` : color }}
                          />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        <Axis />
      </div>
      {open && (
        <Modal title={open.title} onClose={() => setOpen(undefined)}>
          <div className="space-y-4">
            <VoiceMark voice={open.voice} from={open.voice === "neighbors" ? works.find((w) => open.works.includes(w.id))?.who.split(",")[0] : undefined} />
            <p className="font-semibold">{open.when}</p>
            <p className="font-prose text-lg leading-relaxed"><Words text={open.text} /></p>
            {works.filter((w) => open.works.includes(w.id)).map((w) => <WorkCard key={w.id} work={w} sources={sources} />)}
            <Cites cites={open.cites} sources={sources} className="text-sm" />
          </div>
        </Modal>
      )}
    </section>
  );
}
