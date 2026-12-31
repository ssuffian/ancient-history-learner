import type { Custom } from "@/lib/torah/schema";
import { FAITH_PEOPLE } from "@/lib/torah/voices";
import { Cites, type SourceNames } from "./Cites";
import { VoiceMark } from "./VoiceMark";
import { Words } from "./Words";

const COLUMNS = "lg:grid lg:grid-cols-[9rem_repeat(3,minmax(0,1fr))] lg:gap-x-8";

/** What each religion does, one question to a row. On a phone the three answers stand under the question. */
export function SideBySide({ rows, sources }: { rows: Custom["rows"]; sources: SourceNames }) {
  return (
    <div>
      <div aria-hidden className={`hidden border-b-2 border-foreground/60 pb-2 ${COLUMNS}`}>
        <span />{FAITH_PEOPLE.map((f) => <VoiceMark key={f.id} voice={f.id} from={f.label} className="text-base font-semibold" />)}
      </div>
      <ul className="divide-y divide-[var(--limestone-line)] border-b border-[var(--limestone-line)]">
        {rows.map((r) => (
          <li key={r.ask} className={`space-y-4 py-6 lg:space-y-0 ${COLUMNS}`}>
            <h3 className="font-display text-xl font-semibold leading-snug lg:text-lg">{r.ask}</h3>
            {FAITH_PEOPLE.map((f) => (
              <div key={f.id} className="space-y-1.5">
                <p>
                  <VoiceMark voice={f.id} from={f.label} className="lg:sr-only" />
                  <span className="block text-lg font-semibold leading-snug">{r[f.id].answer}</span>
                </p>
                <p className="leading-relaxed text-foreground/90"><Words text={r[f.id].text} /></p>
                <Cites cites={r[f.id].cites} sources={sources} />
              </div>
            ))}
          </li>
        ))}
      </ul>
    </div>
  );
}
