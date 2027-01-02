"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, X } from "lucide-react";
import { inSection, SECTIONS } from "@/lib/torah/sections";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const pathname = usePathname();
  /** On a phone the menu stays closed until it is asked for. */
  const [open, setOpen] = useState(false);

  return (
    <header className="print:hidden border-b border-[var(--limestone-line)] bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-2.5 px-4 py-3">
        <Link
          href="/"
          className="font-display text-xl font-semibold tracking-tight text-foreground"
        >
          Canaan Academy
        </Link>
        <button type="button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)} className="-mr-2 inline-flex min-h-11 items-center gap-2 px-2 font-medium md:hidden">
          {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}Menu
        </button>
        {/* Opens the quick search. Without a script it leads to the search page. */}
        <Link
          href="/search"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey) return;
            e.preventDefault();
            window.dispatchEvent(new Event("open-search"));
          }}
          className="flex min-h-11 w-full items-center gap-2.5 rounded-sm border border-foreground/50 bg-background px-3 text-foreground/75 transition-colors hover:border-foreground hover:text-foreground md:w-96"
        >
          <Search className="size-4 shrink-0" aria-hidden />
          <span className="flex-1">Heard something? Look it up</span>
          <kbd aria-hidden className="hidden font-sans text-xs text-foreground/60 sm:inline">⌘K</kbd>
        </Link>
        <div id="menu" className={cn("w-full md:block", !open && "hidden")}>
          <nav aria-label="Primary" className="flex flex-col divide-y divide-[var(--limestone-line)] md:flex-row md:flex-wrap md:items-baseline md:gap-x-5 md:gap-y-1 md:divide-y-0 md:text-sm">
            {SECTIONS.map((item) => {
              const active = inSection(item, pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "py-3 text-foreground/80 transition-colors hover:text-foreground md:pt-0 md:pb-0.5",
                    active &&
                      "font-medium text-foreground max-md:border-l-4 max-md:border-l-lapis max-md:pl-3 md:border-b-2 md:border-lapis",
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
