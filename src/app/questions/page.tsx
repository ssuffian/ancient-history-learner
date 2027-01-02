import type { Metadata } from "next";
import Link from "next/link";
import { questionList } from "@/lib/find/build";
import { TorahPage } from "@/components/torah/TorahPage";
import { torahPageData } from "@/lib/torah/page-data";

export const metadata: Metadata = { title: "Questions", description: "The mysteries of the Torah, and how settled each answer is." };

/** Questions answered on other pages. The short answer opens here. */
function More({ id, title, note, items }: { id: string; title: string; note: string; items: { q: string; text: string; href: string; about: string }[] }) {
  return (
    <section aria-labelledby={id} className="max-w-3xl space-y-4">
      <div>
        <h2 id={id} className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight">{title}</h2>
        <p className="text-foreground/75">{note}</p>
      </div>
      <ul className="divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
        {items.map((x) => (
          <li key={x.href + x.q}>
            <details className="py-3">
              <summary className="cursor-pointer"><span className="font-medium">{x.q}</span> <span className="text-sm text-foreground/70">{x.about}</span></summary>
              <div className="space-y-2 pt-2 pl-4">
                <p className="leading-relaxed text-foreground/85">{x.text}</p>
                <Link href={x.href} className="text-lapis underline underline-offset-2">Read more at {x.about}</Link>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function QuestionsPage() {
  const { torah } = await torahPageData();
  const list = questionList(torah);
  return (
    <TorahPage title="Questions" intro="Each has a short answer, how settled it is, and who says what." filter={false}>
      <ul className="divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
        {torah.questions.map((q) => (
          <li key={q.id}>
            <Link href={`/questions/${q.id}`} className="group grid gap-x-10 gap-y-2 py-6 lg:grid-cols-[minmax(0,1fr)_11rem]">
              <span className="space-y-2">
                <span className="block font-display text-2xl font-semibold leading-tight text-lapis group-hover:underline">{q.question}</span>
                <span className="block max-w-2xl font-prose text-lg leading-relaxed text-foreground/85">{q.short}</span>
              </span>
              <span className="text-sm text-foreground/75 lg:pt-2"><span className="eyebrow block">How settled</span><span className="inline-block first-letter:uppercase">{q.settled}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      <More id="stories" title="Argued about in the stories" note="Each opens at the end of its story, with the sides explained." items={list.stories} />
      <More id="table" title="About the holidays and the weekly readings" note="Jews read the whole Torah aloud each year, one part each week. Here is a question about each part, and about each holiday." items={list.table} />
    </TorahPage>
  );
}
