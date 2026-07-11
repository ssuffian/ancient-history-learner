"use client";

import { useState } from "react";
import { EntityCard } from "@/components/EntityCard";
import { cn } from "@/lib/utils";

/** One browsable entity, pre-ranked by the page. */
export interface BrowseItem {
  id: string;
  name: string;
  type: string;
  tagline?: string;
}

/** A type-grouped, importance-ranked block of entities. */
export interface BrowseSection {
  type: string;
  items: BrowseItem[];
}

const TYPE_LABEL: Record<string, string> = {
  person: "People",
  people: "Peoples",
  place: "Places",
  event: "Events",
  deity: "Deities",
};

function labelFor(type: string): string {
  return TYPE_LABEL[type] ?? type;
}

/**
 * The /browse body: a row of type filter chips over an importance-ranked grid,
 * grouped by type and reusing {@link EntityCard}. Empty types never render (so
 * the Deities block appears only once deities exist). The chip filter is the
 * only client concern; every card is a plain link, so the page works without JS.
 */
export function BrowseView({ sections }: { sections: BrowseSection[] }) {
  const populated = sections.filter((s) => s.items.length > 0);
  const [active, setActive] = useState<string | null>(null);
  const shown = active ? populated.filter((s) => s.type === active) : populated;

  const total = populated.reduce((n, s) => n + s.items.length, 0);

  return (
    <div className="space-y-10">
      <div
        role="group"
        aria-label="Filter by type"
        className="flex flex-wrap items-center gap-2"
      >
        <FilterChip
          label={`All · ${total}`}
          active={active === null}
          onClick={() => setActive(null)}
        />
        {populated.map((s) => (
          <FilterChip
            key={s.type}
            label={labelFor(s.type)}
            active={active === s.type}
            onClick={() => setActive(active === s.type ? null : s.type)}
          />
        ))}
      </div>

      {shown.map((s) => (
        <section key={s.type} className="space-y-3">
          <h2 className="eyebrow">
            {labelFor(s.type)} · {s.items.length}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {s.items.map((item) => (
              <EntityCard
                key={item.id}
                id={item.id}
                name={item.name}
                type={item.type}
                tagline={item.tagline}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center rounded-full border px-3 py-1 text-sm transition-colors",
        active
          ? "border-lapis bg-lapis/10 font-medium text-lapis"
          : "border-[var(--limestone-line)] text-foreground/70 hover:bg-foreground/5",
      )}
    >
      {label}
    </button>
  );
}
