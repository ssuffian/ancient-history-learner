import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cites } from "@/components/torah/Cites";
import { Positions } from "@/components/torah/Positions";
import { TorahPage } from "@/components/torah/TorahPage";
import { Words } from "@/components/torah/Words";
import { getEntries } from "@/lib/find/build";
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
  const longer = torah.stories.find((s) => s.id === q.longer);
  /** The part of a story that tells a step in full: its address and its name. */
  const partOf = ({ story, scene }: { story: string; scene?: string }) => {
    const s = torah.stories.find((x) => x.id === story);
    if (s?.status !== "ready") return undefined;
    return scene ? { href: `/stories/${story}#step-${s.scenes.findIndex((x) => x.title === scene) + 1}`, name: scene } : { href: `/stories/${story}#gods`, name: "a picture of the gods" };
  };
  // Cards and glossary words that lead here from the search page.
  const background = (await getEntries()).filter((e) => e.text && !e.kind.startsWith("Question") && e.more?.some((m) => m.href === `/questions/${q.id}`)).slice(0, 5);
  return (
    <TorahPage title={q.question} intro={q.short} more={longer && <p><Link href={`/stories/${longer.id}`} className="text-lg font-semibold text-lapis underline underline-offset-2">Read more: the longer story →</Link></p>}>
      <p><span className="eyebrow block">How settled</span><span className="inline-block text-lg font-semibold first-letter:uppercase">{q.settled}</span></p>
      {q.steps.length > 0 && (
        <section aria-labelledby="steps" className="space-y-6">
          <h2 id="steps" className="font-display text-2xl font-semibold tracking-tight">How it happened, step by step</h2>
          <ol className="max-w-3xl border-l-2 border-[var(--limestone-line)]">
            {q.steps.map((s) => (
              <li key={s.title} className="relative space-y-1.5 pb-8 pl-6 last:pb-0">
                <span aria-hidden className="absolute -left-[7px] top-1.5 size-3 rounded-full bg-bronze" />
                <p className="text-sm font-semibold text-foreground/75">{s.when}</p>
                <h3 className="font-display text-lg font-semibold leading-snug">{s.title}</h3>
                <p className="font-prose text-lg leading-relaxed"><Words text={s.text} /></p>
                {[s.more && partOf(s.more)].map((m) => m && <p key={m.href}><Link href={m.href} className="font-semibold text-lapis underline underline-offset-2">Read more: {m.name}</Link></p>)}
                <Cites cites={s.cites} sources={sources} />
              </li>
            ))}
          </ol>
        </section>
      )}
      <section aria-labelledby="answers" className="space-y-6">
        <h2 id="answers" className="font-display text-2xl font-semibold tracking-tight">What different people say</h2>
        <Positions items={q.positions} sources={sources} />
      </section>
      {background.length > 0 && (
        <section aria-labelledby="background" className="max-w-3xl space-y-3">
          <h2 id="background" className="font-display text-xl font-semibold">Good to know first</h2>
          <dl className="space-y-3">{background.map((e) => <div key={e.id}><dt className="font-semibold">{e.name}</dt><dd className="leading-relaxed text-foreground/85">{e.text}</dd></div>)}</dl>
        </section>
      )}
      {q.related.length > 0 && (
        <section aria-labelledby="related" className="max-w-3xl space-y-3">
          <h2 id="related" className="font-display text-xl font-semibold">Questions that go with this one</h2>
          <ul className="space-y-3">{torah.questions.filter((x) => q.related.includes(x.id)).map((x) => <li key={x.id}><Link href={`/questions/${x.id}`} className="font-semibold text-lapis underline underline-offset-2">{x.question}</Link><span className="block leading-relaxed text-foreground/85">{x.short}</span></li>)}</ul>
        </section>
      )}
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
