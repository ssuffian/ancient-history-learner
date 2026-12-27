import { Fragment } from "react";
import Link from "next/link";
import type { EraRef } from "@/lib/projections/types";
import { cn } from "@/lib/utils";

/** One breadcrumb: a label, optionally linked. The last crumb (current page)
 *  carries no href. */
export interface Crumb {
  label: string;
  href?: string;
}

/**
 * A small, plain breadcrumb trail at the top of a page — real links back up the
 * hierarchy (Home › Eras › <Era> › <Entity>). The final crumb is the current
 * page and is not a link. Renders nothing for an empty trail.
 */
export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  if (items.length === 0) return null;
  return (
    <nav aria-label="Breadcrumb" className={cn("mb-6", className)}>
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 font-prose text-sm text-foreground/50">
        {items.map((c, i) => {
          const last = i === items.length - 1;
          return (
            <Fragment key={`${c.label}-${i}`}>
              <li>
                {c.href && !last ? (
                  <Link href={c.href} className="transition-colors hover:text-foreground">
                    {c.label}
                  </Link>
                ) : (
                  <span className={last ? "text-foreground/75" : undefined} aria-current={last ? "page" : undefined}>
                    {c.label}
                  </span>
                )}
              </li>
              {!last && (
                <li aria-hidden className="text-foreground/30">
                  ›
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

/**
 * Trail for an entity profile: `Home › Eras › <primary era> › <name>`, or
 * `Home › Browse › <name>` when the entity belongs to no era. `primaryEra` is
 * the entity's primary membership (lowest era `order`), e.g. `profile.eras[0]`.
 */
export function entityCrumbs(name: string, primaryEra?: EraRef): Crumb[] {
  if (primaryEra) {
    return [
      { label: "Home", href: "/" },
      { label: "After the Torah", href: "/after" },
      { label: primaryEra.title, href: `/eras/${primaryEra.id}` },
      { label: name },
    ];
  }
  return [
    { label: "Home", href: "/" },
    { label: "After the Torah", href: "/after" },
    { label: name },
  ];
}

/** Trail for a story page: `Home › Stories › <title>`. */
export function storyCrumbs(title: string): Crumb[] {
  return [
    { label: "Home", href: "/" },
    { label: "Stories", href: "/stories" },
    { label: title },
  ];
}

/** Trail for an era page: `Home › Eras › <title>`. */
export function eraCrumbs(title: string): Crumb[] {
  return [
    { label: "Home", href: "/" },
    { label: "After the Torah", href: "/after" },
    { label: title },
  ];
}
