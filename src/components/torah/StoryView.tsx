import Link from "next/link";
import type { ReactNode } from "react";
import type { Podcast, Question, ReadyStory, TorahPlace, Work } from "@/lib/torah/schema";
import type { YearItem } from "@/lib/torah/calendar";
import type { LineStop } from "@/lib/torah/line";
import type { StrandRun } from "@/lib/torah/strands";
import { SaveButton } from "@/components/study/SaveButton";
import { Cites, type SourceNames } from "./Cites";
import { bookOf, textOf } from "@/lib/torah/book";
import { Compare, Debates, TwoAccounts, Written } from "./Deeper";
import { GodsFamily } from "./GodsFamily";
import { PlaceList } from "./PlaceList";
import { Scenes } from "./Scenes";
import { Podcasts } from "./Podcasts";
import { StoryNeighbors } from "./StoryNeighbors";
import { StoryTimeline } from "./StoryTimeline";
import { VoiceGroup } from "./VoiceGroup";
import { VoiceMark } from "./VoiceMark";
import { YearDates } from "./YearDates";
import { VoiceSwitch } from "./VoiceSwitch";
import { Words } from "./Words";

const H2 = ({ id, children }: { id: string; children: ReactNode }) => (
  <h2 id={id} className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight">{children}</h2>
);

export function StoryView({ story, places, sources, works = [], before, after, essay, runs, year, podcasts = [], questions = [] }: {
  story: ReadyStory;
  places: TorahPlace[];
  sources: SourceNames;
  works?: Work[];
  before?: LineStop;
  after?: LineStop;
  essay?: ReactNode;
  /** Questions with a page of their own that this story is part of. */
  questions?: Pick<Question, "id" | "question" | "short" | "longer">[];
  podcasts?: Podcast[];
  /** The weekly readings and holidays that take up this story, with their dates. */
  year?: { built: string; items: YearItem[] };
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
          {story.partOf && (
            <p className="max-w-2xl leading-relaxed">
              {story.partOf.text}{" "}
              {questions.filter((q) => q.id === story.partOf!.question).map((q) => <Link key={q.id} href={`/questions/${q.id}`} className="font-semibold text-lapis underline underline-offset-2">{q.question}</Link>)}
            </p>
          )}
          <SaveButton wide item={{ href: `/stories/${story.id}`, kind: "Story", title: story.title, text: [story.line, ...story.remember].join("\n\n"), sources: [story.reference] }} />
        </div>
        <VoiceSwitch text={textOf(story)} />
      </header>

      <section aria-label="Who" className="grid gap-10 border-y border-[var(--limestone-line)] py-8 lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="font-display text-xl font-semibold">Who</h2>
          <dl className="space-y-2 text-[0.95rem] leading-relaxed">
            {story.who.map((w) => (
              <div key={w.name}>
                <dt className="inline font-semibold">
                  {w.person ? <Link href={`/tree/${w.person}`} className="text-lapis underline underline-offset-2">{w.name}</Link> : w.name}
                </dt>{" "}
                <dd className="inline text-foreground/80">{w.role}</dd>
              </div>
            ))}
          </dl>
        </div>
        {year && year.items.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-display text-xl font-semibold">When it comes up each year</h2>
            <YearDates {...year} />
          </div>
        )}
      </section>

      {story.family && <GodsFamily family={story.family} sources={sources} />}

      <section aria-labelledby="what" className="space-y-8">
        <H2 id="what">What happens</H2>
        <StoryTimeline story={story} works={works} sources={sources} />
        <Scenes story={story} places={places} sources={sources} works={works} />
        <p><Link href={`/when-where/${story.id}`} className="text-lapis underline underline-offset-2">Where and when it happened</Link>: a map, who was alive, and what else was going on nearby.</p>
      </section>

      {/* Below the story: why it was written, then how the tellings compare, then what is still argued. */}
      {story.written && <Written written={story.written} sources={sources} />}

      {story.compare && <Compare compare={story.compare} sources={sources} />}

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

      {story.strands && runs && <TwoAccounts book={bookOf(story)} strands={story.strands} runs={runs} sources={sources} />}

      {story.debates.length > 0 && <Debates story={story.title} debates={story.debates} sources={sources} short={Object.fromEntries(questions.filter((q) => q.longer?.debate && q.longer.story === story.id).map((q) => [q.question, `/questions/${q.id}`]))} />}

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

      {questions.length > 0 && (
        <section aria-labelledby="bigger" className="space-y-3">
          <h2 id="bigger" className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight">Bigger questions</h2>
          <ul className="max-w-2xl space-y-3">{questions.map((q) => <li key={q.id}><Link href={`/questions/${q.id}`} className="font-semibold text-lapis underline underline-offset-2">{q.question}</Link><span className="block leading-relaxed text-foreground/85">{q.short}</span></li>)}</ul>
        </section>
      )}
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
