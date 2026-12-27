import { Church, MessagesSquare, MoonStar, Pickaxe, Pyramid, ScrollText, type LucideIcon } from "lucide-react";
import type { Voice } from "@/lib/torah/schema";
import { VOICE_LABEL } from "@/lib/torah/voices";
import { cn } from "@/lib/utils";

export const VOICE_ICON: Record<Voice, LucideIcon> = {
  torah: ScrollText, jewish: MessagesSquare, christian: Church, islamic: MoonStar, neighbors: Pyramid, scholars: Pickaxe,
};

/** A voice's icon and name, in its color. `from` names the teller more exactly. */
export function VoiceMark({ voice, from, className }: { voice: Voice; from?: string; className?: string }) {
  const Icon = VOICE_ICON[voice];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm font-medium", className)}>
      <Icon className="size-4 shrink-0" style={{ color: `var(--voice-${voice})` }} aria-hidden />
      {from ?? VOICE_LABEL[voice]}
    </span>
  );
}
