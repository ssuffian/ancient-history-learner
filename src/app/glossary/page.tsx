import type { Metadata } from "next";
import Link from "next/link";
import { TorahPage } from "@/components/torah/TorahPage";
import { Hebrew } from "@/components/torah/Words";
import { SaveButton } from "@/components/study/SaveButton";
import { searchLink } from "@/lib/find/build";
import { loadTorah } from "@/lib/torah/load";

export const metadata: Metadata = { title: "Glossary", description: "Names and words used on this site, in plain English." };

const LINK = "text-lapis underline underline-offset-2";

export default async function GlossaryPage() {
  const { glossary, traditions = [] } = await loadTorah();
  const words = [...glossary].sort((a, b) => a.term.localeCompare(b.term));
  return (
    <TorahPage title="Glossary" intro="Names and words in plain English. In a story, tap any word with a dotted line to see it there." tab="/glossary" filter={false}>
      <p><a href="#customs" className={LINK}>Go to customs and smaller days</a></p>
      <dl className="max-w-3xl divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
        {words.map((w) => (
          <div key={w.term} className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
            <dt className="font-display text-lg font-semibold">{w.term}<SaveButton className="ml-1 align-middle" item={{ href: searchLink(w.term), kind: "Word", title: w.term, text: w.text }} />{w.hebrew && <span lang="he" dir="rtl" className="block text-left font-serif text-xl font-normal">{w.hebrew}</span>}</dt>
            <dd className="leading-relaxed text-foreground/85"><Hebrew text={w.text} /></dd>
          </div>
        ))}
      </dl>
      <section aria-labelledby="customs" className="max-w-3xl space-y-4">
        <div className="space-y-1">
          <h2 id="customs" className="scroll-mt-6 font-display text-[1.75rem] leading-tight font-semibold tracking-tight">Customs and smaller days</h2>
          <p className="leading-relaxed text-foreground/80">Things people do because of one of these stories. The bigger holidays are on the <Link href="/calendar#months" className={LINK}>calendar</Link>.</p>
        </div>
        <ul className="divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
          {traditions.filter((t) => !t.holiday).map((t) => (
            <li key={t.id} className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
              <Link href={searchLink(t.name)} className="font-display text-lg font-semibold text-lapis hover:underline">{t.name}</Link>
              <p className="leading-relaxed text-foreground/85">{t.text} <span className="block text-sm text-foreground/70">When: {t.when}</span></p>
            </li>
          ))}
        </ul>
      </section>
    </TorahPage>
  );
}
