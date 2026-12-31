"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { inSection, SECTIONS } from "@/lib/torah/sections";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="print:hidden border-b border-[var(--limestone-line)] bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-2.5 px-4 py-3">
        <Link
          href="/"
          className="font-display text-xl font-semibold tracking-tight text-foreground"
        >
          Canaan Academy
        </Link>
        {/* Opens the quick search. Without a script it leads to the search page. */}
        <Link
          href="/search"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey) return;
            e.preventDefault();
            window.dispatchEvent(new Event("open-search"));
          }}
          className="flex min-h-11 w-full items-center gap-2.5 rounded-sm border border-foreground/50 bg-background px-3 text-foreground/75 transition-colors hover:border-foreground hover:text-foreground sm:w-96"
        >
          <Search className="size-4 shrink-0" aria-hidden />
          <span className="flex-1">Heard something? Look it up</span>
          <kbd aria-hidden className="hidden font-sans text-xs text-foreground/60 sm:inline">⌘K</kbd>
        </Link>
        <div className="w-full">
          <nav aria-label="Primary" className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm">
            {SECTIONS.map((item) => {
              const active = inSection(item, pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "pb-0.5 text-foreground/80 transition-colors hover:text-foreground",
                    active &&
                      "border-b-2 border-lapis text-foreground font-medium",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
