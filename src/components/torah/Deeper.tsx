import type { StrandRun } from "@/lib/torah/strands";
import type { ReadyStory } from "@/lib/torah/schema";
import { Cites, type SourceNames } from "./Cites";
import { Positions } from "./Positions";
import { ShownFor } from "./ShownFor";
import { StrandReader } from "./StrandReader";
import { VoiceMark } from "./VoiceMark";
import { Words } from "./Words";

const LINE = "border-[var(--limestone-line)]";
const H2 = "font-display text-2xl font-semibold tracking-tight";

/** The two accounts scholars find inside one text, side by side. */
export function TwoAccounts({ book, strands, runs, sources }: { book: string; strands: NonNullable<ReadyStory["strands"]>; runs: StrandRun[]; sources: SourceNames }) {
  return (
    <ShownFor voices={["scholars"]}>
      <section aria-labelledby="two" className="space-y-6">
        <div className="max-w-2xl space-y-3">
          <h2 id="two" className={H2}>The two accounts inside {book}</h2>
          <VoiceMark voice="scholars" />
          {strands.intro.map((p) => <p key={p} className="font-prose text-lg leading-relaxed">{p}</p>)}
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          {strands.accounts.map((a, i) => (
            <div key={a.id} className={`space-y-1.5 border-t-4 pt-3 ${i === 0 ? "border-lapis" : "border-bronze"}`}>
              <h3 className="font-display text-xl font-semibold">{a.name}</h3>
              <p className="text-sm text-foreground/70">{a.known}</p>
              <p className="leading-relaxed">{a.note}</p>
            </div>
          ))}
        </div>
        <dl className={`divide-y divide-[var(--limestone-line)] border-y ${LINE}`}>
          {strands.rows.map((r) => (
            <div key={r.label} className="space-y-2 py-4">
              <dt className="font-semibold">{r.label}</dt>
              <dd className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {r.cells.map((c, i) => (
                  <div key={strands.accounts[i].id} className={`space-y-1 border-l-2 pl-3 ${i === 0 ? "border-lapis" : "border-bronze"}`}>
                    <p className="text-sm text-foreground/70 sm:sr-only">{strands.accounts[i].name}</p>
                    <p className="leading-relaxed"><Words text={c.text} /></p>
                    <Cites cites={c.cites} sources={sources} />
                  </div>
                ))}
              </dd>
            </div>
          ))}
        </dl>
        <StrandReader runs={runs} accounts={strands.accounts} />
        <div className="max-w-2xl space-y-1.5 text-sm leading-relaxed text-foreground/80">
          <p>{strands.caution.text}</p>
          <Cites cites={strands.caution.cites} sources={sources} />
        </div>
      </section>
    </ShownFor>
  );
}

/** When the story was written down, in what setting, and how anyone can tell. */
export function Written({ written, sources }: { written: NonNullable<ReadyStory["written"]>; sources: SourceNames }) {
  const h3 = "font-display text-xl font-semibold";
  return (
    <section aria-labelledby="written" className="space-y-8">
      <div className="max-w-2xl space-y-3">
        <h2 id="written" className={`${H2} scroll-mt-6`}>When it was written, and why</h2>
        <p className="font-prose text-lg leading-relaxed"><Words text={written.short} /></p>
      </div>
      <ol className="max-w-3xl border-l-2 border-bronze">
        {written.line.map((s) => (
          <li key={s.title} className="grid gap-x-6 gap-y-1 py-3 pl-4 sm:grid-cols-[13rem_minmax(0,1fr)]">
            <p className="text-sm text-foreground/70 sm:pt-0.5">{s.when}</p>
            <div className="space-y-1">
              <h3 className="font-semibold">{s.title}</h3>
              <p className="leading-relaxed text-foreground/85"><Words text={s.text} /></p>
              <Cites cites={s.cites} sources={sources} />
            </div>
          </li>
        ))}
      </ol>
      <div className="space-y-5">
        <h3 className={h3}>What was going on around the writer</h3>
        <Positions items={written.settings} sources={sources} />
      </div>
      <div className="space-y-4">
        <h3 className={h3}>How anyone can tell</h3>
        <ul className="grid gap-6 lg:grid-cols-3">
          {written.clues.map((c) => (
            <li key={c.title} className={`space-y-1.5 border-t pt-3 ${LINE}`}>
              <h4 className="font-semibold">{c.title}</h4>
              <p className="leading-relaxed text-foreground/85"><Words text={c.text} /></p>
              <Cites cites={c.cites} sources={sources} />
            </li>
          ))}
        </ul>
        <p className="max-w-2xl text-sm leading-relaxed text-foreground/80">{written.caution}</p>
      </div>
    </section>
  );
}

/** The same questions put to several texts. */
export function Compare({ compare, sources }: { compare: NonNullable<ReadyStory["compare"]>; sources: SourceNames }) {
  return (
    <ShownFor voices={compare.texts.map((t) => t.voice)}>
      <section aria-labelledby="compare" className="space-y-4">
        <h2 id="compare" className={H2}>Side by side</h2>
        <div className={`divide-y divide-[var(--limestone-line)] border-y ${LINE}`}>
          {compare.rows.map((r) => (
            <div key={r.label} className="space-y-3 py-5">
              <h3 className="font-semibold">{r.label}</h3>
              <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
                {compare.texts.map((t, i) => {
                  const cell = (
                    <div className="space-y-1 border-l-2 pl-3" style={{ borderColor: `var(--voice-${t.voice})` }}>
                      <dt className="text-sm text-foreground/70">{t.from ? `${t.from}: ${t.name}` : t.name}</dt>
                      <dd className="space-y-1.5"><p className="leading-relaxed"><Words text={r.cells[i].text} /></p><Cites cites={r.cells[i].cites} sources={sources} /></dd>
                    </div>
                  );
                  return t.voice === "torah" ? <div key={t.name}>{cell}</div> : <ShownFor key={t.name} voices={[t.voice]}>{cell}</ShownFor>;
                })}
              </dl>
            </div>
          ))}
        </div>
        <p className="text-sm text-foreground/70">{compare.texts.map((t) => `${t.name}: ${t.when[0].toLowerCase()}${t.when.slice(1)}`).join(". ")}.</p>
      </section>
    </ShownFor>
  );
}

/** One other telling, told in full. */
export function Fuller({ fuller, sources }: { fuller: NonNullable<ReadyStory["fuller"]>; sources: SourceNames }) {
  return (
    <ShownFor voices={[fuller.voice]}>
      <section aria-labelledby="fuller" className="space-y-6">
        <div className="max-w-2xl space-y-3">
          <h2 id="fuller" className={H2}>{fuller.title}</h2>
          <VoiceMark voice={fuller.voice} from={fuller.from} />
          <p className="font-prose text-lg leading-relaxed"><Words text={fuller.intro} /></p>
        </div>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-14">
          <div className="space-y-6">
            {fuller.parts.map((p) => (
              <div key={p.title} className="space-y-1.5">
                <h3 className="font-display text-lg font-semibold">{p.title}</h3>
                <p className="font-prose text-lg leading-relaxed"><Words text={p.text} /></p>
                <Cites cites={p.cites} sources={sources} />
              </div>
            ))}
          </div>
          {fuller.versions.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-display text-lg font-semibold">The versions we have</h3>
              <ul className={`divide-y divide-[var(--limestone-line)] border-y ${LINE}`}>
                {fuller.versions.map((v) => (
                  <li key={v.name} className="space-y-1 py-3">
                    <p className="text-sm text-foreground/70">{v.when}</p>
                    <p className="font-semibold">{v.name}</p>
                    <p className="text-sm leading-relaxed text-foreground/85"><Words text={v.text} /></p>
                    <Cites cites={v.cites} sources={sources} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>
    </ShownFor>
  );
}

/** Arguments still going on, each with its sides. */
export function Debates({ debates, sources }: { debates: ReadyStory["debates"]; sources: SourceNames }) {
  return (
    <ShownFor voices={debates.flatMap((d) => d.sides.map((s) => s.voice))}>
      <section aria-labelledby="debates" className="space-y-4">
        <h2 id="debates" className={H2}>Still being argued</h2>
        <div className={`divide-y divide-[var(--limestone-line)] border-y ${LINE}`}>
          {debates.map((d) => (
            <ShownFor key={d.question} voices={d.sides.map((s) => s.voice)}>
              <details className="py-4">
                <summary className="cursor-pointer">
                  <h3 className="inline font-display text-lg font-semibold">{d.question}</h3>
                  <span className="mt-1 block max-w-2xl pl-4 leading-relaxed text-foreground/85">{d.short}</span>
                </summary>
                <div className="pt-5"><Positions items={d.sides} sources={sources} /></div>
              </details>
            </ShownFor>
          ))}
        </div>
      </section>
    </ShownFor>
  );
}
