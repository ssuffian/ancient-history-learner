"use client";

import type { ReactNode } from "react";
import type { Voice } from "@/lib/torah/schema";
import { shows, VOICE_LABEL } from "@/lib/torah/voices";
import { useVoice } from "@/lib/torah/voice-store";
import { cn } from "@/lib/utils";

/** Shows the entries the chosen voice allows, and says so when there are none. */
export function VoiceGroup({ entries, className, quiet }: {
  entries: { key: string; voice: Voice; node: ReactNode }[];
  className?: string;
  /** For small groups repeated down a page, where an empty note each time would be noise. */
  quiet?: boolean;
}) {
  const filter = useVoice();
  const shown = entries.filter((e) => shows(filter, e.voice));
  const missing = filter !== "all" && filter !== "torah" && !entries.some((e) => e.voice === filter);
  return (
    <div className={cn("space-y-4", className)}>
      {shown.map((e) => <div key={e.key}>{e.node}</div>)}
      {missing && !quiet && <p className="text-sm text-foreground/70">Nothing here yet from: {VOICE_LABEL[filter]}.</p>}
      {!quiet && filter === "torah" && shown.length === 0 && (
        <p className="text-sm text-foreground/70">You are reading the Torah alone. Choose another voice to compare.</p>
      )}
    </div>
  );
}
