import Link from "next/link";
import { cn } from "@/lib/utils";

const TYPE_ROUTE: Record<string, string> = {
  person: "people",
  people: "peoples",
  place: "places",
  event: "events",
  deity: "deities",
};

const TYPE_LABEL: Record<string, string> = {
  person: "Person",
  people: "People",
  place: "Place",
  event: "Event",
  deity: "Deity",
};

/**
 * A named entity as a linked card: Fraunces name, italic tagline, type eyebrow.
 *
 * `featured` gives the card extra visual weight — larger display name and
 * roomier padding — used to lift the most important members to the top of a
 * ranked cast grid.
 */
export function EntityCard({
  id,
  name,
  type,
  tagline,
  featured = false,
  className,
}: {
  id: string;
  name: string;
  type: string;
  tagline?: string;
  featured?: boolean;
  className?: string;
}) {
  const route = TYPE_ROUTE[type] ?? type;
  return (
    <Link
      href={`/${route}/${id}`}
      data-featured={featured ? "true" : undefined}
      className={cn(
        "group block rounded-sm border border-[var(--limestone-line)] bg-background/40 transition-colors hover:border-lapis/50 hover:bg-lapis/5",
        featured ? "px-5 py-4" : "px-4 py-3",
        className,
      )}
    >
      <span className="eyebrow block">{TYPE_LABEL[type] ?? type}</span>
      <span
        className={cn(
          "mt-1 block font-display font-medium leading-tight text-foreground group-hover:text-lapis",
          featured ? "text-2xl" : "text-lg",
        )}
      >
        {name}
      </span>
      {tagline ? (
        <span
          className={cn(
            "mt-0.5 block font-prose italic text-foreground/65",
            featured ? "text-base" : "text-sm",
          )}
        >
          {tagline}
        </span>
      ) : null}
    </Link>
  );
}
