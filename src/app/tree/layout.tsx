import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { RelationFinder } from "@/components/torah/FamilyTree";
import { TorahPage } from "@/components/torah/TorahPage";
import { lineTo } from "@/lib/torah/kin";
import type { TorahPerson } from "@/lib/torah/schema";
import { loadTorah } from "@/lib/torah/load";
import { Words } from "@/components/torah/Words";

function Line({ id, title, line, children }: { id: string; title: string; line: TorahPerson[]; children?: ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-5 border-t border-[var(--limestone-line)] pt-8">
      <h2 id={id} className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight">{title}</h2>
      {children && <p className="max-w-2xl leading-relaxed text-foreground/80">{children}</p>}
      <ol className="grid gap-x-10 sm:grid-flow-col sm:grid-cols-2 sm:[grid-template-rows:repeat(var(--rows),auto)]" style={{ "--rows": Math.ceil(line.length / 2) } as CSSProperties}>
        {line.map((p, i) => (
          <li key={p.id} className="grid grid-cols-[2rem_minmax(0,1fr)] border-b border-[var(--limestone-line)] py-2">
            <span aria-hidden className="tabular-nums text-foreground/65">{i + 1}</span>
            <span>
              <Link href={`/tree/${p.id}`} className="font-semibold text-lapis hover:underline">{p.name}</Link>
              {p.note && <span className="block text-sm leading-relaxed text-foreground/75"><Words text={p.note} /></span>}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Around the tree: everything that stays the same whoever is chosen. */
export default async function TreeLayout({ children }: { children: ReactNode }) {
  const { people } = await loadTorah();
  const adam = lineTo(people, "moses");
  const david = lineTo(people, "david");
  const kings = david.slice(david.findIndex((p) => p.id === "judah"));
  const tribes = people.filter((p) => p.tribe);
  const mothers = [...new Set(tribes.map((t) => t.mother!))];
  const nameOf = (id: string) => people.find((p) => p.id === id)!.name;

  return (
    <TorahPage title="Family tree" intro="The Torah is one family’s story, from Adam to Moses. The tree here goes on to King David and his sons. Choose a name to move through it.">
      {children}
      <p><Link href="/timeline" className="text-lapis underline underline-offset-2">See everyone together on the timeline</Link></p>
      <RelationFinder people={people} />
      <Line id="moses-line" title={`Adam to Moses in ${adam.length} generations`} line={adam} />
      <Line id="david-line" title={`Judah to King David in ${kings.length} generations`} line={kings}>
        Moses comes from Jacob’s son Levi. The kings come from another son, Judah. The book of Ruth ends with this list.
      </Line>
      <section aria-labelledby="tribes" className="space-y-5 border-t border-[var(--limestone-line)] pt-8">
        <h2 id="tribes" className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight">Jacob’s twelve sons, by mother</h2>
        <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {mothers.map((m) => (
            <div key={m} className="space-y-1.5">
              <dt className="font-display text-lg font-semibold">{nameOf(m)}</dt>
              {tribes.filter((t) => t.mother === m).map((t) => (
                <dd key={t.id}><Link href={`/tree/${t.id}`} className="text-lapis hover:underline">{t.name}</Link></dd>
              ))}
            </div>
          ))}
        </dl>
        <p className="max-w-2xl text-sm leading-relaxed text-foreground/75">When the land is divided, Levi gets no territory, and Joseph counts twice through his sons Ephraim and Manasseh. The number stays twelve.</p>
      </section>
    </TorahPage>
  );
}
