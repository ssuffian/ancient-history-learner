import Link from "next/link";
import type { ReactNode } from "react";
import type { Podcast, ReadyStory, TorahPlace, Work } from "@/lib/torah/schema";
import type { LineStop } from "@/lib/torah/line";
import type { StrandRun } from "@/lib/torah/strands";
import { Basis } from "./Basis";
import { Cast } from "./Cast";
import { Cites, type SourceNames } from "./Cites";
import { bookOf } from "@/lib/torah/book";
import { Compare, Debates, Fuller, TwoAccounts, Written } from "./Deeper";
import { PlaceList } from "./PlaceList";
import { Scenes } from "./Scenes";
import { Podcasts } from "./Podcasts";
import { StoryNeighbors } from "./StoryNeighbors";
import { Timeline } from "./Timeline";
import { VoiceGroup } from "./VoiceGroup";
import { VoiceMark } from "./VoiceMark";
import { VoiceSwitch } from "./VoiceSwitch";
import { Words } from "./Words";

const H2 = ({ id, children }: { id: string; children: ReactNode }) => (
  <h2 id={id} className="font-display text-2xl font-semibold tracking-tight">{children}</h2>
);

export function StoryView({ story, places, sources, works = [], before, after, essay, runs, read, podcasts = [] }: {
  story: ReadyStory;
  places: TorahPlace[];
  sources: SourceNames;
  works?: Work[];
  before?: LineStop;
  after?: LineStop;
  essay?: ReactNode;
  podcasts?: Podcast[];
  /** The weekly portions and holidays when this story is read. */
  read?: { portions: { id: string; name: string }[]; holidays: { id: string; name: string }[] };
  /** The text cut into its accounts, for a story that has `strands`. */
  runs?: StrandRun[];
}) {
  return (
    <main className="mx-auto max-w-6xl space-y-16 px-4 py-10 sm:py-14">
      <header className="space-y-6">
        <div className="space-y-3">
          <p className="eyebrow">{story.reference}</p>
          <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">{story.title}</h1>
          <p className="max-w-2xl font-prose text-xl leading-relaxed text-foreground/85">{story.line}</p>
        </div>
        <VoiceSwitch />
      </header>

      <section aria-label="Who and when" className="grid gap-10 border-y border-[var(--limestone-line)] py-8 lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="font-display text-xl font-semibold">Who</h2>
          <dl className="space-y-2 text-[0.95rem] leading-relaxed">
            {story.who.map((w) => (
              <div key={w.name}>
                <dt className="inline font-semibold">
                  {w.person ? <Link href={`/tree?person=${w.person}`} className="text-lapis underline underline-offset-2">{w.name}</Link> : w.name}
                </dt>{" "}
                <dd className="inline text-foreground/80">{w.role}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="space-y-3">
          <h2 className="font-display text-xl font-semibold">When</h2>
          <div className="space-y-5">
            <div className="space-y-1.5">
              <p className="eyebrow">By the Torah’s own count</p>
              <p className="text-lg font-semibold">{story.torahTime.label} <Basis basis={story.torahTime.basis} /></p>
              <p className="text-sm leading-relaxed text-foreground/80"><Words text={story.torahTime.text} /></p>
              <Cites cites={story.torahTime.cites} sources={sources} />
            </div>
            <div className="space-y-1.5">
              <p className="eyebrow">By history</p>
              <p className="text-lg font-semibold">{story.history.label}</p>
              <p className="text-sm leading-relaxed text-foreground/80"><Words text={story.history.text} /></p>
              <Cites cites={story.history.cites} sources={sources} />
              {story.history.windows.map((w) => (
                <div key={w.label} className="space-y-1 border-l-2 border-bronze pl-3 pt-1">
                  <p className="font-semibold">{w.label}</p>
                  <p className="text-sm leading-relaxed text-foreground/80"><Words text={w.text} /></p>
                  <Cites cites={w.cites} sources={sources} />
                </div>
              ))}
            </div>
            {story.written && (
              <div className="space-y-1.5">
                <p className="eyebrow">Written down</p>
                <p className="text-lg font-semibold">{story.written.label}</p>
                <p className="text-sm leading-relaxed text-foreground/80"><Words text={story.written.short} /></p>
                <a href="#written" className="inline-block text-sm text-lapis underline underline-offset-2">Who might have written it, and why</a>
              </div>
            )}
            <Link href={`/when-where?story=${story.id}`} className="inline-block text-sm text-lapis underline underline-offset-2">
              See who was alive and what else was happening
            </Link>
            {read && read.portions.length + read.holidays.length > 0 && (
              <div className="space-y-1.5">
                <p className="eyebrow">Read aloud each year</p>
                <p className="flex flex-wrap gap-x-4 gap-y-1">
                  {[...read.portions, ...read.holidays].map((x) => <Link key={x.id} href={`/calendar/${x.id}`} className="text-lapis underline underline-offset-2">{x.name}</Link>)}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {story.timeline && <Timeline timeline={story.timeline} works={works} sources={sources} />}

      <section aria-labelledby="what" className="space-y-8">
        <H2 id="what">What happens</H2>
        {story.cast.length > 0 && <Cast cast={story.cast} works={works} sources={sources} />}
        <Scenes story={story} places={places} sources={sources} works={works} />
      </section>

      {story.strands && runs && <TwoAccounts book={bookOf(story)} strands={story.strands} runs={runs} sources={sources} />}
      {story.written && <Written written={story.written} sources={sources} />}
      {story.compare && <Compare compare={story.compare} sources={sources} />}
      {story.fuller && <Fuller fuller={story.fuller} sources={sources} />}

      <section aria-labelledby="others" className="space-y-6">
        <H2 id="others">{story.compare ? "What each one makes of it" : "How others tell it"}</H2>
        <VoiceGroup
          className="space-y-8"
          entries={story.retellings.map((r) => ({
            key: r.voice,
            voice: r.voice,
            node: (
              <article className="grid gap-x-8 gap-y-3 border-t border-[var(--limestone-line)] pt-5 lg:grid-cols-[14rem_minmax(0,1fr)]">
                <div className="space-y-1">
                  <VoiceMark voice={r.voice} from={r.from} />
                  <h3 className="font-display text-xl font-semibold leading-snug">{r.title}</h3>
                </div>
                <div className="max-w-2xl space-y-3">
                  <p className="font-prose text-lg leading-relaxed"><strong className="font-sans text-sm font-semibold">The same: </strong><Words text={r.same} /></p>
                  <p className="font-prose text-lg leading-relaxed"><strong className="font-sans text-sm font-semibold">Different: </strong><Words text={r.different} /></p>
                  <Cites cites={r.cites} sources={sources} />
                </div>
              </article>
            ),
          }))}
        />
      </section>

      {story.debates.length > 0 && <Debates debates={story.debates} sources={sources} />}

      <div className="grid gap-12 lg:grid-cols-2">
        <section aria-labelledby="remember" className="space-y-4">
          <H2 id="remember">Remember</H2>
          <ul className="space-y-3 font-prose text-lg leading-relaxed">
            {story.remember.map((r) => <li key={r} className="border-l-2 border-bronze pl-4">{r}</li>)}
          </ul>
        </section>
        <section aria-labelledby="check" className="space-y-4">
          <H2 id="check">Check yourself</H2>
          <div className="divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
            {story.check.map((c) => (
              <details key={c.q} className="group py-3">
                <summary className="cursor-pointer font-medium">{c.q}</summary>
                <p className="pt-2 pl-4 font-prose text-lg text-foreground/85">{c.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>

      <section aria-labelledby="places" className="max-w-2xl space-y-4">
        <H2 id="places">Places</H2>
        <VoiceGroup entries={places.map((p) => ({ key: p.id, voice: p.voice, node: <PlaceList places={[p]} sources={sources} /> }))} />
      </section>

      <Podcasts episodes={podcasts} />

      {essay && (
        <details className="border-t border-[var(--limestone-line)] pt-4">
          <summary className="cursor-pointer font-medium">Read the longer essay</summary>
          <div className="prose-editorial pt-4">{essay}</div>
        </details>
      )}

      <nav aria-label="Story path" className="space-y-5 border-t border-[var(--limestone-line)] pt-6">
        <p className="max-w-2xl font-prose text-lg text-foreground/85">{story.next}</p>
        <StoryNeighbors before={before} after={after} />
      </nav>
    </main>
  );
}
