import Link from "next/link";
import type { TorahPerson } from "@/lib/torah/schema";
import { Cites, type SourceNames } from "./Cites";
import { cn } from "@/lib/utils";

const END = 2500;
const pct = (year: number) => `${(year / END) * 100}%`;

/** Lives on the Torah's own count of years. Everyone alive in the marked year is filled in. */
export function LifespanChart({ people, sources, year, yearLabel }: {
  people: TorahPerson[]; sources: SourceNames; year?: number; yearLabel?: string;
}) {
  const rows = people.filter((p) => p.born !== undefined && p.span !== undefined).sort((a, b) => a.born! - b.born!);
  const ticks = [0, 500, 1000, 1500, 2000, 2500];
  return (
    <figure className="space-y-3">
      <div className="relative">
        <div aria-hidden className="pointer-events-none absolute top-0 right-0 bottom-5 left-24 sm:left-32">
          {ticks.map((t) => (
            <span key={t} className="absolute inset-y-0 w-px bg-[var(--limestone-line)]" style={{ left: pct(t) }} />
          ))}
          {year !== undefined && <span className="absolute inset-y-0 z-10 w-0.5 bg-bronze" style={{ left: pct(year) }} />}
        </div>
        <ul>
          {rows.map((p) => {
            const died = p.born! + p.span!;
            const on = year !== undefined && p.born! <= year && year <= died;
            const life = `${p.name}: born in year ${p.born}, lived ${p.span} years, to year ${died}${p.basis === "tradition" ? " (rabbinic count)" : ""}`;
            return (
              <li key={p.id} title={life} className="group grid grid-cols-[6rem_minmax(0,1fr)] items-center sm:grid-cols-[8rem_minmax(0,1fr)]">
                <Link
                  href={`/tree?person=${p.id}`}
                  className={cn("truncate py-0.5 pr-2 text-sm hover:underline", on ? "font-semibold text-foreground" : "text-foreground/65")}
                >
                  {p.name}{p.basis === "tradition" && "*"}
                </Link>
                <span className="relative block h-5">
                  <span
                    className={cn("absolute top-1 h-3 rounded-[4px] group-hover:outline group-hover:outline-foreground/50", on ? "bg-lapis" : "bg-foreground/20")}
                    style={{ left: pct(p.born!), width: pct(p.span!), minWidth: 3 }}
                  />
                  <span className="sr-only">{life}</span>
                </span>
              </li>
            );
          })}
        </ul>
        <div aria-hidden className="relative ml-24 h-5 text-xs text-foreground/65 sm:ml-32">
          {ticks.map((t) => (
            <span key={t} className={cn("absolute tabular-nums", t === 0 ? "" : t === END ? "-translate-x-full" : "-translate-x-1/2")} style={{ left: pct(t) }}>{t}</span>
          ))}
        </div>
      </div>
      <figcaption className="max-w-2xl space-y-2 text-sm leading-relaxed text-foreground/75">
        <p>
          Years from Adam, added up from the ages in the Hebrew text. {yearLabel && `The upright line is ${yearLabel}. `}
          Only people whose birth year can be worked out are shown.
        </p>
        <p>* The rabbinic count, which gives Israel 210 years in Egypt. Read as 430 years in Egypt, these lives start 220 years later.</p>
        <p>
          Abraham’s birth can also move. Terah was 70 when he began having sons. But if Abraham left Haran only after his father’s death,
          Terah was 130 at his birth, and every year from Abraham on is 60 years later.
        </p>
        <Cites cites={[{ sourceId: "gen", locus: "Gen 11:26-32" }, { sourceId: "gen", locus: "Gen 12:4" }]} sources={sources} />
      </figcaption>
    </figure>
  );
}
