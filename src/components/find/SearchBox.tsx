import { Search } from "lucide-react";

/** A search box that works before any script has loaded. */
export function SearchBox() {
  return (
    <form action="/search" role="search" className="flex max-w-xl items-stretch gap-2">
      <label className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-sm border border-foreground/50 bg-background px-3 focus-within:border-foreground">
        <Search className="size-5 shrink-0 text-foreground/60" aria-hidden />
        <span className="sr-only">What did you hear?</span>
        <input name="q" type="search" required autoComplete="off" placeholder="Nephilim, split the baby, Purim…" className="w-full min-w-0 bg-transparent py-2 text-lg outline-none placeholder:text-foreground/55" />
      </label>
      <button type="submit" className="min-h-12 rounded-sm border border-foreground/50 px-4 font-medium hover:border-foreground">Look it up</button>
    </form>
  );
}
