import Link from "next/link";
import { getGraph } from "@/lib/kb";
import type { EntityType } from "@/lib/schema";

const SECTIONS: { type: EntityType; title: string; route: string }[] = [
  { type: "event", title: "Events", route: "events" },
  { type: "person", title: "People", route: "people" },
  { type: "people", title: "Peoples", route: "peoples" },
  { type: "place", title: "Places", route: "places" },
];

export default async function Home() {
  const g = await getGraph();
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 space-y-8">
      <h1 className="text-4xl font-serif">Ancient Israel</h1>
      <p className="text-zinc-600 dark:text-zinc-400">The conquest, the judges, and the rise of the monarchy — cross-linked, cited, and honest about uncertainty.</p>
      <nav className="flex flex-wrap gap-3 text-sm">
        {[
          { href: "/timeline", label: "Timeline" },
          { href: "/map", label: "Map" },
          { href: "/web", label: "Web" },
        ].map((v) => (
          <Link
            key={v.href}
            className="rounded-full border border-zinc-200 dark:border-zinc-700 px-3 py-1 underline-offset-2 hover:underline"
            href={v.href}
          >
            {v.label}
          </Link>
        ))}
      </nav>
      {SECTIONS.map((s) => (
        <section key={s.type}>
          <h2 className="font-serif text-2xl mb-2">{s.title}</h2>
          <ul className="grid grid-cols-2 gap-1">
            {g.byType(s.type).map((le) => (
              <li key={le.entity.id}>
                <Link className="underline underline-offset-2" href={`/${s.route}/${le.entity.id}`}>{le.entity.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
