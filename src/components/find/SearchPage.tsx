"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { Search } from "lucide-react";
import { findScenes } from "@/lib/find/match";
import type { Entry } from "@/lib/find/types";
import { SaveButton } from "@/components/study/SaveButton";
import { PassageLink } from "@/components/torah/PassageLink";
import { Hebrew } from "@/components/torah/Words";
import { useAnswers, useEntries, useScenes } from "./use-find";

const TRY = ["Nephilim", "Split the baby", "Purim", "Why do Jews and Muslims both claim Abraham?", "The writing on the wall", "Is there a hell in Judaism?"];
const link = "text-lapis underline underline-offset-2";

function Links({ label, links }: { label: string; links?: { label: string; href: string }[] }) {
  if (!links?.length) return null;
  return (
    <div className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[6.5rem_minmax(0,1fr)]">
      <dt className="text-foreground/70">{label}</dt>
      <dd className="flex flex-wrap gap-x-4 gap-y-1">{links.map((l) => <Link key={l.href} href={l.href} className={link}>{l.label}</Link>)}</dd>
    </div>
  );
}

/** One answer in full: what it is, its sources, and where to read more. */
export function Answer({ entry: e, top }: { entry: Entry; top: boolean }) {
  return (
    <li className="space-y-3 py-6">
      <div>
        <p className="text-sm text-foreground/70">{e.kind}</p>
        <h2 className={`font-display font-semibold leading-tight ${top ? "text-3xl" : "text-xl"}`}>
          {e.href ? <Link href={e.href} className="text-lapis hover:underline">{e.name}</Link> : e.name}
          {e.text && <SaveButton className="ml-1 align-middle" item={{ href: e.href ?? `/search?q=${encodeURIComponent(e.name)}`, kind: e.kind, title: e.name, text: e.text, sources: e.cites?.map((c) => c.label) }} />}
          {e.hebrew && <span lang="he" dir="rtl" className="ml-3 font-serif text-xl font-normal text-foreground/80">{e.hebrew}</span>}
        </h2>
      </div>
      {e.text && <p className={`max-w-2xl leading-relaxed ${top ? "font-prose text-lg" : "text-foreground/85"}`}><Hebrew text={e.text} /></p>}
      {top && e.cites && e.cites.length > 0 && (
        <ul aria-label="Sources" className="flex flex-wrap gap-x-3 gap-y-1 text-xs">{e.cites.map((c) => <li key={c.cite}><PassageLink {...c} /></li>)}</ul>
      )}
      {(e.stories?.length || e.more?.length) ? (
        <dl className="space-y-2"><Links label="Appears in" links={e.stories} /><Links label="See also" links={e.more} /></dl>
      ) : null}
    </li>
  );
}

/** Every answer to a question, and the steps of the stories that use its words. */
export function Results({ entries, q }: { entries: Entry[]; q: string }) {
  const { data: scenes } = useScenes(q.length > 1);
  const [all, setAll] = useState("");
  const result = useAnswers(entries, q, 40) ?? { hits: [] };
  const { hits, guess } = result;
  const steps = useMemo(() => (scenes ? findScenes(scenes, guess ?? q) : []), [scenes, q, guess]);
  const shown = all === q ? hits : hits.slice(0, 6);
  return (
    <div className="space-y-10">
      <p role="status" className="sr-only">{result.waiting ? "Looking" : hits.length === 0 ? "No answers" : `${hits.length} answers`}</p>
      {hits.length > 0 && (
        <section aria-label="Answers">
          {guess && <p className="text-foreground/80">Nothing is called “{q}”. This is for <strong className="font-semibold">{hits[0].entry.name}</strong>.</p>}
          {result.close && <p className="text-foreground/80">These pages come closest to what you asked.</p>}
          <ol className="max-w-3xl divide-y divide-[var(--limestone-line)]">{shown.map((h, i) => <Answer key={h.entry.id} entry={h.entry} top={i === 0} />)}</ol>
          {hits.length > shown.length && <button type="button" onClick={() => setAll(q)} className={link}>Show {hits.length - shown.length} more</button>}
        </section>
      )}
      {hits.length === 0 && !result.waiting && q.length > 1 && (
        <div className="max-w-2xl space-y-2">
          <p className="font-display text-2xl font-semibold">We have no answer for “{q}” yet.</p>
          <p className="leading-relaxed text-foreground/85">Try one word of it, or another spelling. {steps.length > 0 ? "It does come up in the stories below." : <>You can also look through the <Link href="/glossary" className={link}>glossary</Link> or <Link href="/stories" className={link}>all stories</Link>.</>}</p>
        </div>
      )}
      {steps.length > 0 && (
        <section aria-labelledby="inside" className="max-w-3xl space-y-3 border-t border-[var(--limestone-line)] pt-6">
          <h2 id="inside" className="font-display text-xl font-semibold">Inside the stories</h2>
          <ul className="space-y-5">
            {steps.map((s) => (
              <li key={s.href} className="space-y-1">
                <Link href={s.href} className={link}>{s.story}: {s.title}</Link>
                <p className="leading-relaxed text-foreground/85">{s.before}<mark className="rounded-[2px] bg-bronze/25 px-0.5 text-foreground">{s.hit}</mark>{s.after}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export function SearchPage() {
  const params = useSearchParams();
  const asked = params.get("q") ?? "";
  const [typed, setTyped] = useState(asked);
  // Coming here again with another question, from the ⌘K box, starts over.
  const [last, setLast] = useState(asked);
  if (asked !== last) { setLast(asked); setTyped(asked); }
  const q = typed.trim();
  const { data: entries, failed } = useEntries(true);
  /** Puts the question in the address, so that the page can be shared. */
  const keep = () => { if (q !== asked) window.history.replaceState(null, "", q ? `/search?q=${encodeURIComponent(q)}` : "/search"); };
  const submit = (e: FormEvent) => { e.preventDefault(); keep(); };

  return (
    <div className="space-y-8">
      <form role="search" onSubmit={submit} className="max-w-2xl">
        <label className="flex min-h-14 items-center gap-3 rounded-sm border border-foreground/50 px-4 focus-within:border-foreground">
          <Search className="size-5 shrink-0 text-foreground/60" aria-hidden />
          <span className="sr-only">What did you hear?</span>
          <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} onBlur={keep} autoFocus autoComplete="off" spellCheck={false} maxLength={200} placeholder="A name, a story, a saying…" className="w-full min-w-0 bg-transparent py-2 text-xl outline-none placeholder:text-foreground/55" />
        </label>
      </form>

      {!q && (
        <div className="space-y-2">
          <p className="text-foreground/75">For example:</p>
          <ul className="flex flex-wrap gap-2">
            {TRY.map((t) => <li key={t}><button type="button" onClick={() => setTyped(t)} className="min-h-9 rounded-full border border-foreground/40 px-3 py-1 text-sm font-medium hover:border-foreground">{t}</button></li>)}
          </ul>
          <p className="max-w-2xl pt-2 text-sm text-foreground/70">A question is sent to Cloudflare, the company that hosts this site. Its computers compare the question with our pages to find the closest ones. We do not keep it.</p>
        </div>
      )}
      {failed && !entries && <p role="alert">The search could not be loaded. Check your connection and load the page again. The <Link href="/glossary" className={link}>glossary</Link> may have what you need.</p>}
      {q && !entries && !failed && <p role="status" className="text-foreground/70">Loading…</p>}

      {entries && q && <Results entries={entries} q={q} />}
    </div>
  );
}
