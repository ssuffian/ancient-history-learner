import { Badge } from "@/components/ui/badge";

const PROV_CLASS: Record<string, string> = {
  biblical: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200",
  "extra-biblical": "bg-sky-100 text-sky-900 dark:bg-sky-900/40 dark:text-sky-200",
  archaeology: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200",
  scholarly: "bg-violet-100 text-violet-900 dark:bg-violet-900/40 dark:text-violet-200",
  "ai-synthesis": "bg-zinc-200 text-zinc-700 italic dark:bg-zinc-800 dark:text-zinc-300",
};
const CERT_CLASS: Record<string, string> = {
  attested: "bg-emerald-600 text-white dark:bg-emerald-500",
  textual: "bg-amber-600 text-white dark:bg-amber-500",
  traditional: "bg-sky-700 text-white dark:bg-sky-500",
  debated: "bg-orange-500 text-white dark:bg-orange-500",
  unattested: "bg-zinc-500 text-white dark:bg-zinc-600",
};
const FALLBACK_CLASS = "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300";
const ASSERTED_BY_CLASS = "bg-fuchsia-100 text-fuchsia-900 dark:bg-fuchsia-900/40 dark:text-fuchsia-200";

/** Prettify an `assertedBy` token when no resolved name (e.g. scholar) is available. */
function readableAssertedBy(token: string): string {
  if (token.startsWith("tradition:")) {
    const t = token.slice("tradition:".length);
    return `${t.charAt(0).toUpperCase()}${t.slice(1)} tradition`;
  }
  if (token.startsWith("scholar:")) return token.slice("scholar:".length);
  if (token === "ai-synthesis") return "AI synthesis";
  return token;
}

export function ClaimBadge({
  provenance,
  certainty,
  assertedBy,
  assertedByName,
}: {
  provenance: string;
  certainty: string;
  assertedBy?: string;
  assertedByName?: string;
}) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <Badge className={PROV_CLASS[provenance] ?? FALLBACK_CLASS}>{provenance}</Badge>
      <Badge className={CERT_CLASS[certainty] ?? FALLBACK_CLASS}>{certainty}</Badge>
      {assertedBy && (
        <Badge className={ASSERTED_BY_CLASS}>{assertedByName ?? readableAssertedBy(assertedBy)}</Badge>
      )}
    </span>
  );
}
