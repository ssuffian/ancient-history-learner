import type { Cite } from "@/lib/torah/cite";
import type { Voice } from "@/lib/torah/schema";
import { Cites, type SourceNames } from "./Cites";
import { VoiceGroup } from "./VoiceGroup";
import { VoiceMark } from "./VoiceMark";
import { Words } from "./Words";

/** What each voice says, each with its sources. */
export function Positions({ items, sources, all }: {
  items: { voice: Voice; from?: string; title: string; text: string; cites: Cite[] }[];
  sources: SourceNames;
  /** Shows every voice, whatever is chosen in “Who’s telling it?”. */
  all?: boolean;
}) {
  return (
    <VoiceGroup
      className="space-y-6" all={all}
      entries={items.map((p) => ({
        key: `${p.voice}-${p.title}`, voice: p.voice,
        node: (
          <article className="grid gap-x-8 gap-y-2 sm:grid-cols-[12rem_minmax(0,1fr)]">
            <VoiceMark voice={p.voice} from={p.from} className="self-start sm:pt-1" />
            <div className="max-w-2xl space-y-1.5">
              <h3 className="font-display text-lg font-semibold leading-snug">{p.title}</h3>
              <p className="font-prose text-lg leading-relaxed"><Words text={p.text} /></p>
              <Cites cites={p.cites} sources={sources} />
            </div>
          </article>
        ),
      }))}
    />
  );
}
