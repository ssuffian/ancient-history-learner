import Link from "next/link";
import type { LineGroup } from "@/lib/torah/line";

function Part({ g }: { g: LineGroup }) {
  return (
    <section id={g.id} aria-labelledby={`g-${g.id}`} className="grid scroll-mt-6 gap-4 lg:grid-cols-[12rem_minmax(0,1fr)]">
      <div>
        <h2 id={`g-${g.id}`} className="font-display text-xl font-semibold">{g.label}</h2>
        {g.note && <p className="text-sm text-foreground/70">{g.note} <Link href={`/when-where/${g.id}`} className="block text-lapis underline underline-offset-2">About this time</Link></p>}
      </div>
      <div className="space-y-4">
        {g.led && <p className="max-w-2xl leading-relaxed"><span className="font-semibold">Who is in charge:</span> {g.led}</p>}
        {g.stories.length === 0 && <p className="text-sm text-foreground/70">We have no story from this time yet.</p>}
        {g.stories.length > 0 && <ol className="divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
          {g.stories.map((s) => {
            const row = (
              <>
                <span aria-hidden className="font-display text-2xl leading-none text-bronze">{s.order}</span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-baseline gap-x-3">
                    <span className="font-display text-xl font-semibold group-hover:underline">{s.title}</span>
                    {s.reference && <span className="text-sm text-foreground/65">{s.reference}</span>}
                  </span>
                  <span className="block font-prose text-base leading-relaxed text-foreground/80">{s.line}</span>
                  {!s.ready && <span className="text-sm text-foreground/65">Not written yet</span>}
                </span>
              </>
            );
            const cls = "grid grid-cols-[2.25rem_minmax(0,1fr)] gap-2 py-4";
            return (
              <li key={s.id}>
                {s.ready
                  ? <Link href={`/stories/${s.id}`} className={`group ${cls} text-lapis [&_span.block]:text-foreground/80`}>{row}</Link>
                  : <div className={cls}>{row}</div>}
              </li>
            );
          })}
        </ol>}
      </div>
    </section>
  );
}

/** Stories in order, with who was in charge in each period. Unwritten ones keep their place in the sequence. */
export function StoryPath({ groups }: { groups: LineGroup[] }) {
  return (
    <div className="space-y-10">
      {groups.filter((g) => g.id !== "after" && (g.stories.length > 0 || g.led)).map((g) => <Part key={g.id} g={g} />)}
      <section id="after-the-temple" aria-labelledby="g-after-the-temple" className="grid scroll-mt-6 gap-4 lg:grid-cols-[12rem_minmax(0,1fr)]">
        <div>
          <h2 id="g-after-the-temple" className="font-display text-xl font-semibold">After the Temple: the rabbis</h2>
          <p className="text-sm text-foreground/70">From 70 CE</p>
        </div>
        <p className="max-w-2xl leading-relaxed">
          <span className="font-semibold">Who is in charge:</span> Rome still rules the land. With no Temple, the priests lose their main work. Over the next centuries the rabbis, teachers of Jewish law, become the people Jews turn to.{" "}
          <Link href="/rabbis#part-temple" className="text-lapis underline underline-offset-2">Meet the rabbis</Link>
        </p>
      </section>
      {groups.filter((g) => g.id === "after").map((g) => <Part key={g.id} g={g} />)}
    </div>
  );
}
