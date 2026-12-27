import type { Metadata } from "next";
import Link from "next/link";
import { TorahPage } from "@/components/torah/TorahPage";
import { torahPageData } from "@/lib/torah/page-data";

export const metadata: Metadata = { title: "Questions", description: "The mysteries of the Torah, and how settled each answer is." };

export default async function QuestionsPage() {
  const { torah } = await torahPageData();
  return (
    <TorahPage title="Questions" intro="The things people keep asking. Each has a short answer, how settled it is, and who says what." filter={false}>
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
    </TorahPage>
  );
}
