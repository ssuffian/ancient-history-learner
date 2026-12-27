import type { ReadyStory, Work } from "@/lib/torah/schema";
import type { SourceNames } from "./Cites";
import { VoiceMark } from "./VoiceMark";
import { Words } from "./Words";
import { WorkCard } from "./WorkCard";

/** Everyone heard at each step of the story, before it starts. */
export function Cast({ cast, works, sources }: { cast: ReadyStory["cast"]; works: Work[]; sources: SourceNames }) {
  return (
    <section aria-labelledby="cast" className="space-y-4">
      <div className="max-w-2xl space-y-2">
        <h3 id="cast" className="font-display text-xl font-semibold">Who you will hear from</h3>
        <p className="leading-relaxed text-foreground/85">The Torah speaks first at each step. Then these six, always in this order.</p>
      </div>
      <ul className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
        {cast.map((m) => (
          <li key={m.id} className="space-y-1 border-l-2 pl-4" style={{ borderColor: `var(--voice-${m.voice})` }}>
            <VoiceMark voice={m.voice} from={m.name} className="text-base font-semibold" />
            <p className="text-sm text-foreground/70">{m.when}</p>
            <p className="leading-relaxed text-foreground/85"><Words text={m.line} /></p>
            {m.works.length > 0 && (
              <details className="pt-1">
                <summary className="cursor-pointer text-sm font-medium">The books and tablets</summary>
                <div className="space-y-3 pt-2">{works.filter((w) => m.works.includes(w.id)).map((w) => <WorkCard key={w.id} work={w} sources={sources} />)}</div>
              </details>
            )}
          </li>
        ))}
      </ul>
      <p className="max-w-2xl border-l-2 border-dashed border-foreground/40 pl-4 leading-relaxed text-foreground/85">
        <strong className="font-semibold">Theory</strong> and a broken line mark what scholars have worked out from clues. Nobody has found the text itself.
      </p>
    </section>
  );
}
