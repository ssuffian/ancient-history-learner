import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Positions } from "@/components/torah/Positions";
import { TorahPage } from "@/components/torah/TorahPage";
import { loadTorah } from "@/lib/torah/load";
import { torahPageData } from "@/lib/torah/page-data";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await loadTorah()).questions.map((q) => ({ slug: q.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const q = (await loadTorah()).questions.find((x) => x.id === slug);
  return q ? { title: q.question, description: q.short } : {};
}

export default async function QuestionPage({ params }: Props) {
  const { slug } = await params;
  const { torah, sources } = await torahPageData();
  const q = torah.questions.find((x) => x.id === slug);
  if (!q) notFound();
  return (
    <TorahPage title={q.question} intro={q.short}>
      <p><span className="eyebrow block">How settled</span><span className="inline-block text-lg font-semibold first-letter:uppercase">{q.settled}</span></p>
      <Positions items={q.positions} sources={sources} />
      <p className="flex flex-wrap gap-x-6 gap-y-2 border-t border-[var(--limestone-line)] pt-6 text-sm">
        {torah.stories.filter((s) => s.status === "ready" && q.stories.includes(s.id)).map((s) => (
          <Link key={s.id} href={`/stories/${s.id}`} className="text-lapis underline underline-offset-2">Read {s.title}</Link>
        ))}
        {q.essay && <Link href={`/stories/${q.essay}`} className="text-lapis underline underline-offset-2">Read the longer essay</Link>}
        <Link href="/questions" className="text-lapis underline underline-offset-2">All questions</Link>
      </p>
    </TorahPage>
  );
}
