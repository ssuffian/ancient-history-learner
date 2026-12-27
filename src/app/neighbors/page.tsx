import type { Metadata } from "next";
import Link from "next/link";
import { Positions } from "@/components/torah/Positions";
import { TorahPage } from "@/components/torah/TorahPage";
import { torahPageData } from "@/lib/torah/page-data";

export const metadata: Metadata = { title: "Neighbors", description: "Who else was around, and how the Torah says they are related." };

export default async function NeighborsPage() {
  const { torah, sources } = await torahPageData();
  const person = (id: string) => torah.people.find((p) => p.id === id)!;
  return (
    <TorahPage title="Neighbors" intro="Who else was around. In the Torah most of Israel’s neighbors are relatives, and that is part of the point.">
      <ul className="space-y-14">
        {torah.neighbors.map((n) => (
          <li key={n.id} id={n.id} className="space-y-6 border-t border-[var(--limestone-line)] pt-6">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-semibold tracking-tight">{n.name}</h2>
              <p className="text-sm text-foreground/70">{n.where}</p>
              <p className="max-w-2xl font-prose text-lg leading-relaxed">{n.line}</p>
            </div>
            <Positions items={n.says} sources={sources} />
            <p className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
              {n.ancestor && <span>Ancestor: <Link href={`/tree?person=${n.ancestor}`} className="text-lapis underline underline-offset-2">{person(n.ancestor).name}</Link></span>}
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
    </TorahPage>
  );
}
