import Link from "next/link";
import { getGraph, getKB } from "@/lib/kb";
import { PageHeader } from "@/components/PageHeader";
import { EntityCard } from "@/components/EntityCard";

const COUNT = 8;

export default async function NotFound() {
  const [kb, graph] = await Promise.all([getKB(), getGraph()]);
  const suggestions = [...kb.entities.values()].map((e) => e.entity)
    .sort((x, y) => graph.importanceOf(y.id) - graph.importanceOf(x.id) || x.name.localeCompare(y.name))
    .slice(0, COUNT);

  return (
    <main className="mx-auto max-w-6xl px-4 py-16 sm:py-24 space-y-12">
      <PageHeader
        eyebrow="404"
        title="Nothing at this address."
        tagline="The page you asked for isn’t here — but you can start from one of these."
        meta={
          <>
            <Link
              href="/stories"
              className="inline-flex items-center rounded-full border border-lapis/50 px-4 py-1.5 text-sm text-lapis transition-colors hover:bg-lapis/10"
            >
              All stories
            </Link>
            <Link
              href="/"
              className="inline-flex items-center rounded-full border border-[var(--limestone-line)] px-4 py-1.5 text-sm text-foreground/70 transition-colors hover:bg-foreground/5"
            >
              Home
            </Link>
          </>
        }
      />

      {suggestions.length > 0 && (
        <section className="space-y-3">
          <h2 className="eyebrow">Start here</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {suggestions.map((d) => (
              <EntityCard
                key={d.id}
                id={d.id}
                name={d.name}
                type={d.type}
                tagline={d.tagline}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
