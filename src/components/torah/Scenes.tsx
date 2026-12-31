"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import type { ReadyStory, TorahPlace, Work } from "@/lib/torah/schema";
import { bookOf, sceneText } from "@/lib/torah/book";
import { citeNames } from "@/lib/torah/cite";
import { shows } from "@/lib/torah/voices";
import { useVoice } from "@/lib/torah/voice-store";
import { cn } from "@/lib/utils";
import { SaveButton } from "@/components/study/SaveButton";
import { AccountMore } from "./AccountMore";
import { Cites, type SourceNames } from "./Cites";
import { NearEastMap } from "./NearEastMap";
import { VoiceMark } from "./VoiceMark";
import { Words } from "./Words";

/** What is being read: a step of the story, or one teller's addition to it. */
interface Beat { scene: number; account?: number; place?: string }

/** The story in steps, with what other tellers add at each. The map follows the part in view. */
export function Scenes({ story, places, sources, works = [] }: { story: ReadyStory; places: TorahPlace[]; sources: SourceNames; works?: Work[] }) {
  const filter = useVoice();
  const [beat, setBeat] = useState<Beat>({ scene: 0 });
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const parts = list.current?.querySelectorAll<HTMLElement>("[data-scene]");
    if (!parts || typeof IntersectionObserver === "undefined") return;
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const { scene, account } = (e.target as HTMLElement).dataset;
          setBeat({ scene: Number(scene), account: account === undefined ? undefined : Number(account) });
        }
      },
      // On a phone the map covers the top of the screen, so read lower down.
      { rootMargin: window.matchMedia("(min-width: 64rem)").matches ? "-40% 0px -55% 0px" : "-62% 0px -33% 0px" },
    );
    for (const p of parts) seen.observe(p);
    return () => seen.disconnect();
  }, [filter]);

  const brief = (s: ReadyStory["scenes"][number]) =>
    story.cast.flatMap((m) => (shows(filter, m.voice) ? s.brief.filter((b) => b.teller === m.id).map((b) => ({ ...b, voice: m.voice, name: m.name })) : []));
  const visible = story.scenes.map((s) => s.accounts.filter((a) => shows(filter, a.voice)));
  const spots = story.scenes.map((s, i) => [s.place, ...visible[i].map((a) => a.place)].filter((p) => p !== undefined));
  const used = new Set(spots.flat());
  const onMap = places.filter((p) => used.has(p.id) || shows(filter, p.voice));

  const scene = story.scenes[beat.scene];
  const account = beat.account === undefined ? undefined : scene.accounts[beat.account];
  const here = beat.place ?? account?.place ?? scene.place;
  const spot = places.find((p) => p.id === here);
  // The first step always shows the whole region. A step with no place keeps the view before it.
  const near = beat.scene === 0 ? [] : spots.slice(1, beat.scene + 1).findLast((s) => s.length > 0) ?? [];
  const told = beat.place === undefined && account?.place === undefined ? scene.where : undefined;

  /** The teller's name, and for a neighbor the work it comes from: "Babylonia: Atrahasis". */
  const from = (a: ReadyStory["scenes"][number]["accounts"][number]) => {
    const name = story.cast.find((m) => m.id === a.teller)?.name;
    const titles = works.filter((w) => a.works.includes(w.id)).map((w) => w.name.replace(/^The /, "")).join(" and ");
    return name && a.voice === "neighbors" && titles ? `${name}: ${titles}` : name;
  };

  const Pin = ({ id, at }: { id?: string; at: Beat }) => {
    const p = places.find((x) => x.id === id);
    if (!p) return null;
    return (
      <button
        type="button"
        aria-pressed={here === p.id && beat.scene === at.scene}
        onClick={() => setBeat({ ...at, place: p.id })}
        className="inline-flex min-h-7 items-center gap-1 text-sm font-medium underline decoration-foreground/30 underline-offset-2 aria-pressed:decoration-2 aria-pressed:decoration-foreground"
      >
        <MapPin className="size-3.5 text-bronze" aria-hidden />{p.name}<span className="sr-only"> on the map</span>
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:gap-12">
      <ol ref={list} className="order-2 space-y-14 lg:order-1">
        {story.scenes.map((s, i) => (
          <li key={s.title} id={`step-${i + 1}`} className="grid scroll-mt-6 grid-cols-[2rem_minmax(0,1fr)] gap-x-3">
            <span aria-hidden className="pt-0.5 font-display text-2xl leading-none text-bronze">{i + 1}</span>
            <div className="space-y-6">
              <div data-scene={i} className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-xl font-semibold tracking-tight">{s.title}</h3>
                  <SaveButton className="-mt-1" item={{ href: `/stories/${story.id}#step-${i + 1}`, kind: `Step ${i + 1}`, title: s.title, from: story.title, text: s.text, sources: citeNames(s.cites, sources) }} />
                </div>
                {story.cast.length > 0 && <VoiceMark {...sceneText(story, s.cites)} />}
                <p className="font-prose text-lg leading-relaxed"><Words text={s.text} /></p>
                <Pin id={s.place} at={{ scene: i }} />
                <Cites cites={s.cites} sources={sources} />
              </div>
              {visible[i].length > 0 && (
                <ul aria-label={`Others on “${s.title}”`} className="space-y-6">
                  {visible[i].map((a) => {
                    const n = s.accounts.indexOf(a);
                    return (
                      <li key={a.title} id={`step-${i + 1}-${n + 1}`} data-scene={i} data-account={n} className={cn("scroll-mt-6 space-y-1.5 border-l-2 pl-4", a.theory && "border-dashed")} style={{ borderColor: `var(--voice-${a.voice})` }}>
                        <div className="flex flex-wrap items-center gap-x-4">
                          <VoiceMark voice={a.voice} from={from(a)} />
                          <Pin id={a.place} at={{ scene: i, account: n }} />
                        </div>
                        {a.theory && <p className="text-sm text-foreground/70"><strong className="font-semibold">Theory:</strong> {a.theory.toLowerCase()}</p>}
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-semibold">{a.title}</h4>
                          <SaveButton className="-mt-1.5" item={{ href: `/stories/${story.id}#step-${i + 1}-${n + 1}`, kind: from(a) ?? "Another telling", title: a.title, from: story.title, text: [a.theory && `This is a theory: ${a.theory.toLowerCase()}.`, a.text, a.matters && `Why it matters: ${a.matters}`].filter(Boolean).join("\n\n"), sources: citeNames(a.cites, sources) }} />
                        </div>
                        <p className="leading-relaxed text-foreground/85"><Words text={a.text} /></p>
                        {a.matters && <p className="leading-relaxed text-foreground/85"><strong className="font-semibold text-foreground">Why it matters: </strong><Words text={a.matters} /></p>}
                        <AccountMore account={a} book={bookOf(story)} from={from(a)} sources={sources} works={works} />
                        <Cites cites={a.cites} sources={sources} />
                      </li>
                    );
                  })}
                </ul>
              )}
              {brief(s).length > 0 && (
                <dl aria-label={`In brief on “${s.title}”`} className="space-y-3 border-t border-[var(--limestone-line)] pt-4 text-sm leading-relaxed">
                  {brief(s).map((b) => (
                    <div key={b.teller} className="space-y-1">
                      <dt><VoiceMark voice={b.voice} from={b.name} /></dt>
                      <dd className="space-y-1 text-foreground/80"><p><Words text={b.text} /></p><Cites cites={b.cites} sources={sources} /></dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </li>
        ))}
      </ol>
      <figure className="sticky top-0 z-10 order-1 -mx-4 space-y-2 border-b border-[var(--limestone-line)] bg-background px-4 py-2 lg:top-6 lg:z-auto lg:order-2 lg:mx-0 lg:self-start lg:border-0 lg:p-0">
        <NearEastMap places={onMap} active={here} focus={near.length > 0 ? near : "wide"} className="mx-auto h-[34svh] w-auto max-w-full lg:h-auto lg:w-full" title={`Map for ${story.title}`} />
        <figcaption className="line-clamp-3 h-[3.75rem] text-sm text-foreground/70 lg:line-clamp-none lg:h-auto lg:min-h-16">
          {told ?? (spot ? <><strong className="font-medium text-foreground">{spot.name}.</strong> {spot.note}</> : "A dashed circle marks a place nobody is sure of.")}
        </figcaption>
      </figure>
    </div>
  );
}
