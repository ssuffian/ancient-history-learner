import Link from "next/link";
import type { ReactNode } from "react";
import { SearchBox } from "@/components/find/SearchBox";
import { HomeNow } from "@/components/torah/HomeNow";
import { addDays, related, today } from "@/lib/torah/calendar";
import { loadTorah } from "@/lib/torah/load";

const To = ({ href, children }: { href: string; children: ReactNode }) => <Link href={href} className="font-medium text-lapis underline underline-offset-2">{children}</Link>;

export default async function Home() {
  const torah = await loadTorah();
  const built = today();
  // Two years are plenty for the front page. The calendar page has them all.
  const soon = <T,>(list: T[], date: (x: T) => string) => list.filter((x) => date(x) >= addDays(built, -7) && date(x) <= addDays(built, 730));
  const { calendar } = torah;
  return (
    <main className="mx-auto max-w-6xl space-y-14 px-4 py-10 sm:py-16">
      <header className="max-w-3xl space-y-7">
        <div className="space-y-3">
          <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight text-balance sm:text-5xl">The stories of the Bible, explained</h1>
          <p className="font-prose text-xl leading-relaxed text-foreground/85">What they say, where they come from, and how Jews, Christians and Muslims have told them. You do not need to know anything first.</p>
        </div>
        <div className="space-y-2">
          <h2 className="font-display text-xl font-semibold">Heard something and not sure what it is?</h2>
          <SearchBox />
        </div>
      </header>

      <HomeNow
        built={built}
        calendar={{ ...calendar, weeks: soon(calendar.weeks, (w) => w.date), holidays: soon(calendar.holidays, (h) => h.end), others: soon(calendar.others, (h) => h.end) }}
        portions={torah.portions.map(({ id, name, hebrew, means, reading, line }) => ({
          id, name, hebrew, means, reading, line,
          stories: related(torah, reading).stories.map((x) => ({ id: x.id, title: x.title, ready: x.status === "ready" })),
        }))}
        holidays={torah.holidays.map(({ id, name, line, faith }) => ({ id, name, line, faith }))}
      />

      <section aria-labelledby="start" className="max-w-3xl space-y-4 border-t border-[var(--limestone-line)] pt-8 font-prose text-lg leading-relaxed text-foreground/90">
        <h2 id="start" className="font-display text-2xl font-semibold tracking-tight text-foreground">Where to start</h2>
        <p>Start with the <To href="/stories">Stories</To>. They follow one family from Adam to Moses, and then go on to the kings, the exile in Babylon and the Romans. Each page tells the story first. Then it shows how different people have told it, and what historians think. <To href="/stories/the-flood">The Flood</To> is a good one to begin with. The <To href="/timeline">Timeline</To> puts the people on one long chart, from Adam to today. It also shows <To href="/timeline/stories">when each story takes place</To> and <To href="/timeline/tellings">who tells it</To>.</p>
        <p>To see where you are, <To href="/places">Places</To> is a map of who lived where, and when. The <To href="/tree">Family tree</To> shows how any two people are related. <To href="/followers">The followers of Jesus</To> shows how his teaching passed from person to person, from Peter and Paul to the popes. <To href="/rabbis">The chain of the rabbis</To> does the same for Jewish teachers, from Moses to the Talmud. <To href="/companions">Muhammad’s companions</To> has the people around the prophet of Islam, and shows why Muslims divided into Sunni and Shia. <To href="/when-where">When & where</To> shows what else was going on in each period. <To href="/neighbors">Neighbors</To> is about the peoples around Israel, such as Egypt and Moab. <To href="/names">Names</To> explains what people’s names mean.</p>
        <p>To dig further, <To href="/holidays">Holidays</To> has the story behind each holiday, how it changed, and who keeps it how. <To href="/questions">Questions</To> takes up things that people still argue about, and gives each side. <To href="/tellers">The tellers</To> explains whose voices you are hearing, and the <To href="/glossary">Glossary</To> explains the words.</p>
      </section>
    </main>
  );
}
