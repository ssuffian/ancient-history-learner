import type { Metadata } from "next";
import Link from "next/link";
import { RelationFinder, TreeView, type TreeData } from "@/components/torah/FamilyTree";
import { TorahPage } from "@/components/torah/TorahPage";
import { lineTo } from "@/lib/torah/kin";
import { one, torahPageData, type Query } from "@/lib/torah/page-data";

export const metadata: Metadata = { title: "Family tree", description: "Everyone from Adam to Moses, and how they are related." };

/**
 * The server reads the query, which makes this page dynamic, on purpose. As a
 * prerendered page, opening one link with a query made Next.js 16.2 send every
 * later link to this page back to that first query.
 */
export default async function TreePage({ searchParams }: { searchParams: Promise<Query> }) {
  const { torah, kb, sources } = await torahPageData();
  const { people, names } = torah;
  const stories: TreeData["stories"] = {};
  for (const s of torah.stories)
    if (s.status === "ready") for (const w of s.who) if (w.person) (stories[w.person] ??= []).push({ id: s.id, title: s.title });
  const data: TreeData = { people, names, stories, sources, pages: people.filter((p) => kb.entities.get(p.id)?.entity.type === "person").map((p) => p.id) };
  const line = lineTo(people, "moses");
  const tribes = people.filter((p) => p.tribe);
  const mothers = [...new Set(tribes.map((t) => t.mother!))];
  const nameOf = (id: string) => people.find((p) => p.id === id)!.name;

  return (
    <TorahPage title="Family tree" intro="The Torah is one family’s story, from Adam to Moses. Choose a name to move through it.">
      <TreeView data={data} personId={one((await searchParams).person)} />
      <RelationFinder people={people} />
      <section aria-labelledby="line" className="space-y-5 border-t border-[var(--limestone-line)] pt-8">
        <h2 id="line" className="font-display text-2xl font-semibold tracking-tight">Adam to Moses in {line.length} generations</h2>
        <ol className="grid gap-x-10 sm:grid-cols-2 sm:grid-flow-col" style={{ gridTemplateRows: `repeat(${Math.ceil(line.length / 2)}, auto)` }}>
          {line.map((p, i) => (
            <li key={p.id} className="grid grid-cols-[2rem_minmax(0,1fr)] border-b border-[var(--limestone-line)] py-2">
              <span aria-hidden className="tabular-nums text-foreground/65">{i + 1}</span>
              <span>
                <Link href={`/tree?person=${p.id}`} className="font-semibold text-lapis hover:underline">{p.name}</Link>
                {p.note && <span className="block text-sm leading-relaxed text-foreground/75">{p.note}</span>}
              </span>
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="tribes" className="space-y-5 border-t border-[var(--limestone-line)] pt-8">
        <h2 id="tribes" className="font-display text-2xl font-semibold tracking-tight">Jacob’s twelve sons, by mother</h2>
        <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {mothers.map((m) => (
            <div key={m} className="space-y-1.5">
              <dt className="font-display text-lg font-semibold">{nameOf(m)}</dt>
              {tribes.filter((t) => t.mother === m).map((t) => (
                <dd key={t.id}><Link href={`/tree?person=${t.id}`} className="text-lapis hover:underline">{t.name}</Link></dd>
              ))}
            </div>
          ))}
        </dl>
        <p className="max-w-2xl text-sm leading-relaxed text-foreground/75">When the land is divided, Levi gets no territory, and Joseph counts twice through his sons Ephraim and Manasseh. The number stays twelve.</p>
      </section>
    </TorahPage>
  );
}
