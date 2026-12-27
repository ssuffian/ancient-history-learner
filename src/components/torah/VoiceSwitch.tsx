"use client";

import { useEffect } from "react";
import { FILTERS } from "@/lib/torah/voices";
import { setVoice, useVoice, writeVoiceToUrl } from "@/lib/torah/voice-store";
import { cn } from "@/lib/utils";
import { VOICE_ICON } from "./VoiceMark";

/** “Who’s telling it?” One choice, shared by every Torah page. */
export function VoiceSwitch({ className }: { className?: string }) {
  const voice = useVoice();
  useEffect(() => writeVoiceToUrl(voice), [voice]);
  return (
    <div role="group" aria-label="Who’s telling it?" className={cn("space-y-2", className)}>
      <p className="eyebrow">Who’s telling it?</p>
      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map(({ id, label }) => {
          const on = voice === id;
          const Icon = id === "all" ? null : VOICE_ICON[id];
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              onClick={() => setVoice(id)}
              className={cn(
                "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors",
                on
                  ? "border-foreground bg-foreground text-background"
                  : "border-[var(--limestone-line)] text-foreground/80 hover:border-foreground/40 hover:text-foreground",
              )}
            >
              {Icon && <Icon className="size-3.5" aria-hidden />}
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
