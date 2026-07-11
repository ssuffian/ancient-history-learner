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

/** A named entity as a linked card: Fraunces name, italic tagline, type eyebrow. */
export function EntityCard({
  id,
  name,
  type,
  tagline,
  className,
}: {
  id: string;
  name: string;
  type: string;
  tagline?: string;
  className?: string;
}) {
  const route = TYPE_ROUTE[type] ?? type;
  return (
    <Link
      href={`/${route}/${id}`}
      className={cn(
        "group block rounded-sm border border-[var(--limestone-line)] bg-background/40 px-4 py-3",
        "transition-colors hover:border-lapis/50 hover:bg-lapis/5",
        className,
      )}
    >
      <span className="eyebrow block">{TYPE_LABEL[type] ?? type}</span>
      <span className="mt-1 block font-display text-lg font-medium leading-tight text-foreground group-hover:text-lapis">
        {name}
      </span>
      {tagline ? (
        <span className="mt-0.5 block font-prose text-sm italic text-foreground/65">
          {tagline}
        </span>
      ) : null}
    </Link>
  );
}
