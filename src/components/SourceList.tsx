import type { ProfileSource } from "@/lib/projections/types";

/** Compact source list: a type eyebrow, the reference, and an outbound link. */
export function SourceList({ sources }: { sources: ProfileSource[] }) {
  if (sources.length === 0) return null;
  return (
    <ul className="space-y-3">
      {sources.map((s) => (
        <li key={s.id}>
          <span className="eyebrow block text-foreground/50">{s.type}</span>
          {s.url ? (
            <a
              className="font-prose text-sm text-lapis underline underline-offset-2"
              href={s.url}
              target="_blank"
              rel="noreferrer"
            >
              {s.reference}
            </a>
          ) : (
            <span className="font-prose text-sm text-foreground">{s.reference}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
