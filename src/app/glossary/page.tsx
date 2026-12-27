import type { Metadata } from "next";
import { TorahPage } from "@/components/torah/TorahPage";
import { Hebrew } from "@/components/torah/Words";
import { loadTorah } from "@/lib/torah/load";

export const metadata: Metadata = { title: "Glossary", description: "Names and words used on this site, in plain English." };

export default async function GlossaryPage() {
  const { glossary } = await loadTorah();
  const words = [...glossary].sort((a, b) => a.term.localeCompare(b.term));
  return (
    <TorahPage title="Glossary" intro="Names and words in plain English. In a story, tap any word with a dotted line to see it there." filter={false}>
      <dl className="max-w-3xl divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
        {words.map((w) => (
          <div key={w.term} className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
            <dt className="font-display text-lg font-semibold">{w.term}{w.hebrew && <span lang="he" dir="rtl" className="block text-left font-serif text-xl font-normal">{w.hebrew}</span>}</dt>
            <dd className="leading-relaxed text-foreground/85"><Hebrew text={w.text} /></dd>
          </div>
        ))}
      </dl>
    </TorahPage>
  );
}
