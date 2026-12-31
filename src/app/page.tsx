import Link from "next/link";
import type { ReactNode } from "react";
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
      <h1 className="sr-only">Canaan Academy</h1>
      <HomeNow
        built={built}
        calendar={{ ...calendar, weeks: soon(calendar.weeks, (w) => w.date), holidays: soon(calendar.holidays, (h) => h.end), others: soon(calendar.others, (h) => h.end) }}
        sundays={soon(torah.sundays?.list ?? [], (s) => s.date)}
        portions={torah.portions.map(({ id, name, hebrew, means, reading, line }) => ({
          id, name, hebrew, means, reading, line,
          stories: related(torah, reading).stories.map((x) => ({ id: x.id, title: x.title, ready: x.status === "ready" })),
        }))}
        holidays={torah.holidays.map(({ id, name, line, faith }) => ({ id, name, line, faith }))}
      />

      <section aria-labelledby="start" className="max-w-3xl border-y border-[var(--limestone-line)] py-5">
        <details>
          <summary className="cursor-pointer"><h2 id="start" className="inline font-display text-2xl font-semibold tracking-tight">Where to start?</h2></summary>
          <div className="space-y-4 pt-4 font-prose text-lg leading-relaxed text-foreground/90">
            <p>This site explains the old stories that Jews, Christians and Muslims tell, such as those of Adam, Noah, Abraham and Moses: what they say, where they come from, and how each religion tells them. You do not need to know anything first.</p>
            <p>Start with the <To href="/stories">Stories</To>. They follow one family from Adam to Moses, and then go on to the kings, the exile in Babylon and the Romans. Each page tells the story first. Then it shows how different people have told it, and what historians think. <To href="/stories/the-flood">The Flood</To> is a good one to begin with. The <To href="/timeline">Timeline</To> puts the people on one long chart, from Adam to today. It also shows <To href="/timeline/stories">when each story takes place</To>, <To href="/when-where">what was going on in each period</To>, and <To href="/timeline/tellings">who tells each story</To>. For one person at a time, open the <To href="/tree">family tree</To>.</p>
            <p><To href="/places">Places</To> is a map of who lived where, and when. It also has Israel’s <To href="/neighbors">neighbors</To>, such as Egypt and Moab. The <To href="/calendar">Calendar</To> shows when each holiday comes, and what Jews read from the Torah each week. Open a holiday to learn the story behind it and how people keep it. <To href="/rabbis">Teachers and followers</To> shows how three religions passed on what they teach, from person to person. It has the Jewish <To href="/rabbis">rabbis</To>, the <To href="/followers">followers of Jesus</To>, and the <To href="/companions">companions of Muhammad</To>, the prophet of Islam. The <To href="/branches">chart of branches</To> shows how each religion divided into the groups of today, such as Sunni and Shia Muslims.</p>
            <p><To href="/customs">Rules and customs</To> compares what Jews, Christians and Muslims do. So far it covers <To href="/customs/food">food and drink</To>, <To href="/customs/holy-day">the weekly holy day</To>, <To href="/customs/daily-prayer">daily prayer</To>, and <To href="/customs/life-events">birth, marriage and death</To>.</p>
            <p><To href="/questions">Questions</To> takes up things that people still argue about, and gives each side. The <To href="/glossary">Glossary</To> explains words, <To href="/names">what people’s names mean</To>, <To href="/tellers">who tells these stories</To>, and <To href="/authors">who wrote the Torah</To>.</p>
            <p>To keep something, tap the bookmark beside it. <To href="/study">Study</To> lists what you saved. There you can sort it into groups, add notes, and save it all as a PDF.</p>
          </div>
        </details>
      </section>
    </main>
  );
}
