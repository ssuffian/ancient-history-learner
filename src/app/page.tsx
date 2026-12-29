import Link from "next/link";
import { SearchBox } from "@/components/find/SearchBox";
import { StoryPath } from "@/components/torah/StoryPath";
import { VoiceMark } from "@/components/torah/VoiceMark";
import { storyLine } from "@/lib/torah/line";
import { torahPageData } from "@/lib/torah/page-data";

const DOORS = [
  { href: "/holidays", label: "Holidays", text: "Passover, Christmas, Ramadan and more: the story, how it changed, and who keeps it how." },
  { href: "/calendar", label: "Calendar", text: "This week’s portion and the next holidays, tied to the stories." },
  { href: "/places", label: "Places", text: "A map you can move through time. Tap a spot to see who was there." },
  { href: "/timeline", label: "Timeline", text: "Adam to today on one chart, with David, Jesus and Muhammad." },
  { href: "/timeline/stories", label: "Story timeline", text: "Every story: when it is set, when it was written, and the holidays that came from it." },
  { href: "/tree", label: "Family tree", text: "Adam to Moses to King David, and how any two are related." },
  { href: "/when-where", label: "When & where", text: "Maps, who was alive, and what else was going on, up to 70 CE." },
  { href: "/names", label: "Names", text: "What they mean, and who gets a new one." },
  { href: "/neighbors", label: "Neighbors", text: "Egypt, Canaan, Moab, Midian and the rest." },
];

export default async function Home() {
  const { torah, kb } = await torahPageData();
  const line = storyLine(torah, kb);
  const later = line.slice(-torah.later.length);
  const flood = torah.stories.find((s) => s.id === "the-flood");
  const question = torah.questions[0];
  return (
    <main className="mx-auto max-w-6xl space-y-20 px-4 py-12 sm:py-20">
      <header className="max-w-3xl space-y-6">
        <h1 className="font-display text-5xl font-semibold leading-[1.02] tracking-tight text-balance sm:text-6xl">Who, what and when in the Torah</h1>
        <p className="font-prose text-xl leading-relaxed text-foreground/85">
          The Torah follows one family from Adam to Moses. Read it here as fourteen stories in order, with the people, the places, and how other traditions tell it. Then keep going, to the kings, the exile and Rome.
        </p>
        <div className="space-y-2">
          <h2 className="font-display text-xl font-semibold">Heard something and not sure what it is?</h2>
          <SearchBox />
        </div>
        <Link href="/stories/the-flood" className="inline-flex min-h-11 items-center rounded-sm bg-foreground px-5 font-medium text-background hover:opacity-90">Start with the Flood</Link>
      </header>

      <section aria-label="The fourteen stories"><StoryPath groups={line.slice(0, -later.length)} /></section>

      <section aria-labelledby="later" className="space-y-5">
        <div className="max-w-2xl space-y-2">
          <h2 id="later" className="font-display text-3xl font-semibold tracking-tight">Then the story goes on</h2>
          <p className="font-prose text-lg leading-relaxed text-foreground/85">Moses dies in sight of the land. What came next, from Joshua to the fall of the Second Temple:</p>
        </div>
        <ol className="grid gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
          {later.map((g) => (
            <li key={g.id} className="border-t border-[var(--limestone-line)] pt-3">
              <Link href={g.stories.length > 0 ? `/stories#${g.id}` : `/when-where/${g.id}`} className="font-display text-lg font-semibold text-lapis hover:underline">{g.label}</Link>
              <span className="block text-sm text-foreground/70">{g.note}</span>
            </li>
          ))}
        </ol>
      </section>

      {flood?.status === "ready" && (
        <section aria-labelledby="tellers" className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <h2 id="tellers" className="font-display text-3xl font-semibold tracking-tight">One story, many tellers</h2>
            <p className="font-prose text-lg leading-relaxed text-foreground/85">
              The Flood, six ways. Read the Torah alone, or set another voice beside it.
            </p>
          </div>
          <ul className="divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
            {[{ voice: "torah" as const, from: undefined, title: flood.line }, ...flood.retellings].map((r) => (
              <li key={r.voice} className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[13rem_minmax(0,1fr)]">
                <VoiceMark voice={r.voice} from={r.from} />
                <span className="font-prose text-lg leading-snug">{r.title}</span>
              </li>
            ))}
          </ul>
          <Link href="/tellers" className="text-lapis underline underline-offset-2">Who these voices are</Link>
        </section>
      )}

      <section aria-label="Other ways in" className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {DOORS.map((d) => (
          <div key={d.href} className="space-y-1 border-t-2 border-foreground/70 pt-3">
            <h2 className="font-display text-xl font-semibold"><Link href={d.href} className="text-lapis hover:underline">{d.label}</Link></h2>
            <p className="leading-relaxed text-foreground/80">{d.text}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="question" className="max-w-2xl space-y-3">
        <p className="eyebrow">An open question</p>
        <h2 id="question" className="font-display text-3xl font-semibold tracking-tight">
          <Link href={`/questions/${question.id}`} className="text-lapis hover:underline">{question.question}</Link>
        </h2>
        <p className="font-prose text-lg leading-relaxed text-foreground/85">{question.short}</p>
        <Link href="/questions" className="text-lapis underline underline-offset-2">All questions</Link>
      </section>
    </main>
  );
}
