import type { Source } from "@/lib/schema";

export function SourceList({ ids, sources }: { ids: string[]; sources: Map<string, Source> }) {
  if (ids.length === 0) return null;
  return (
    <ul className="mt-1 text-xs text-zinc-500">
      {ids.map((id) => {
        const s = sources.get(id);
        return <li key={id}>{s ? (s.url ? <a className="underline" href={s.url}>{s.reference}</a> : s.reference) : id}</li>;
      })}
    </ul>
  );
}
