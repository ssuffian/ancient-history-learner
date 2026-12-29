"use client";

import Link from "next/link";
import { Fragment, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { Writing } from "@/lib/torah/schema";
import type { Telling, ToldGroup, ToldStory } from "@/lib/torah/tellings";
import { FAITHS, type Faith } from "@/lib/torah/voices";
import { cn } from "@/lib/utils";
import { Cites, type SourceNames } from "./Cites";
import { EraJumps } from "./EraJumps";
import { PillRow } from "./PillRow";
import { Words } from "./Words";

const link = "text-lapis underline underline-offset-2";
/** A name that reads upward. `sideways` keeps the apostrophe of Qur’an with its letters. */
const UP = "mx-auto block rotate-180 leading-none [text-orientation:sideways] [writing-mode:vertical-rl]";
const ink = (voice: string) => `var(--voice-${voice})`;
const LABEL = Object.fromEntries(FAITHS.map((f) => [f.id, f.label])) as Record<Faith, string>;

/** The full stories down the side, the writings across the top, and a mark where one tells the other. */
export function WhoTellsIt({ groups, writings, sources }: { groups: ToldGroup[]; writings: Writing[]; sources: SourceNames }) {
  const [on, setOn] = useState<Record<Faith, boolean>>({ jewish: true, christian: true, islamic: true });
  const [picked, setPicked] = useState<string | null>(null);
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const toggle = (id: string) => setOpen((was) => { const now = new Set(was); if (!now.delete(id)) now.add(id); return now; });

  const columns = writings.filter((w) => on[w.voice]);
  const stories = groups.flatMap((g) => g.stories);
  const by = (s: ToldStory, id: string) => s.tellings.find((t) => t.writings.includes(id));
  const others = (s: ToldStory) => s.tellings.filter((t) => t.writings.length === 0 && on[t.voice]);
  const seen = (t: Telling) => on[t.voice];
  const chosen = columns.find((w) => w.id === picked);
  const pick = (id: string) => setPicked(id === chosen?.id ? null : id);
  const span = columns.length + 2;

  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Show writings that are</legend>
        <div className="flex flex-wrap gap-x-6">
          {FAITHS.map((f) => (
            <label key={f.id} className="flex min-h-11 cursor-pointer items-center gap-2 font-medium">
              <input type="checkbox" checked={on[f.id]} onChange={(e) => setOn({ ...on, [f.id]: e.target.checked })} className="size-5" style={{ accentColor: ink(f.id) }} />
              <span aria-hidden className="size-3 rounded-full" style={{ background: ink(f.id) }} />{f.label}
            </label>
          ))}
        </div>
      </fieldset>
      <EraJumps groups={groups} />
      {columns.length > 0 && (
        <div className="space-y-1.5">
          <p id="writings" className="text-sm font-medium">Tap a writing to see which stories it tells</p>
          <PillRow at={chosen?.id}><div role="group" aria-labelledby="writings" className="flex w-max gap-2 lg:w-auto lg:flex-wrap">
            {columns.map((w) => (
              <button key={w.id} type="button" aria-pressed={w.id === chosen?.id} onClick={() => pick(w.id)} className="flex min-h-10 shrink-0 items-center gap-2 rounded-full border border-foreground/40 px-3.5 text-sm font-medium hover:border-foreground aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background">
                <span aria-hidden className="size-2.5 rounded-full ring-1 ring-background" style={{ background: ink(w.voice) }} />{w.name}
              </button>
            ))}
          </div></PillRow>
        </div>
      )}
      <div aria-live="polite">
        {chosen && (
          <div className="max-w-2xl space-y-1.5 border-l-4 pl-4 leading-relaxed" style={{ borderColor: ink(chosen.voice) }}>
            <p><strong className="font-semibold">{chosen.name}</strong> <span className="text-sm text-foreground/75">{chosen.when}. {LABEL[chosen.voice]}.</span></p>
            <p className="text-foreground/85"><Words text={chosen.text} /></p>
            <p className="text-foreground/85">We quote it for {stories.filter((s) => by(s, chosen.id)).length} of these {stories.length} stories. They are marked below.</p>
          </div>
        )}
      </div>

      <table className="w-full table-fixed border-collapse">
        <caption className="pb-3 text-left text-sm leading-relaxed text-foreground/80">The writings run from the oldest on the left to the newest on the right. A dot means that we quote the writing for that story. No dot means only that we do not quote it here. It may still tell the story. Tap a story to read what each one says.</caption>
        <colgroup><col className="w-[34%] sm:w-[30%]" />{columns.map((w) => <col key={w.id} />)}<col className="w-[8.5%]" /></colgroup>
        <thead>
          <tr>
            <th scope="col" className="sticky top-0 z-10 bg-background pb-1.5 text-left align-bottom text-xs font-medium text-foreground/70">Story</th>
            {columns.map((w) => (
              <th key={w.id} scope="col" onClick={() => pick(w.id)} className={cn("sticky top-0 z-10 h-28 cursor-pointer bg-background p-0 pb-1.5 align-bottom text-xs whitespace-nowrap", w.id === chosen?.id ? "font-bold" : "font-medium", chosen && w.id !== chosen.id && "text-foreground/60")}>
                <span className={UP}>{w.short}</span>
              </th>
            ))}
            <th scope="col" className="sticky top-0 z-10 bg-background p-0 pb-1.5 align-bottom text-xs font-medium whitespace-nowrap"><span className={UP}>Others</span></th>
          </tr>
        </thead>
        {groups.map((g) => (
          <tbody key={g.id}>
            <tr><th id={`t-${g.id}`} scope="colgroup" colSpan={span} className="scroll-mt-28 border-b border-foreground/30 pt-6 pb-1.5 text-left font-display text-lg font-semibold">{g.label}</th></tr>
            {g.stories.map((s) => {
              const isOpen = open.has(s.id);
              const lit = chosen && by(s, chosen.id);
              const rest = others(s);
              return (
                <Fragment key={s.id}>
                  <tr data-story={s.id} onClick={() => toggle(s.id)} className={cn("cursor-pointer border-b border-[var(--limestone-line)] hover:bg-foreground/5", chosen && !lit && "text-foreground/60")}>
                    <th scope="row" className="py-0 pr-1 text-left font-medium">
                      <button type="button" aria-expanded={isOpen} aria-controls={`told-${s.id}`} onClick={(e) => { e.stopPropagation(); toggle(s.id); }} className={cn("flex min-h-11 w-full items-center gap-1 py-1.5 text-left text-sm leading-tight", lit && "font-bold")}>
                        <span className="min-w-0 flex-1">{s.title}</span>
                        <ChevronDown aria-hidden className={cn("size-3.5 shrink-0 text-foreground/60 transition-transform", isOpen && "rotate-180")} />
                      </button>
                    </th>
                    {columns.map((w) => {
                      const t = by(s, w.id);
                      return (
                        <td key={w.id} className={cn("p-0 text-center", w.id === chosen?.id && "bg-foreground/10")}>
                          {t ? <span role="img" aria-label="Yes" className={cn("inline-block rounded-full align-middle", w.id === chosen?.id ? "size-4" : "size-3", chosen && w.id !== chosen.id && "opacity-35")} style={{ background: ink(w.voice) }} />
                            : <span role="img" aria-label="Not quoted" className="inline-block size-1 rounded-full bg-foreground/25 align-middle" />}
                        </td>
                      );
                    })}
                    <td className="p-0 text-center text-xs tabular-nums text-foreground/80">{rest.length > 0 && `+${rest.length}`}</td>
                  </tr>
                  {isOpen && (
                    <tr id={`told-${s.id}`}>
                      <td colSpan={span} className="border-b border-[var(--limestone-line)] pt-2 pb-6">
                        <div className="max-w-2xl space-y-4">
                          <p className="text-sm leading-relaxed text-foreground/85"><strong className="font-semibold">Takes place:</strong> {s.setLabel}<br /><strong className="font-semibold">First written:</strong> {s.wroteLabel}</p>
                          {s.tellings.some(seen) ? (
                            <ol className="space-y-4">
                              {s.tellings.filter(seen).map((t) => (
                                <li key={`${t.title}${t.from}`} className={cn("space-y-1 border-l-4 pl-3", chosen && t.writings.includes(chosen.id) && "bg-foreground/5 py-2")} style={{ borderColor: ink(t.voice) }}>
                                  <p><strong className="font-semibold">{t.title}</strong> <span className="text-sm text-foreground/75">{t.when}. {LABEL[t.voice]}.</span></p>
                                  {t.text && <p className="leading-relaxed text-foreground/85"><Words text={t.text} /></p>}
                                  <Cites cites={t.cites} sources={sources} />
                                </li>
                              ))}
                            </ol>
                          ) : <p>Nothing of the kind you chose is quoted for this story.</p>}
                          <Link href={`/stories/${s.id}`} className={link}>Read the story: {s.title}</Link>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        ))}
      </table>
    </div>
  );
}
