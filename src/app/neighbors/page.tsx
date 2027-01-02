import type { Metadata } from "next";
import Link from "next/link";
import { Positions } from "@/components/torah/Positions";
import { TorahPage } from "@/components/torah/TorahPage";
import { Words } from "@/components/torah/Words";
import { SaveButton } from "@/components/study/SaveButton";
import { viewText } from "@/lib/torah/voices";
import { torahPageData } from "@/lib/torah/page-data";

export const metadata: Metadata = { title: "Neighbors", description: "Who else was around, and how the Torah says they are related." };

export default async function NeighborsPage() {
  const { torah, kb, sources } = await torahPageData();
  const person = (id: string) => torah.people.find((p) => p.id === id)!;
  const told = new Set([...torah.neighbors.map((n) => n.entity), "israelites"]);
  const later = [...kb.entities.values()].map((e) => e.entity).filter((e) => e.type === "people" && !told.has(e.id));
  return (
    <TorahPage title="Neighbors" intro="Who else was around. In the Torah, most of Israel’s neighbors are relatives." tab="/neighbors">
      <ul className="space-y-14">
        {torah.neighbors.map((n) => (
          <li key={n.id} id={n.id} className="space-y-6 border-t border-[var(--limestone-line)] pt-6">
            <div className="space-y-1">
              <h2 className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight">{n.name}</h2>
              <p className="text-sm text-foreground/70">{n.where}</p>
              <p className="max-w-2xl font-prose text-lg leading-relaxed"><Words text={n.line} /></p>
              <SaveButton wide className="pt-1" item={{ href: `#${n.id}`, kind: "People", title: n.name, text: [n.line, ...n.says.map(viewText)].join("\n\n") }} />
            </div>
            <Positions items={n.says.map((x) => (x.voice === "neighbors" ? { ...x, from: n.name } : x))} sources={sources} />
            <p className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
              {n.ancestor && <span>Ancestor: <Link href={`/tree/${n.ancestor}`} className="text-lapis underline underline-offset-2">{person(n.ancestor).name}</Link></span>}
              {torah.stories.filter((s) => n.stories.includes(s.id)).map((s) =>
                s.status === "ready"
                  ? <Link key={s.id} href={`/stories/${s.id}`} className="text-lapis underline underline-offset-2">{s.title}</Link>
                  : <span key={s.id} className="text-foreground/65">{s.title} (not written yet)</span>,
              )}
              {n.entity && <Link href={`/peoples/${n.entity}`} className="text-lapis underline underline-offset-2">More, including later history</Link>}
            </p>
          </li>
        ))}
      </ul>
      <section aria-labelledby="later" className="space-y-5 border-t border-[var(--limestone-line)] pt-6">
        <h2 id="later" className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight">Neighbors after Moses</h2>
        <ul className="grid gap-x-10 gap-y-4 sm:grid-cols-2">
          {later.map((e) => (
            <li key={e.id}>
              <Link href={`/peoples/${e.id}`} className="font-display text-lg font-semibold text-lapis hover:underline">{e.name}</Link>
              <span className="block leading-relaxed text-foreground/80">{e.tagline}</span>
            </li>
          ))}
        </ul>
      </section>
    </TorahPage>
  );
}
