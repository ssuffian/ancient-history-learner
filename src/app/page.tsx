import Link from "next/link";
import type { ReactNode } from "react";
import { HomeNow } from "@/components/torah/HomeNow";
import { addDays, today } from "@/lib/torah/calendar";
import { storyLine } from "@/lib/torah/line";
import { torahPageData } from "@/lib/torah/page-data";

const LINK = "text-lapis underline underline-offset-2";

/** One item of the menu: the page, what is on it, and links straight to its parts. */
function Item({ title, href, text, links = [], big, children }: { title: string; href: string; text: string; links?: [string, string][]; big?: boolean; children?: ReactNode }) {
  return (
    <li className={`space-y-2.5 border-t pt-4 ${big ? "border-t-4 border-bronze" : "border-[var(--limestone-line)]"}`}>
      <h2 className={`font-display font-semibold leading-tight tracking-tight ${big ? "text-3xl" : "text-xl"}`}><Link href={href} className="text-lapis hover:underline">{title}</Link></h2>
      <p className="leading-relaxed text-foreground/85">{text}</p>
      {children}
      {links.length > 0 && <ul className={big ? "space-y-1.5" : "flex flex-wrap gap-x-4 gap-y-1.5 max-sm:hidden"}>{links.map(([label, to]) => <li key={to}><Link href={to} className={LINK}>{label}</Link></li>)}</ul>}
    </li>
  );
}

export default async function Home() {
  const { torah, kb } = await torahPageData();
  const built = today();
  // Two years are plenty for the front page. The calendar page has them all.
  const soon = <T,>(list: T[], date: (x: T) => string) => list.filter((x) => date(x) >= addDays(built, -7) && date(x) <= addDays(built, 730));
  const { calendar } = torah;
  const count = storyLine(torah, kb).flatMap((g) => g.stories).filter((s) => s.ready).length;
  return (
    <main className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:py-14">
      <header className="grid gap-x-10 gap-y-4 lg:grid-cols-2">
        <h1 className="font-display text-4xl font-semibold leading-[1.1] tracking-tight text-balance sm:text-5xl lg:row-span-2">The old stories that Jews, Christians and Muslims tell</h1>
        <p className="font-prose text-xl leading-relaxed">Adam and Eve, Noah, Abraham, Moses, Jesus, Muhammad. This site tells you what happens in the stories, where the three religions tell them differently, and what historians think.</p>
        <p className="leading-relaxed text-foreground/85">You do not need to know anything about religion to use it. If you heard a name somewhere and want to know who it was, type it in the search box.</p>
      </header>
      <nav aria-label="What is on this site" className="space-y-12">
        <ul className="grid gap-x-10 gap-y-9 md:grid-cols-3">
          <Item big title="Stories" href="/stories" text={`${count} stories in order, from the creation of the world to Muhammad.`} links={[
            ["Adam, Eve and Noah", "/stories#beginnings"], ["Abraham and his family", "/stories#family"], ["Moses and the Exodus", "/stories#egypt"], ["The kings of Israel", "/stories#united-monarchy"], ["Jesus and the Romans", "/stories#roman"], ["Muhammad", "/stories#after"],
          ]} />
          <Item big title="Timeline" href="/timeline" text="Who lived when, from Adam to today, and how they are related." links={[
            ["The people", "/timeline"], ["The family tree", "/tree"], ["When each story takes place", "/timeline/stories"], ["What was going on in each period", "/when-where"], ["Who tells each story", "/timeline/tellings"],
          ]} />
          <Item big title="Calendar" href="/calendar" text="When the holidays of all three religions come, and what they are about. Coming up:">
            <HomeNow
              built={built}
              calendar={{ ...calendar, weeks: soon(calendar.weeks, (w) => w.date), holidays: soon(calendar.holidays, (h) => h.end), others: soon(calendar.others, (h) => h.end) }}
              portions={torah.portions.map(({ id, name, line }) => ({ id, name, line }))}
              holidays={torah.holidays.map(({ id, name, line, faith }) => ({ id, name, line, faith }))}
            />
          </Item>
        </ul>
        <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          <Item title="Places" href="/places" text="A map of who lived where, and when." links={[["Israel’s neighbors", "/neighbors"]]} />
          <Item title="Teachers and followers" href="/rabbis" text="The people who passed each religion on, and the branches it has now." links={[["Rabbis", "/rabbis"], ["Followers of Jesus", "/followers"], ["Muhammad’s companions", "/companions"], ["Branches", "/branches"]]} />
          <Item title="Rules and customs" href="/customs" text="What each religion asks people to do, side by side." links={[["Food", "/customs/food"], ["Weekly holy day", "/customs/holy-day"], ["Prayer", "/customs/daily-prayer"], ["Birth, marriage and death", "/customs/life-events"]]} />
          <Item title="Questions" href="/questions" text="Things people still argue about, such as whether the Exodus happened, with each side’s answer." />
          <Item title="Glossary" href="/glossary" text="Words and names, explained." links={[["Names", "/names"], ["Who tells the stories", "/tellers"], ["Who wrote the Torah", "/authors"]]} />
          <Item title="Study" href="/study" text="Whatever you bookmark is saved here. You can add notes, sort it into groups and print it." />
        </ul>
      </nav>
    </main>
  );
}
