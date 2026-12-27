import type { Cite } from "@/lib/torah/cite";
import type { Voice } from "@/lib/torah/schema";
import { Cites, type SourceNames } from "./Cites";
import { VoiceGroup } from "./VoiceGroup";
import { VoiceMark } from "./VoiceMark";
import { Words } from "./Words";

/** What each voice says, each with its sources. */
export function Positions({ items, sources }: {
  items: { voice: Voice; from?: string; title: string; text: string; cites: Cite[] }[];
  sources: SourceNames;
}) {
  return (
    <VoiceGroup
      className="space-y-6"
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
