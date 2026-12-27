"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { runSearch, type SearchDoc, type SearchDocType } from "@/lib/search";
import { cn } from "@/lib/utils";

/** How many suggestions the empty-query zero-state offers. */
const ZERO_STATE_COUNT = 8;

/** Display order + human label for each type group in the results. */
const TYPE_GROUPS: { type: SearchDocType; label: string }[] = [
  { type: "person", label: "People" },
  { type: "deity", label: "Deities" },
  { type: "people", label: "Peoples" },
  { type: "place", label: "Places" },
  { type: "event", label: "Events" },
  { type: "story", label: "Stories" },
  { type: "era", label: "Periods" },
  { type: "question", label: "Questions" },
];

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  return (
    tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable
  );
}

/**
 * The site-wide command palette. Mounted once in the root layout with a
 * server-built index; it renders nothing until opened. Opens on ⌘K / Ctrl-K,
 * on "/" (unless focus is in a field), and on a window `open-search` event (the
 * channel the header's Search button uses). A focus-trapped `role="dialog"`,
 * arrow keys move the highlight, Enter navigates, Escape closes.
 */
export function SearchPalette({ docs }: { docs: SearchDoc[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);

  // Zero-state: the highest-importance docs, precomputed once.
  const zeroState = useMemo(
    () =>
      [...docs]
        .sort((a, b) => b.importance - a.importance || a.name.localeCompare(b.name))
        .slice(0, ZERO_STATE_COUNT),
    [docs],
  );

  const trimmed = query.trim();
  const search = useMemo(
    () => (trimmed ? runSearch(docs, trimmed) : null),
    [trimmed, docs],
  );

  // Type-group a doc list in display order. For an ACTIVE query the groups are
  // reordered by their best (earliest-ranked) hit, so the top overall result
  // leads rather than always deferring to the People group — otherwise an exact
  // name match in a later group (e.g. the deity "Baal") gets buried under
  // aka-substring people matches. The zero-state keeps the fixed taxonomy order.
  const groupByType = useCallback(
    (list: SearchDoc[], reorder: boolean) => {
      const built = TYPE_GROUPS.map((g) => ({
        key: g.type as string,
        eyebrow: g.label,
        concept: false,
        items: list.filter((r) => r.type === g.type),
      })).filter((g) => g.items.length > 0);
      if (!reorder) return built;
      return built.sort(
        (a, b) => list.indexOf(a.items[0]) - list.indexOf(b.items[0]),
      );
    },
    [],
  );

  // A section is one labelled block in the palette. Concept + did-you-mean hits
  // carry a distinct eyebrow; literal + zero-state hits reuse the type labels.
  // `sections` is the render order; `flat` mirrors it for stable keyboard nav.
  const { sections, leadNote } = useMemo((): {
    sections: { key: string; eyebrow: string; concept: boolean; items: SearchDoc[] }[];
    leadNote?: string;
  } => {
    if (!search) {
      // Blank query: highest-importance docs, fixed taxonomy order.
      return { sections: groupByType(zeroState, false) };
    }
    const secs: { key: string; eyebrow: string; concept: boolean; items: SearchDoc[] }[] = [];
    const conceptIds = new Set<string>();
    if (search.concept && search.concept.docs.length > 0) {
      for (const d of search.concept.docs) conceptIds.add(d.id);
      secs.push({
        key: "concept",
        eyebrow: `Concept · ${search.concept.term} → ${search.concept.note}`,
        concept: true,
        items: search.concept.docs,
      });
    }
    // Drop any literal hit already shown in the concept block so a doc never
    // renders (or takes a nav slot) twice.
    secs.push(...groupByType(search.results.filter((d) => !conceptIds.has(d.id)), true));
    if (search.results.length === 0 && !search.concept) {
      if (search.didYouMean && search.didYouMean.docs.length > 0) {
        const { term, note } = search.didYouMean;
        secs.push({
          key: "did-you-mean",
          eyebrow: `Did you mean — ${term}${note ? ` (${note})` : ""}`,
          concept: true,
          items: search.didYouMean.docs,
        });
      } else if (search.suggestions.length > 0) {
        secs.push({
          key: "suggestions",
          eyebrow: "Closest matches",
          concept: false,
          items: search.suggestions,
        });
        return { sections: secs, leadNote: `Nothing matches “${trimmed}”. Did you mean:` };
      }
    }
    return { sections: secs };
  }, [search, zeroState, groupByType, trimmed]);

  const flat = useMemo(() => sections.flatMap((s) => s.items), [sections]);

  const close = useCallback(() => setOpen(false), []);

  // Every open path resets to a fresh palette (blank query, first result
  // highlighted). The input focuses itself via autoFocus on mount.
  const openPalette = useCallback(() => {
    setQuery("");
    setActive(0);
    setOpen(true);
  }, []);

  // The highlight is clamped at render time, so shrinking result sets never
  // strand it out of range (no state sync needed).
  const activeIdx = flat.length === 0 ? 0 : Math.min(active, flat.length - 1);

  // Global open/close shortcuts + the header button's event channel.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const isK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k";
      if (!open) {
        if (isK || (e.key === "/" && !isTypingTarget(e.target))) {
          e.preventDefault();
          openPalette();
        }
      } else if (e.key === "Escape" || isK) {
        e.preventDefault();
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("open-search", openPalette);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("open-search", openPalette);
    };
  }, [open, openPalette]);

  const go = useCallback(
    (href: string) => {
      setOpen(false);
      router.push(href);
    },
    [router],
  );

  if (!open) return null;

  const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (flat.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((activeIdx + 1) % flat.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((activeIdx - 1 + flat.length) % flat.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const hit = flat[activeIdx];
      if (hit) go(hit.href);
    }
  };

  // Minimal focus trap: keep Tab within the panel.
  const onPanelKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab") return;
    const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
      'button, [href], input, [tabindex]:not([tabindex="-1"])',
    );
    if (!focusable || focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[10vh] sm:pt-[14vh]">
      <div
        aria-hidden
        onClick={close}
        className="absolute inset-0 bg-black/40 transition-opacity"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        onKeyDown={onPanelKeyDown}
        className={cn(
          "relative flex max-h-[70vh] w-full max-w-xl flex-col overflow-hidden rounded-lg",
          "border border-[var(--limestone-line)] bg-background text-foreground shadow-2xl outline-none",
        )}
      >
        <div className="flex items-center gap-3 border-b border-[var(--limestone-line)] px-4 py-3">
          <Search className="size-4 shrink-0 text-foreground/50" aria-hidden />
          <input
            role="combobox"
            aria-expanded="true"
            aria-controls="search-results"
            aria-autocomplete="list"
            type="text"
            value={query}
            autoFocus
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0); // a new query re-anchors the highlight to the top hit
            }}
            onKeyDown={onInputKeyDown}
            placeholder="Search people, places, events, stories…"
            className="w-full bg-transparent font-prose text-lg outline-none placeholder:text-foreground/40"
          />
          <kbd className="hidden shrink-0 rounded border border-[var(--limestone-line)] px-1.5 py-0.5 text-[0.65rem] text-foreground/50 sm:inline">
            Esc
          </kbd>
        </div>

        <div id="search-results" role="listbox" aria-label="Results" className="min-h-0 flex-1 overflow-y-auto py-2">
          {flat.length === 0 ? (
            <p className="px-4 py-8 text-center font-prose italic text-foreground/60">
              Nothing matches “{trimmed}”.
            </p>
          ) : (
            <>
              {!trimmed && (
                <p className="eyebrow px-4 pb-1 pt-2">Suggestions</p>
              )}
              {leadNote && (
                <p className="px-4 pb-1 pt-2 font-prose text-sm italic text-foreground/60">
                  {leadNote}
                </p>
              )}
              {sections.map((group) => (
                <div key={group.key} className="pb-1">
                  <p
                    className={cn(
                      "eyebrow px-4 pb-1 pt-2",
                      group.concept ? "text-lapis" : "text-foreground/45",
                    )}
                  >
                    {group.eyebrow}
                  </p>
                  {group.items.map((doc) => {
                    const idx = flat.indexOf(doc);
                    const isActive = idx === activeIdx;
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        onMouseMove={() => setActive(idx)}
                        onClick={() => go(doc.href)}
                        className={cn(
                          "flex w-full flex-col items-start gap-0.5 px-4 py-2 text-left transition-colors",
                          isActive ? "bg-lapis/10" : "hover:bg-foreground/5",
                        )}
                      >
                        <span
                          className={cn(
                            "font-display text-base font-medium leading-tight",
                            isActive ? "text-lapis" : "text-foreground",
                          )}
                        >
                          {doc.name}
                        </span>
                        {doc.tagline && (
                          <span className="font-prose text-sm italic text-foreground/60">
                            {doc.tagline}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
