import type { Metadata } from "next";
import Link from "next/link";
import { Cites } from "@/components/torah/Cites";
import { TorahPage } from "@/components/torah/TorahPage";
import { Words } from "@/components/torah/Words";
import { torahPageData } from "@/lib/torah/page-data";
import type { Josephus } from "@/lib/torah/schema";

export const metadata: Metadata = { title: "Josephus", description: "The Jewish commander who surrendered to Rome and wrote his people’s history: his life, his books, what he says about Jesus, and how far to trust him." };

const link = "text-lapis underline underline-offset-2";
const h2 = "font-display text-[1.75rem] leading-tight font-semibold tracking-tight";
const h3 = "font-display text-xl font-semibold leading-snug";

export default async function JosephusPage() {
  const { torah, sources } = await torahPageData();
  const { life, books, only, jesus, trust, after } = torah.josephus!;
  // Stories where we give his version, and name him.
  const told = torah.stories.filter((s) => s.status === "ready").flatMap((s) => {
    const his = s.scenes.flatMap((c) => c.accounts).filter((a) => a.text.includes("Josephus") && a.cites.some((c) => c.sourceId.startsWith("josephus-")));
    return his.length ? [{ id: s.id, title: s.title, parts: his.map((a) => a.title) }] : [];
  });
  const list = (items: Josephus["only"]) => (
    <ul className="grid gap-x-10 gap-y-8 md:grid-cols-2">
      {items.map((x) => <li key={x.title} className="space-y-2 leading-relaxed"><h3 className={h3}>{x.title}</h3><p><Words text={x.text} /></p><Cites cites={x.cites} sources={sources} /></li>)}
    </ul>
  );
  return (
    <TorahPage title="Josephus" intro="Josephus was a Jewish priest who fought against Rome, surrendered, and then wrote the history of his people in Rome. He lived from about 37 to 100 CE. Much of what we know about Judea, the land around Jerusalem, in the time of Jesus comes only from him." filter={false} save={{ kind: "Person" }}>
      <section aria-labelledby="life" className="space-y-6">
        <div className="max-w-2xl space-y-2">
          <h2 id="life" className={h2}>His life</h2>
          <p className="leading-relaxed">Almost all of this comes from his own books, so it is the story as he wanted it told.</p>
        </div>
        <ol className="max-w-3xl border-l-2 border-[var(--limestone-line)]">
          {life.map((s) => (
            <li key={s.title} className="relative space-y-1.5 pb-8 pl-6 last:pb-0">
              <span aria-hidden className="absolute -left-[7px] top-1.5 size-3 rounded-full bg-bronze" />
              <p className="text-sm font-semibold text-foreground/75">{s.when}</p>
              <h3 className="font-display text-lg font-semibold leading-snug">{s.title}</h3>
              <p className="font-prose text-lg leading-relaxed"><Words text={s.text} /></p>
              <Cites cites={s.cites} sources={sources} />
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="books" className="space-y-6">
        <h2 id="books" className={h2}>His four books</h2>
        <ul className="grid gap-x-10 gap-y-8 md:grid-cols-2">
          {books.map((b) => <li key={b.title} className="space-y-2 leading-relaxed"><div><h3 className={h3}>{b.title}</h3><p className="text-sm text-foreground/75">{b.when}</p></div><p><Words text={b.text} /></p><Cites cites={b.cites} sources={sources} /></li>)}
        </ul>
      </section>

      <section aria-labelledby="only" className="space-y-6"><h2 id="only" className={h2}>What we would not know without him</h2>{list(only)}</section>
      <section aria-labelledby="jesus" className="space-y-6"><h2 id="jesus" className={h2}>What he says about Jesus</h2>{list(jesus)}</section>
      <section aria-labelledby="trust" className="space-y-6"><h2 id="trust" className={h2}>Can we trust him?</h2>{list(trust)}</section>
      <section aria-labelledby="after" className="space-y-6"><h2 id="after" className={h2}>Who kept his books</h2>{list(after)}</section>

      <section aria-labelledby="here" className="space-y-6">
        <div className="max-w-2xl space-y-2">
          <h2 id="here" className={h2}>Where you can read him on this site</h2>
          <p className="leading-relaxed">In these stories we give his version beside the others. Under each story are the titles of his parts.</p>
        </div>
        <ul className="grid gap-x-10 gap-y-4 md:grid-cols-2">
          {told.map((s) => <li key={s.id} className="leading-relaxed"><Link href={`/stories/${s.id}`} className={link}>{s.title}</Link><span className="block text-sm text-foreground/75">{s.parts.join(" · ")}</span></li>)}
        </ul>
      </section>
      <p className="border-t border-[var(--limestone-line)] pt-6"><Link href="/tellers" className={link}>Everyone else who tells these stories</Link></p>
    </TorahPage>
  );
}
