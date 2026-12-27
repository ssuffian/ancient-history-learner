import Link from "next/link";
import type { TorahStory } from "@/lib/torah/schema";

export const GROUP_LABEL: Record<TorahStory["group"], string> = {
  beginnings: "Beginnings", family: "The family", egypt: "Out of Egypt", wilderness: "The wilderness",
};

/** All fourteen stories in order. Unwritten ones keep their place in the sequence. */
export function StoryPath({ stories }: { stories: TorahStory[] }) {
  const groups = Object.keys(GROUP_LABEL) as TorahStory["group"][];
  return (
    <div className="space-y-10">
      {groups.map((g) => (
        <section key={g} aria-labelledby={`g-${g}`} className="grid gap-4 lg:grid-cols-[12rem_minmax(0,1fr)]">
          <h2 id={`g-${g}`} className="font-display text-xl font-semibold">{GROUP_LABEL[g]}</h2>
          <ol className="divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
            {stories.filter((s) => s.group === g).map((s) => {
              const row = (
                <>
                  <span aria-hidden className="font-display text-2xl leading-none text-bronze">{s.order}</span>
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-baseline gap-x-3">
                      <span className="font-display text-xl font-semibold group-hover:underline">{s.title}</span>
                      <span className="text-sm text-foreground/65">{s.reference}</span>
                    </span>
                    <span className="block font-prose text-base leading-relaxed text-foreground/80">{s.line}</span>
                    {s.status === "coming" && <span className="text-sm text-foreground/65">Not written yet</span>}
                  </span>
                </>
              );
              const cls = "grid grid-cols-[2.25rem_minmax(0,1fr)] gap-2 py-4";
              return (
                <li key={s.id}>
                  {s.status === "ready"
                    ? <Link href={`/stories/${s.id}`} className={`group ${cls} text-lapis [&_span.block]:text-foreground/80`}>{row}</Link>
                    : <div className={cls}>{row}</div>}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
