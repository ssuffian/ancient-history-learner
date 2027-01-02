import Link from "next/link";
import type { ReactNode } from "react";
import type { EntityRef } from "@/lib/projections/types";
import { certaintyDefinition } from "@/lib/provenance-copy";
import { years, type Period } from "@/lib/torah/line";
import { NearEastMap } from "./NearEastMap";

const DATES: Record<string, string> = {
  traditional: "These dates follow tradition. Nothing outside the scriptures fixes them.",
  debated: "Scholars disagree about these dates.",
  anchored: "Records from outside the scriptures fix these dates.",
};
const H2 = ({ id, children }: { id: string; children: ReactNode }) => (
  <h2 id={id} className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight">{children}</h2>
);
const link = "text-lapis underline underline-offset-2";

function Cast({ title, items, route }: { title: string; items: EntityRef[]; route: string }) {
  if (items.length === 0) return null;
  return (
    <div className="space-y-3">
      <h3 className="font-display text-xl font-semibold">{title}</h3>
      <ul className="grid gap-x-10 gap-y-2 sm:grid-cols-2">
        {items.map((x) => (
          <li key={x.id} className="leading-relaxed">
            <Link href={`/${route}/${x.id}`} className={`font-semibold ${link}`}>{x.name}</Link>
            {x.tagline && <span className="text-foreground/75"> {x.tagline}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One period of history: its dates, map, events, people, and what was going on. */
export function PeriodView({ period: p, essay }: { period: Period; essay?: ReactNode }) {
  return (
    <div className="space-y-14">
      <header className="max-w-2xl space-y-3">
        <h2 className="font-display text-3xl font-semibold tracking-tight">{p.title}</h2>
        <p className="text-lg font-semibold tabular-nums">{years(p.from, p.to)}</p>
        <p className="font-prose text-xl leading-relaxed text-foreground/85">{p.hook}</p>
        <p className="text-foreground/75">{DATES[p.dating]}</p>
        {p.others.length > 0 && (
          <ul className="text-foreground/75">
            {p.others.map((o) => <li key={o.label}>{o.label}: <span className="tabular-nums">{years(o.from, o.to)}</span></li>)}
          </ul>
        )}
      </header>

      {p.places.length > 0 && (
        <section aria-labelledby="where" className="space-y-5">
          <H2 id="where">Where</H2>
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <div className="space-y-2">
              <NearEastMap places={p.places} title={`Map for ${p.title}`} />
              {p.places.some((x) => x.candidates.length > 0) && <p className="text-sm text-foreground/70">A dashed circle marks a place whose location is not certain.</p>}
            </div>
            <ul className="space-y-4">
              {p.places.map((x) => (
                <li key={x.id} className="space-y-1">
                  <Link href={`/places/${x.id}`} className={`font-display font-semibold ${link}`}>{x.name}</Link>
                  <p className="text-sm leading-relaxed text-foreground/80">{x.note}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {p.events.length > 0 && (
        <section aria-labelledby="events" className="space-y-5">
          <H2 id="events">What happened, and when</H2>
          <ol className="divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
            {p.events.map((e) => (
              <li key={e.id} className="grid gap-x-8 gap-y-1 py-3 sm:grid-cols-[11rem_minmax(0,1fr)]">
                <span className="tabular-nums text-foreground/75">{years(e.from, e.to)}</span>
                <span>
                  <Link href={`/events/${e.id}`} className={`font-semibold ${link}`}>{e.name}</Link>
                  <span className="block text-sm text-foreground/75">
                    {e.who}
                    {e.place && <> · <Link href={`/places/${e.place.id}`} className="hover:underline">{e.place.name}</Link></>}
                    {" · "}<span title={certaintyDefinition(e.certainty)}>{e.certainty}</span>
                  </span>
                  {e.others.map((o) => <span key={o.label} className="block text-sm text-foreground/75">{o.label}: {years(o.from, o.to)}</span>)}
                </span>
              </li>
            ))}
          </ol>
          <p className="text-sm text-foreground/75">The last word on each line says how sure we are. <Link href="/how-sure" className={link}>What the words mean</Link></p>
          {p.disputes.length > 0 && (
            <dl className="max-w-2xl space-y-3 text-sm leading-relaxed">
              {p.disputes.map((d) => <div key={d.id}><dt className="font-semibold">{d.label}</dt><dd className="text-foreground/80">{d.description}</dd></div>)}
            </dl>
          )}
        </section>
      )}

      {(p.people.length > 0 || p.peoples.length > 0) && (
        <section aria-labelledby="who" className="space-y-6">
          <H2 id="who">Who was around</H2>
          <Cast title="People" items={p.people} route="people" />
          <Cast title="Nations" items={p.peoples} route="peoples" />
        </section>
      )}

      {essay && (
        <section aria-labelledby="essay" className="space-y-4">
          <H2 id="essay">What was going on</H2>
          <div className="prose-editorial max-w-[65ch]">{essay}</div>
        </section>
      )}

      {p.stories.length > 0 && (
        <section aria-labelledby="stories" className="space-y-3">
          <H2 id="stories">Stories from this time</H2>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {p.stories.map((s) => <li key={s.id}><Link href={`/stories/${s.id}`} className={link}>{s.title}</Link></li>)}
          </ul>
        </section>
      )}

      <nav aria-label="Before and after" className="grid grid-cols-2 gap-6 border-t border-[var(--limestone-line)] pt-6">
        {p.prev ? <Link href={`/when-where/${p.prev.id}`} className="text-lapis hover:underline"><span className="eyebrow block">Before</span><span className="font-display text-lg font-semibold">{p.prev.title}</span></Link> : <span />}
        {p.next && <Link href={`/when-where/${p.next.id}`} className="text-right text-lapis hover:underline"><span className="eyebrow block">Next</span><span className="font-display text-lg font-semibold">{p.next.title}</span></Link>}
      </nav>
    </div>
  );
}
