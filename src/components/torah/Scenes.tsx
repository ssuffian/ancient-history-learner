"use client";

import { useEffect, useRef, useState } from "react";
import type { ReadyStory, TorahPlace } from "@/lib/torah/schema";
import { shows } from "@/lib/torah/voices";
import { useVoice } from "@/lib/torah/voice-store";
import { Cites, type SourceNames } from "./Cites";
import { NearEastMap } from "./NearEastMap";

/** The story in steps. The map beside it marks where the step in view happens. */
export function Scenes({ story, places, sources }: { story: ReadyStory; places: TorahPlace[]; sources: SourceNames }) {
  const filter = useVoice();
  const [at, setAt] = useState(0);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const items = list.current?.children;
    if (!items || typeof IntersectionObserver === "undefined") return;
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setAt(Number((e.target as HTMLElement).dataset.i));
      },
      // On a phone the map covers the top of the screen, so read lower down.
      { rootMargin: window.matchMedia("(min-width: 64rem)").matches ? "-40% 0px -45% 0px" : "-60% 0px -25% 0px" },
    );
    for (const item of items) seen.observe(item);
    return () => seen.disconnect();
  }, []);

  const here = story.scenes[at]?.place;
  const active = places.find((p) => p.id === here);
  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-12">
      <ol ref={list} className="order-2 space-y-10 lg:order-1">
        {story.scenes.map((s, i) => (
          <li key={s.title} data-i={i} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3">
            <span aria-hidden className="pt-0.5 font-display text-2xl leading-none text-bronze">{i + 1}</span>
            <div className="space-y-2">
              <h3 className="font-display text-xl font-semibold tracking-tight">{s.title}</h3>
              <p className="font-prose text-lg leading-relaxed">{s.text}</p>
              <Cites cites={s.cites} sources={sources} />
            </div>
          </li>
        ))}
      </ol>
      <figure className="sticky top-0 z-10 order-1 -mx-4 space-y-2 border-b border-[var(--limestone-line)] bg-background px-4 py-2 lg:top-6 lg:z-auto lg:order-2 lg:mx-0 lg:self-start lg:border-0 lg:p-0">
        <NearEastMap places={places.filter((p) => shows(filter, p.voice))} active={here} className="mx-auto h-[38svh] w-auto max-w-full lg:h-auto lg:w-full" title={`Map for ${story.title}`} />
        <figcaption className="line-clamp-2 h-10 text-sm lg:line-clamp-none lg:h-auto lg:min-h-10 text-foreground/70">
          {active ? <><strong className="font-medium text-foreground">{active.name}.</strong> {active.note}</> : "A dashed circle marks a place nobody is sure of."}
        </figcaption>
      </figure>
    </div>
  );
}
