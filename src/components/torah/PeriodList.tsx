import Link from "next/link";
import { years } from "@/lib/torah/line";

/** Every period of history, oldest first. */
export function PeriodList({ periods }: { periods: { id: string; title: string; hook: string; from: number; to: number }[] }) {
  return (
    <ol className="max-w-4xl divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
      {periods.map((p) => (
        <li key={p.id} className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
          <span className="tabular-nums text-foreground/75">{years(p.from, p.to)}</span>
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold"><Link href={`/when-where/${p.id}`} className="text-lapis hover:underline">{p.title}</Link></h2>
            <p className="leading-relaxed">{p.hook}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
