"use client";

import { PillRow } from "./PillRow";

/** Buttons that move down the page to one period. */
export function EraJumps({ groups }: { groups: { id: string; label: string }[] }) {
  const go = (id: string) => {
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(`t-${id}`)?.scrollIntoView?.({ behavior: calm ? "auto" : "smooth", block: "start" });
  };
  return (
    <div className="space-y-1.5">
      <p id="eras" className="text-sm font-medium">Jump to a time</p>
      <PillRow><div role="group" aria-labelledby="eras" className="flex w-max gap-2 lg:w-auto lg:flex-wrap">
        {groups.map((g) => <button key={g.id} type="button" onClick={() => go(g.id)} className="min-h-10 shrink-0 rounded-full border border-foreground/40 px-3.5 text-sm font-medium hover:border-foreground">{g.label}</button>)}
      </div></PillRow>
    </div>
  );
}
