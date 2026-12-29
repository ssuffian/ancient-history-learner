import type { Metadata } from "next";
import Link from "next/link";
import { TorahPage } from "@/components/torah/TorahPage";
import { loadTorah } from "@/lib/torah/load";
import { searchLink } from "@/lib/find/build";

export const metadata: Metadata = { title: "Holidays", description: "The story behind each holiday, how it changed over time, and how different communities keep it." };

const FAITHS = [["jewish", "Jewish"], ["christian", "Christian"], ["islamic", "Muslim"]] as const;
const LINK = "text-lapis underline underline-offset-2";
const H2 = "font-display text-2xl font-semibold tracking-tight";

export default async function HolidaysPage() {
  const { holidays, traditions = [] } = await loadTorah();
  const smaller = traditions.filter((t) => !t.holiday);
  return (
    <TorahPage title="Holidays" intro="The story behind each one, how it changed over time, and how different communities keep it." filter={false}>
      {FAITHS.map(([faith, label]) => (
        <section key={faith} aria-labelledby={faith} className="space-y-5">
          <h2 id={faith} className={H2}>{label}</h2>
          <ul className="grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
            {holidays.filter((h) => h.faith === faith).map((h) => (
              <li key={h.id} className="space-y-1.5 border-t-2 border-bronze pt-3">
                <h3 className="font-display text-xl font-semibold leading-tight"><Link href={`/holidays/${h.id}`} className="text-lapis hover:underline">{h.name}</Link></h3>
                <p className="leading-relaxed">{h.line}</p>
                <p className="text-sm text-foreground/70">{h.when}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section aria-labelledby="smaller" className="space-y-4">
        <h2 id="smaller" className={H2}>Smaller days and customs</h2>
        <ul className="divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
          {smaller.map((t) => (
            <li key={t.id} className="grid gap-x-8 gap-y-1 py-3 sm:grid-cols-[14rem_minmax(0,1fr)]">
              <Link href={searchLink(t.name)} className={`${LINK} font-medium`}>{t.name}</Link>
              <p className="max-w-2xl leading-relaxed text-foreground/85">{t.text}</p>
            </li>
          ))}
        </ul>
      </section>
      <p><Link href="/timeline/stories" className={LINK}>See the stories behind them on the story timeline</Link></p>
    </TorahPage>
  );
}
