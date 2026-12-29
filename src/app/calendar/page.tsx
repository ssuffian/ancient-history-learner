import type { Metadata } from "next";
import Link from "next/link";
import { CalendarNow } from "@/components/torah/CalendarNow";
import { TorahPage } from "@/components/torah/TorahPage";
import { related, today } from "@/lib/torah/calendar";
import { loadTorah } from "@/lib/torah/load";

export const metadata: Metadata = { title: "Calendar", description: "This week’s Torah portion and the next holidays, tied to the stories." };

const LINK = "text-lapis underline underline-offset-2";
const H2 = "font-display text-2xl font-semibold tracking-tight";
const BOOKS = ["Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy"];

export default async function CalendarPage() {
  const torah = await loadTorah();
  const { calendar } = torah;
  return (
    <TorahPage title="Calendar" intro="What is being read this week, which holidays are coming, and the stories behind them." filter={false}>
      <CalendarNow
        built={today()}
        calendar={calendar}
        portions={torah.portions.map(({ id, name, hebrew, means, reading, line }) => ({
          id, name, hebrew, means, reading, line,
          stories: related(torah, reading).stories.map((x) => ({ id: x.id, title: x.title, ready: x.status === "ready" })),
        }))}
        holidays={torah.holidays.map(({ id, name, line, faith }) => ({ id, name, line, faith }))}
        podcasts={torah.podcasts}
      />

      <section aria-labelledby="all" className="space-y-4">
        <h2 id="all" className={H2}>All the portions</h2>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          {BOOKS.map((b) => (
            <div key={b} className="space-y-2 border-t border-[var(--limestone-line)] pt-3">
              <h3 className="font-semibold">{b}</h3>
              <ul className="space-y-1">
                {torah.portions.filter((p) => p.reading.startsWith(b)).map((p) => <li key={p.id}><Link href={`/calendar/${p.id}`} className={LINK}>{p.name}</Link></li>)}
              </ul>
            </div>
          ))}
        </div>
        <p><Link href="/holidays" className={LINK}>All the holidays</Link></p>
        <p className="max-w-2xl text-sm text-foreground/70">Dates are for communities outside Israel, where some holidays last a day longer and the portions can run a week behind. The Jewish dates come from {calendar.source}. We worked out the Christian and Muslim dates by the usual rules.</p>
      </section>
    </TorahPage>
  );
}
