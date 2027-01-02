"use client";

import { inTorah, textOf } from "@/lib/torah/book";
import Link from "next/link";
import { aliveAt } from "@/lib/torah/kin";
import type { ReadyStory, TorahPerson, TorahPlace, TorahStory } from "@/lib/torah/schema";
import { shows } from "@/lib/torah/voices";
import { useVoice } from "@/lib/torah/voice-store";
import { Cites, type SourceNames } from "./Cites";
import { LifespanChart } from "./LifespanChart";
import { NearEastMap } from "./NearEastMap";
import { Basis } from "./Basis";
import { VoiceNote } from "./VoiceGroup";
import { PlaceList } from "./PlaceList";

export interface WhenWhereData { stories: TorahStory[]; people: TorahPerson[]; places: TorahPlace[]; sources: SourceNames }

export function WhenWhereView({ data, storyId }: { data: WhenWhereData; storyId?: string | null }) {
  const filter = useVoice();
  const { stories, people, places, sources } = data;
  const ready = stories.filter((s): s is ReadyStory => s.status === "ready");
  const story = ready.find((s) => s.id === storyId) ?? ready[0];
  const here = places.filter((p) => story.places.includes(p.id) && shows(filter, p.voice));
  const { year } = story.torahTime;
  const alive = year === undefined ? [] : aliveAt(people, year);

  return (
    <div className="space-y-14">
      <VoiceNote has={[...places.filter((p) => story.places.includes(p.id)).map((p) => p.voice), "neighbors", "scholars"]} />

      <section aria-labelledby="where" className="space-y-5">
        <h2 id="where" className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight">Where: {story.title}</h2>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <NearEastMap places={here} title={`Map for ${story.title}`} />
          <PlaceList places={here} sources={sources} />
        </div>
      </section>

      <section aria-labelledby="count" className="space-y-5">
        <div className="max-w-2xl space-y-2">
          <h2 id="count" className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight">{textOf(story) === "main story" ? "When, by its first tellers’ count" : !inTorah(story) ? "When, by the Hebrew Bible’s own count" : "Who was alive, by the Torah’s own count"}</h2>
          <p className="text-lg font-semibold">{story.torahTime.label} <Basis basis={story.torahTime.basis} /></p>
          <p className="leading-relaxed text-foreground/80">{story.torahTime.text}</p>
          {year !== undefined && alive.length > 0 && (
            <p className="leading-relaxed"><strong className="font-semibold">Alive in year {year}:</strong> {alive.map((p) => p.name).join(", ")}.</p>
          )}
          <Cites cites={story.torahTime.cites} sources={sources} />
        </div>
        {inTorah(story) && <LifespanChart sources={sources} people={people} year={year} yearLabel={year === undefined ? undefined : `year ${year}, ${story.title}`} />}
      </section>

      <section aria-labelledby="history" className="space-y-6">
        <div className="max-w-2xl space-y-2">
          <h2 id="history" className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight">What history can say</h2>
          <p className="text-lg font-semibold">{story.history.label}</p>
          <p className="leading-relaxed text-foreground/80">{story.history.text}</p>
          <Cites cites={story.history.cites} sources={sources} />
        </div>
        {story.history.windows.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2">
            {story.history.windows.map((w) => (
              <div key={w.label} className="space-y-2 border-t-2 border-bronze pt-3">
                <h3 className="font-display text-xl font-semibold">{w.label}</h3>
                <p className="leading-relaxed text-foreground/85">{w.text}</p>
                <Cites cites={w.cites} sources={sources} />
              </div>
            ))}
          </div>
        )}
        {story.meanwhile.length > 0 && (shows(filter, "neighbors") || shows(filter, "scholars")) && (
          <div className="space-y-4">
            <h3 className="font-display text-xl font-semibold">Meanwhile, nearby</h3>
            <dl className="max-w-3xl divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
              {story.meanwhile.map((m) => (
                <div key={m.who} className="grid gap-1 py-4 sm:grid-cols-[11rem_minmax(0,1fr)]">
                  <dt className="font-semibold">{m.who}</dt>
                  <dd className="space-y-1.5 leading-relaxed text-foreground/85">{m.text}<Cites cites={m.cites} sources={sources} /></dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        <Link href={`/stories/${story.id}`} className="inline-block text-lapis underline underline-offset-2">Read {story.title}</Link>
      </section>
    </div>
  );
}

