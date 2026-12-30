"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { FILTERS } from "@/lib/torah/voices";
import { setVoice, useVoice, writeVoiceToUrl } from "@/lib/torah/voice-store";
import { cn } from "@/lib/utils";
import { VOICE_ICON } from "./VoiceMark";

/** Links do not carry the voice, so put it back after each navigation. */
function VoiceInUrl() {
  const voice = useVoice();
  const at = `${usePathname()}?${useSearchParams()}`;
  useEffect(() => writeVoiceToUrl(voice), [voice, at]);
  return null;
}

/** “Who’s telling it?” One choice, shared by every Torah page. */
export function VoiceSwitch({ className, text = "Torah" }: { className?: string; text?: "Torah" | "Hebrew Bible" | "main story" }) {
  const voice = useVoice();
  return (
    <div role="group" aria-label="Who’s telling it?" className={cn("space-y-2", className)}>
      <Suspense><VoiceInUrl /></Suspense>
      <p className="flex flex-wrap items-baseline gap-x-3"><span className="eyebrow">Who’s telling it?</span> <Link href="/tellers" className="text-sm text-lapis underline underline-offset-2">What do these mean?</Link></p>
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
              {id === "torah" ? `${text === "main story" ? "Main story" : text} alone` : label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
