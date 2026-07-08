import type { EntityType } from "@/lib/schema";
import { ROUTE } from "@/components/EntityLink";

/**
 * One cast member of a story: the entity name (linked to its profile by type),
 * this person's italic story-`role`, and their entity `tagline` when present.
 * The row of these answers "how does this figure relate to the people in the
 * famous stories?" in a single glance. When the type is unresolved the name is
 * plain text — never a dead anchor.
 */
export function CastCard({
  entityId,
  name,
  type,
  role,
  tagline,
}: {
  entityId: string;
  name: string;
  type: string;
  role: string;
  tagline?: string;
}) {
  const route = ROUTE[type as EntityType];
  return (
    <div className="w-full rounded-sm border border-[var(--limestone-line)] bg-background/40 px-4 py-3 sm:w-64">
      {route ? (
        <a
          href={`/${route}/${entityId}`}
          className="font-display text-lg font-medium leading-tight text-foreground underline decoration-transparent underline-offset-2 transition-colors hover:text-lapis hover:decoration-current"
        >
          {name}
        </a>
      ) : (
        <span className="font-display text-lg font-medium leading-tight text-foreground">
          {name}
        </span>
      )}
      <p className="mt-1 font-prose text-sm italic leading-snug text-foreground/75">
        <em>{role}</em>
      </p>
      {tagline && (
        <p className="mt-1 font-prose text-xs leading-snug text-foreground/55">{tagline}</p>
      )}
    </div>
  );
}
