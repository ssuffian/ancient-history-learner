import Link from "next/link";
import type { TorahStory } from "@/lib/torah/schema";
import { cn } from "@/lib/utils";

const chip = "inline-flex min-h-10 items-center rounded-sm border px-3 text-sm";

function Choice({ href, on, label }: { href: string; on: boolean; label: string }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={on ? "true" : undefined}
      className={cn(chip, "font-medium", on ? "border-foreground bg-foreground text-background" : "border-foreground/30 bg-card hover:border-lapis")}
    >
      {label}
    </Link>
  );
}

/** Pick one Torah story, or a whole period of history up to 70 CE. */
export function WhenWhereNav({ stories, periods, story, period }: {
  stories: TorahStory[]; periods: { id: string; title: string }[]; story?: string; period?: string;
}) {
  return (
    <div className="space-y-6">
      <nav aria-labelledby="pick-story" className="space-y-2">
        <h2 id="pick-story" className="eyebrow">A story in the Torah</h2>
        <ol className="flex flex-wrap gap-2">
          {stories.filter((s) => s.group !== "later").map((s) => (
            <li key={s.id}>
              {s.status === "ready"
                ? <Choice href={`/when-where/${s.id}`} on={s.id === story} label={s.title} />
                : <span title="Not written yet" className={cn(chip, "border-dashed border-[var(--limestone-line)] text-foreground/65")}>{s.title}<span className="sr-only"> (not written yet)</span></span>}
            </li>
          ))}
        </ol>
      </nav>
      <nav aria-labelledby="pick-period" className="space-y-2">
        <h2 id="pick-period" className="eyebrow">A period of history, to 70 CE</h2>
        <ol className="flex flex-wrap gap-2">
          {periods.map((p) => <li key={p.id}><Choice href={`/when-where/${p.id}`} on={p.id === period} label={p.title} /></li>)}
        </ol>
      </nav>
    </div>
  );
}
