import Link from "next/link";
import { lineBetween, relatives, type ChartPerson } from "@/lib/torah/chart";
import type { ChartData } from "@/lib/torah/chart-data";
import { Cites } from "./Cites";
import { VOICE_LABEL } from "@/lib/torah/voices";
import { Words } from "./Words";

const names = (people: ChartPerson[]) => people.map((p) => p.short).join(" and ");

function Person({ p, data }: { p: ChartPerson; data: ChartData }) {
  const { chart, sources } = data;
  const f = relatives(chart.people, p.id);
  const gap = chart.gaps.find((g) => g.to === p.id);
  const family = [
    f.parents.length > 0 && (p.raised ? `Son of ${names(f.parents.filter((x) => x.gender === "f"))}, raised by ${names(f.parents.filter((x) => x.gender === "m"))}.` : `${p.gender === "m" ? "Son" : "Daughter"} of ${names(f.parents)}.`),
    f.partners.length > 0 && `Partner${f.partners.length > 1 ? "s" : ""}: ${f.partners.map((x) => x.short).join(", ")}.`,
  ].filter(Boolean).join(" ");
  return (
    <>
      {gap && (
        <li id={`list-${gap.id}`} className="space-y-1.5 border-l-4 border-dotted border-foreground/40 py-3 pl-4">
          <p className="font-semibold">{gap.title}</p>
          <p className="max-w-2xl leading-relaxed text-foreground/85"><Words text={gap.text} /></p>
          {gap.lists.map((l) => <p key={l.name} className="max-w-2xl text-sm leading-relaxed text-foreground/80"><strong className="font-semibold">{l.name}:</strong> {l.names.join(", ")}.</p>)}
          <Cites cites={gap.cites} sources={sources} />
        </li>
      )}
      <li id={`list-${p.id}`} className="scroll-mt-6 space-y-1 py-3">
        <p className="flex flex-wrap items-baseline gap-x-3">
          {p.href ? <Link href={p.href} className="font-semibold text-lapis hover:underline">{p.name}</Link> : <span className="font-semibold">{p.name}</span>}
          <span className="text-sm text-foreground/75">{p.when}.</span>
        </p>
        {p.guess && <p className="text-sm text-foreground/75">{p.guess}</p>}
        {(family || p.note) && <p className="max-w-2xl leading-relaxed text-foreground/85">{family} {p.note && <Words text={p.note} />}</p>}
        {p.ends && <p className="max-w-2xl leading-relaxed text-foreground/85">{p.ends}</p>}
        <Cites cites={p.cites} sources={sources} />
      </li>
    </>
  );
}

/** Everything on the chart as plain text, for reading in order, with a screen reader, or without JavaScript. */
export function TimelineList({ data }: { data: ChartData }) {
  const { chart, lines, writings, sources } = data;
  const by = new Map(chart.people.map((p) => [p.id, p]));
  const used = new Set<string>();
  const groups = lines.map((l) => {
    const line = lineBetween(chart.people, l.from, l.to, chart.gaps).filter((id) => !used.has(id));
    for (const id of line) used.add(id);
    return { ...l, people: line.map((id) => by.get(id)!) };
  });
  const rest = chart.people.filter((p) => !used.has(p.id)).sort((a, b) => (a.count === b.count ? a.from - b.from : a.count === "text" ? -1 : 1));
  const group = "border-b border-[var(--limestone-line)]";
  const summary = "cursor-pointer py-3 font-display text-lg font-semibold marker:text-foreground/50";
  const list = "divide-y divide-[var(--limestone-line)] border-t border-[var(--limestone-line)] pb-4";
  return (
    <section aria-labelledby="as-list" className="space-y-5 border-t border-[var(--limestone-line)] pt-8">
      <div className="max-w-2xl space-y-2">
        <h2 id="as-list" className="scroll-mt-6 font-display text-2xl font-semibold tracking-tight">The same people, as a list</h2>
        <p className="leading-relaxed text-foreground/80">Everything on the chart is here in words. Open a line to read it from top to bottom.</p>
      </div>
      <div className="border-t border-[var(--limestone-line)]">
        {groups.map((g) => (
          <details key={g.id} className={group}>
            <summary className={summary}>{g.title} <span className="font-sans text-sm font-normal text-foreground/70">{g.people.length} {g.people.length === 1 ? "person" : "people"}</span></summary>
            <p className="max-w-2xl pb-3 leading-relaxed text-foreground/80">{g.text}</p>
            <ol className={list}>{g.people.map((p) => <Person key={p.id} p={p} data={data} />)}</ol>
          </details>
        ))}
        <details className={group}>
          <summary className={summary}>Their relatives <span className="font-sans text-sm font-normal text-foreground/70">{rest.length} people</span></summary>
          <ul className={list}>{rest.map((p) => <Person key={p.id} p={p} data={data} />)}</ul>
        </details>
        <details className={group}>
          <summary className={summary}>What was written, and when</summary>
          <ul className={list}>
            {writings.map((w) => (
              <li key={w.title} className="space-y-1 py-3">
                <p className="flex flex-wrap items-baseline gap-x-3"><span className="font-semibold">{w.title}</span><span className="text-sm text-foreground/75">{w.when}. {VOICE_LABEL[w.voice]}.</span></p>
                {w.text && <p className="max-w-2xl leading-relaxed text-foreground/85"><Words text={w.text} /></p>}
                <Cites cites={w.cites} sources={sources} />
              </li>
            ))}
          </ul>
        </details>
      </div>
    </section>
  );
}
