"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark } from "lucide-react";
import { add, has, remove, type Saveable } from "@/lib/study";
import { update, useStudy } from "@/lib/study-store";
import { cn } from "@/lib/utils";

/**
 * Saves something to the study page, or takes it off again.
 * An `href` of "" is the page the reader is on, and "#step-2" is a part of it.
 */
export function SaveButton({ item, wide, className }: { item: Saveable; /** With words beside the bookmark, for the top of a page. */ wide?: boolean; className?: string }) {
  const here = (usePathname() ?? "").replace(/\.html$/, "");
  const { study, trouble } = useStudy();
  const href = item.href === "" || item.href.startsWith("#") ? here + item.href : item.href;
  const on = has(study, href);
  const press = () => {
    if (!on) return update((s) => add(s, { ...item, href }, new Date().toISOString()));
    const note = study.items.find((i) => i.href === href)?.note;
    if (note && !window.confirm(`Take “${item.title}” off your study page? Your note on it will be deleted.`)) return;
    update((s) => remove(s, href));
  };
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-x-4 gap-y-1 print:hidden", className)}>
      <button
        type="button" aria-pressed={on} onClick={press}
        aria-label={`Save to study: ${item.title}`} title={on ? "Saved to your study page" : "Save to your study page"}
        className={cn(
          "inline-flex items-center justify-center gap-2 text-sm font-medium",
          wide ? "min-h-10 rounded-sm border border-foreground/40 px-3.5 hover:border-foreground hover:bg-foreground/5" : "size-9 rounded-sm text-foreground/60 hover:text-foreground",
        )}
      >
        <Bookmark className={cn("size-[1.125rem] shrink-0", on && "fill-lapis text-lapis")} aria-hidden />
        {wide && (on ? "Saved" : "Save to study")}
      </button>
      {on && trouble === "full" && <span role="alert" className="text-sm">This browser could not keep it.</span>}
      {wide && on && <Link href="/study" className="text-sm text-lapis underline underline-offset-2">Open your study page</Link>}
    </span>
  );
}
