import type { Metadata } from "next";
import Link from "next/link";
import { CalendarNow, WeeksAhead } from "@/components/torah/CalendarNow";
import { HolidayCalendar } from "@/components/torah/HolidayCalendar";
import { Cites } from "@/components/torah/Cites";
import { Words } from "@/components/torah/Words";
import { TorahPage } from "@/components/torah/TorahPage";
import { related, today } from "@/lib/torah/calendar";
import { torahPageData } from "@/lib/torah/page-data";

export const metadata: Metadata = { title: "Calendar", description: "When each Jewish, Christian and Muslim holiday comes, and what Jews and Christians read aloud each week." };

const LINK = "text-lapis underline underline-offset-2";
const H2 = "font-display text-[1.75rem] leading-tight font-semibold tracking-tight";
const BOOKS = ["Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy"];

export default async function CalendarPage() {
  const { torah, sources } = await torahPageData();
  const { calendar } = torah;
  const built = today();
  const portions = torah.portions.map(({ id, name, hebrew, means, reading, line }) => ({
      id, name, hebrew, means, reading, line,
      stories: related(torah, reading).stories.map((x) => ({ id: x.id, title: x.title, ready: x.status === "ready" })),
    }));
  const holidays = torah.holidays.map(({ id, name, line, faith }) => ({ id, name, line, faith }));
  return (
    <TorahPage title="Calendar" intro="When the holidays of Jews, Christians and Muslims come, and what is read aloud each week. Open a holiday or a Torah reading for the story behind it." filter={false}>
      <CalendarNow
        built={built}
        calendar={calendar}
        portions={portions}
        holidays={holidays}
        podcasts={torah.podcasts}
        sundays={torah.sundays?.list ?? []}
      />
      <HolidayCalendar built={built} calendar={{ holidays: calendar.holidays, others: calendar.others }} holidays={holidays} />
      <WeeksAhead built={built} calendar={calendar} portions={portions} />

      <section aria-labelledby="cycles" className="space-y-4">
        <h2 id="cycles" className={`scroll-mt-6 ${H2}`}>How each religion reads through the year</h2>
        <div className="grid gap-8 lg:grid-cols-3">
          {(torah.cycles ?? []).map((c) => (
            <div key={c.faith} className="space-y-2 border-t-4 pt-3" style={{ borderColor: `var(--voice-${c.faith})` }}>
              <h3 className="font-display text-xl font-semibold">{c.title}</h3>
              <p className="font-medium">{c.line}</p>
              <p className="leading-relaxed"><Words text={c.text} /></p>
              <Cites cites={c.cites} sources={sources} />
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="all" className="space-y-4">
        <h2 id="all" className={`scroll-mt-6 ${H2}`}>All the Torah readings</h2>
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
        <p className="max-w-2xl text-sm text-foreground/70">Dates are for communities outside Israel, where some holidays last a day longer and the weekly readings can run a week behind. The Jewish dates come from {calendar.source}. The Sunday readings follow the Revised Common Lectionary, as listed by <a href={torah.sundays?.link} target="_blank" rel="noreferrer" className={LINK}>{torah.sundays?.source}</a>, which has the full list for each Sunday. The lines about them are ours. We worked out the Christian and Muslim dates, and Lag BaOmer, by the usual rules.</p>
      </section>
    </TorahPage>
  );
}
