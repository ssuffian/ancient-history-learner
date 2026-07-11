"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const NAV: { href: string; label: string }[] = [
  { href: "/stories", label: "Stories" },
  { href: "/timeline", label: "Timeline" },
  { href: "/map", label: "Map" },
  { href: "/web", label: "Web" },
  { href: "/#browse", label: "Browse" },
  { href: "/sources", label: "Sources" },
];

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="border-b border-[var(--limestone-line)] bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex max-w-6xl flex-wrap items-baseline justify-between gap-x-8 gap-y-2 px-4 py-3">
        <Link
          href="/"
          className="font-display text-xl font-semibold tracking-tight text-foreground"
        >
          Ancient Israel
        </Link>
        <nav aria-label="Primary" className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm">
          {NAV.map((item) => {
            const active =
              item.href === "/#browse"
                ? false
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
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
    </header>
  );
}
