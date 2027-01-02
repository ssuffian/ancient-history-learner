"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { familyOf, lineTo, relationship } from "@/lib/torah/kin";
import type { TorahName, TorahPerson } from "@/lib/torah/schema";
import { cn } from "@/lib/utils";
import { Cites, type SourceNames } from "./Cites";
import { VoiceGroup, VoiceNote } from "./VoiceGroup";
import { VoiceMark } from "./VoiceMark";
import { Words } from "./Words";

export interface TreeData {
  people: TorahPerson[];
  names: TorahName[];
  /** Person id to the stories they appear in. */
  stories: Record<string, { id: string; title: string }[]>;
  /** People who also have a full page. */
  pages: string[];
  sources: SourceNames;
}

const START = "abraham";

function life(p: TorahPerson): string | undefined {
  if (p.span === undefined) return undefined;
  if (p.born === undefined) return `Lived ${p.span} years.`;
  return `Lived ${p.span} years, from year ${p.born} to ${p.born + p.span} on the Torah’s count${p.basis === "tradition" ? " (rabbinic reading)" : ""}.`;
}

function PersonLink({ p, className }: { p: TorahPerson; className?: string }) {
  return (
    <Link
      href={`/tree/${p.id}`}
      scroll={false}
      className={cn(
        "inline-flex min-h-10 items-center rounded-sm border border-[var(--limestone-line)] bg-card px-3 text-[0.95rem] font-medium text-foreground transition-colors hover:border-lapis",
        className,
      )}
    >
      {p.name}
    </Link>
  );
}

function Row({ label, people }: { label: string; people: TorahPerson[] }) {
  if (people.length === 0) return null;
  return (
    <div className="space-y-2 text-center">
      <p className="eyebrow">{label}</p>
      <div className="flex flex-wrap justify-center gap-2">{people.map((p) => <PersonLink key={p.id} p={p} />)}</div>
    </div>
  );
}

const Stem = () => <span aria-hidden className="mx-auto block h-6 w-px bg-foreground/30" />;

/** One person at a time: parents above, brothers, sisters and partners beside, children below. */
export function TreeView({ data, personId }: { data: TreeData; personId?: string | null }) {
  const { people, names, stories, pages, sources } = data;
  const me = people.find((p) => p.id === personId) ?? people.find((p) => p.id === START)!;
  const f = familyOf(people, me.id)!;
  const name = names.find((n) => n.person === me.id);
  const mothers = [...new Set(f.children.map((c) => (me.gender === "m" ? c.mother : c.father)))];
  const byId = (id?: string) => people.find((p) => p.id === id);
  const said = name ? [...name.forms, ...(name.scholars ? [{ voice: "scholars" as const, form: "", ...name.scholars }] : [])] : [];
  const line = lineTo(people, me.id);
  const trail = useRef<HTMLElement>(null);
  // The line can be longer than the screen; keep the chosen person, at its end, in view.
  useEffect(() => { if (trail.current) trail.current.scrollLeft = trail.current.scrollWidth; }, [me.id]);

  return (
    <div className="space-y-8">
      {line.length > 1 && (
        <nav ref={trail} aria-label={`Line to ${me.name}`} className="overflow-x-auto">
          <ol className="flex items-center gap-1.5 whitespace-nowrap pb-2 text-sm text-foreground/65">
            {line.map((p, i) => (
              <li key={p.id} className="flex items-center gap-1.5">
                {i > 0 && <span aria-hidden>›</span>}
                {p.id === me.id
                  ? <span aria-current="true" className="font-semibold text-foreground">{p.name}</span>
                  : <Link href={`/tree/${p.id}`} scroll={false} className="py-1 hover:text-foreground hover:underline">{p.name}</Link>}
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div>
        {f.parents.length > 0 && <><Row label={f.parents.length > 1 ? "Parents" : "Parent"} people={f.parents} /><Stem /></>}
        <article aria-live="polite" className="mx-auto max-w-2xl space-y-4 rounded-md border-2 border-foreground/70 bg-card p-5 sm:p-7">
          <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h2 className="font-display text-3xl font-semibold tracking-tight">{me.name}</h2>
            {name && <p lang="he" dir="rtl" className="font-serif text-3xl">{name.hebrew}</p>}
          </header>
          {me.note && <p className="font-prose text-lg leading-relaxed"><Words text={me.note} /></p>}
          {name && <p className="text-[0.95rem] leading-relaxed text-foreground/80"><strong className="font-semibold text-foreground">The name.</strong> <Words text={name.torah.text} /></p>}
          {life(me) && <p className="text-[0.95rem] text-foreground/80">{life(me)}</p>}
          {(stories[me.id] ?? []).length > 0 && (
            <p className="text-[0.95rem]">
              <strong className="font-semibold">Appears in </strong>
              {stories[me.id].map((s, i) => (
                <span key={s.id}>{i > 0 && ", "}<Link href={`/stories/${s.id}`} className="text-lapis underline underline-offset-2">{s.title}</Link></span>
              ))}
            </p>
          )}
          <Cites cites={me.cites} sources={sources} />
          {said.length > 0 && (
            <div className="border-t border-[var(--limestone-line)] pt-4">
              <VoiceGroup
                entries={said.map((x) => ({
                  key: x.voice, voice: x.voice,
                  node: (
                    <div className="space-y-1">
                      <VoiceMark voice={x.voice} />
                      <p className="text-[0.95rem] leading-relaxed">{x.form && <strong className="font-semibold">{x.form}. </strong>}<Words text={x.text} /></p>
                      <Cites cites={x.cites} sources={sources} />
                    </div>
                  ),
                }))}
                quiet
              />
            </div>
          )}
          <VoiceNote has={said.map((x) => x.voice)} />
          {pages.includes(me.id) && <Link href={`/people/${me.id}`} className="inline-block text-sm text-lapis underline underline-offset-2">Everything recorded about {me.short ?? me.name}</Link>}
        </article>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <Row label={f.partners.length > 1 ? "Partners" : "Partner"} people={f.partners} />
          <Row label="Brothers and sisters" people={f.siblings} />
        </div>
        {f.children.length > 0 && (
            <div className="mt-8 flex flex-wrap items-start justify-center gap-x-10 gap-y-6">
              {mothers.map((m) => {
                const other = byId(m);
                const kids = f.children.filter((c) => (me.gender === "m" ? c.mother : c.father) === m);
                return <Row key={m ?? "none"} label={other ? `Children with ${other.short ?? other.name}` : "Children"} people={kids} />;
              })}
            </div>
        )}
      </div>
    </div>
  );
}

function PersonSelect({ label, value, people, onChange }: {
  label: string; value: string; people: TorahPerson[]; onChange: (id: string) => void;
}) {
  return (
    <label className="min-w-0 flex-1 space-y-1 text-sm font-medium">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="block h-11 w-full rounded-sm border border-foreground/30 bg-card px-3 text-base">
        {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
    </label>
  );
}

export function RelationFinder({ people }: { people: TorahPerson[] }) {
  const [a, setA] = useState("moses");
  const [b, setB] = useState("korah");
  const sorted = [...people].sort((x, y) => x.name.localeCompare(y.name));
  const nameOf = (id: string) => people.find((p) => p.id === id)!.name;
  const r = relationship(people, a, b);
  return (
    <section aria-labelledby="finder" className="space-y-5 border-t border-[var(--limestone-line)] pt-8">
      <h2 id="finder" className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight">How are they related?</h2>
      <div className="flex max-w-2xl flex-col gap-4 sm:flex-row">
        <PersonSelect label="First person" value={a} people={sorted} onChange={setA} />
        <PersonSelect label="Second person" value={b} people={sorted} onChange={setB} />
      </div>
      <div aria-live="polite" className="max-w-2xl space-y-3">
        <p className="font-prose text-2xl leading-snug">{r?.phrase ?? `The text does not say how ${nameOf(a)} and ${nameOf(b)} are related.`}</p>
        {r && r.path.length > 2 && (
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-foreground/75">
            {r.path.map((id, i) => <li key={id}>{i > 0 && <span aria-hidden className="mr-2">–</span>}{nameOf(id)}</li>)}
          </ol>
        )}
      </div>
    </section>
  );
}
