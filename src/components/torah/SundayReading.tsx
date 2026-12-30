import { longDate } from "@/lib/torah/calendar";
import type { Sunday } from "@/lib/torah/schema";

/** What many churches read from the Gospels on a Sunday. */
export function SundayReading({ sunday }: { sunday: Sunday }) {
  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <h3 className="font-semibold">Christians, {longDate(sunday.date)}</h3>
        <p className="max-w-2xl text-sm leading-relaxed text-foreground/75">Many churches read from a Gospel, one of the four books about the life of Jesus. This is from a list that many Protestant churches share. Catholic readings are often the same, and Orthodox ones are different.</p>
      </div>
      <div className="space-y-1.5 border-l-4 border-[var(--voice-christian)] pl-4">
        <h4 className="font-display text-2xl font-semibold">The Gospel of {sunday.reading.split(" ")[0]}</h4>
        <p className="text-sm text-foreground/70">{sunday.reading.replace(/[()]/g, "")}</p>
        <p className="max-w-2xl font-prose text-xl leading-relaxed">{sunday.line}</p>
      </div>
    </div>
  );
}
