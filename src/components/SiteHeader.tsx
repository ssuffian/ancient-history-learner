"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { inSection, SECTIONS } from "@/lib/torah/sections";
import { cn } from "@/lib/utils";

/** Ask the always-mounted SearchPalette (in the root layout) to open. */
function openSearch() {
  window.dispatchEvent(new Event("open-search"));
}

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="border-b border-[var(--limestone-line)] bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex max-w-6xl flex-wrap items-baseline justify-between gap-x-8 gap-y-2 px-4 py-3">
        <Link
          href="/"
          className="font-display text-xl font-semibold tracking-tight text-foreground"
        >
          Canaan Academy
        </Link>
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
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
          <button
            type="button"
            onClick={openSearch}
            className="inline-flex items-center gap-1.5 self-center rounded-full border border-[var(--limestone-line)] px-3 py-1 text-sm text-foreground/70 transition-colors hover:border-lapis/50 hover:text-foreground"
          >
            <Search className="size-3.5" aria-hidden />
            <span>Search</span>
            <kbd className="hidden font-sans text-[0.7rem] text-foreground/50 sm:inline">⌘K</kbd>
          </button>
        </div>
      </div>
    </header>
  );
}
