"use client";

import type { ReactNode } from "react";
import type { Voice } from "@/lib/torah/schema";
import { shows, VOICE_LABEL } from "@/lib/torah/voices";
import { useVoice } from "@/lib/torah/voice-store";
import { cn } from "@/lib/utils";

/** Says so when the chosen voice has nothing among the voices present. */
export function VoiceNote({ has }: { has: Voice[] }) {
  const filter = useVoice();
  if (filter === "all" || filter === "torah" || has.includes(filter)) return null;
  return <p role="status" className="text-sm text-foreground/70">Nothing here yet from: {VOICE_LABEL[filter]}.</p>;
}

/** Shows the entries the chosen voice allows, and says so when there are none. */
export function VoiceGroup({ entries, className, quiet, all }: {
  entries: { key: string; voice: Voice; node: ReactNode }[];
  className?: string;
  /** For small groups repeated down a page, where an empty note each time would be noise. */
  quiet?: boolean;
  /** For pages without the voice filter: a choice made elsewhere must not hide anything here. */
  all?: boolean;
}) {
  const chosen = useVoice();
  const filter = all ? "all" : chosen;
  const shown = entries.filter((e) => shows(filter, e.voice));
  return (
    <div className={cn("space-y-4", className)}>
      {shown.map((e) => <div key={e.key}>{e.node}</div>)}
      {!quiet && !all && <VoiceNote has={entries.map((e) => e.voice)} />}
      {!quiet && filter === "torah" && shown.length === 0 && (
        <p className="text-sm text-foreground/70">You are reading the Torah alone. Choose another voice to compare.</p>
      )}
    </div>
  );
}
