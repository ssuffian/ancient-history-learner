import type { ProfileSource } from "@/lib/projections/types";

export function SourceList({ sources }: { sources: ProfileSource[] }) {
  if (sources.length === 0) return null;
  return (
    <ul className="space-y-1 text-sm">
      {sources.map((s) => (
        <li key={s.id}>
          {s.url ? (
            <a className="underline underline-offset-2" href={s.url}>
              {s.reference}
            </a>
          ) : (
            s.reference
          )}
          <span className="ml-2 text-xs text-muted-foreground">{s.type}</span>
        </li>
      ))}
    </ul>
  );
}
