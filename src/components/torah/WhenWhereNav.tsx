import Link from "next/link";
import { cn } from "@/lib/utils";

/** Go from one period of history to any other. */
export function WhenWhereNav({ periods, period }: { periods: { id: string; title: string }[]; period: string }) {
  return (
    <nav aria-label="Pick a period">
      <ol className="flex flex-wrap gap-2">
        {periods.map((p) => (
          <li key={p.id}>
            <Link href={`/when-where/${p.id}`} scroll={false} aria-current={p.id === period ? "true" : undefined} className={cn("inline-flex min-h-10 items-center rounded-sm border px-3 text-sm font-medium", p.id === period ? "border-foreground bg-foreground text-background" : "border-foreground/30 bg-card hover:border-lapis")}>{p.title}</Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
