"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { addDays, daysBetween, type YearItem } from "@/lib/torah/calendar";
import { datedRange } from "@/lib/torah/months";
import { useToday } from "@/lib/torah/use-today";

const KIND = { portion: "Weekly Torah reading", jewish: "Jewish holiday", christian: "Christian holiday", islamic: "Muslim holiday" };
const color = (kind: YearItem["kind"]) => (kind === "portion" ? "var(--bronze)" : `var(--voice-${kind})`);
const short = (iso: string) => new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(Date.parse(`${iso}T00:00:00Z`));
/** The first day of the month that comes `n` months after the one holding `day`. */
const monthStart = (day: string, n: number) => { const [y, m] = day.split("-").map(Number); return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 10); };

/** When a story's readings and holidays next come: one bar for the coming year with a mark for each, which opens into a row for each, soonest first. */
export function YearDates({ built, items }: { built: string; items: YearItem[] }) {
  const day = useToday(built);
  const rows = items.map((x) => ({ ...x, next: x.dates.find((d) => d.end >= day) }))
    .sort((a, b) => (a.next?.start ?? "9999").localeCompare(b.next?.start ?? "9999"));
  // A year from this month. It runs a little longer when a holiday has only just passed.
  const last = rows.reduce((a, r) => (r.next && r.next.end > a ? r.next.end : a), day);
  let count = 12;
  while (count < 15 && monthStart(day, count) <= last) count++;
  const months = Array.from({ length: count }, (_, i) => monthStart(day, i));
  const from = months[0];
  const length = daysBetween(from, monthStart(day, count));
  const at = (iso: string) => Math.min(100, (daysBetween(from, iso) / length) * 100);
  const lines = months.slice(1).map((m) => <span key={m} className="absolute inset-y-0 w-px bg-foreground/15" style={{ left: `${at(m)}%` }} />);
  const now = <span className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-foreground" style={{ left: `${at(day)}%` }} />;

  const mark = (r: (typeof rows)[number]) => r.next && (
    <span key={r.href} className="absolute inset-y-0 min-w-2 rounded-sm" style={{ left: `min(${at(r.next.start)}%, calc(100% - 0.5rem))`, width: `${at(addDays(r.next.end, 1)) - at(r.next.start)}%`, background: color(r.kind) }} />
  );
  const when = (r: (typeof rows)[number]) => r.next && <>{r.next.start <= day && <strong>Now: </strong>}{r.kind === "islamic" && "About "}{datedRange(r.next)}</>;
  const link = (r: (typeof rows)[number]) => <Link href={r.href} className="font-medium text-lapis underline underline-offset-2">{r.name}</Link>;
  const many = rows.length > 1;
  const first = rows[0];

  const year = (
    <div aria-hidden className="space-y-1">
      <div className="relative h-9 text-[0.65rem] leading-4 text-foreground/70 sm:text-xs">
        {months.map((m, i) => (
          <span key={m} className="absolute top-0" style={{ left: `${at(m)}%` }}>
            {short(m)}{(m.slice(5, 7) === "01" || (i === 0 && m.slice(5, 7) !== "12")) && <span className="block font-semibold text-foreground">{m.slice(0, 4)}</span>}
          </span>
        ))}
      </div>
      <div className="relative h-5 bg-foreground/5">{lines}{now}{rows.map(mark)}</div>
    </div>
  );

  return (
    <div className="space-y-4">
      <p className="text-[0.95rem] leading-relaxed text-foreground/80">The bar is the coming year, and the black line is today. {many ? "Each colored mark is a day or a week when this story comes up." : "The colored mark is when this story comes up."}</p>
      <p aria-hidden className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {[...new Set(rows.map((r) => r.kind))].map((k) => <span key={k} className="inline-flex items-center gap-1.5"><span className="h-3 w-2 rounded-sm" style={{ background: color(k) }} />{KIND[k]}</span>)}
      </p>
      {first.next && <p>{many && "Next: "}{link(first)}<span className="sr-only">, {KIND[first.kind]}</span>, {when(first)}{first.next.who && <span className="block text-sm text-foreground/70">{first.next.who}.</span>}</p>}
      {many ? (
        <details className="group">
          <summary className="cursor-pointer list-none space-y-3 [&::-webkit-details-marker]:hidden">
            {year}
            <span className="inline-flex min-h-10 items-center gap-2 font-medium text-lapis"><ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" /><span className="group-open:hidden">Show all {rows.length} dates</span><span className="hidden group-open:inline">Show one bar only</span></span>
          </summary>
          <ol className="space-y-3 pt-2">
            {rows.map((r) => (
              <li key={r.href} className="space-y-1">
                <p className="flex flex-wrap items-baseline justify-between gap-x-4">
                  {link(r)}<span className="sr-only">, {KIND[r.kind]}, </span>
                  {r.next && <span className="text-sm">{when(r)}</span>}
                </p>
                {r.next && <div aria-hidden className="relative h-3 bg-foreground/5">{lines}{now}{mark(r)}</div>}
                {r.next?.who && <p className="text-sm text-foreground/70">{r.next.who}.</p>}
              </li>
            ))}
          </ol>
        </details>
      ) : year}
      {rows.some((r) => r.kind === "jewish" || r.kind === "islamic") && <p className="text-sm text-foreground/70">Jewish and Muslim holidays begin at sundown the evening before.{rows.some((r) => r.kind === "islamic") && " Muslim dates can move by a day, because each month begins when the new moon is seen."}</p>}
    </div>
  );
}
