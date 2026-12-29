"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { find } from "@/lib/find/match";
import type { Entry } from "@/lib/find/types";
import { cn } from "@/lib/utils";
import { useEntries } from "./find/use-find";

const searchFor = (q: string) => `/search?q=${encodeURIComponent(q)}`;

function isTypingTarget(el: EventTarget | null): boolean {
  return el instanceof HTMLElement && (["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || el.isContentEditable);
}

/**
 * The quick search box, mounted once in the root layout. It opens on ⌘K or Ctrl-K,
 * on "/" outside a field, and on a window `open-search` event from the header.
 * The first answer can be read here; the last row leads to the search page.
 */
export function SearchPalette({ entries: given }: { entries?: Entry[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const { data, failed } = useEntries(open && !given);
  const entries = given ?? data;

  const q = query.trim();
  const result = useMemo(() => (entries && q ? find(entries, q, 7) : undefined), [entries, q]);
  const rows = useMemo(() => [
    ...(result?.hits ?? []).map(({ entry: e }) => ({ key: e.id, name: e.name, kind: e.kind, text: e.text, href: e.href ?? searchFor(e.name) })),
    ...(q ? [{ key: "all", name: `See everything for “${q}”`, kind: "", text: undefined, href: searchFor(q) }] : []),
  ], [result, q]);
  const at = Math.min(active, Math.max(0, rows.length - 1));

  const show = useCallback(() => { setQuery(""); setActive(0); setOpen(true); }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k";
      if (!open && (k || (e.key === "/" && !isTypingTarget(e.target)))) { e.preventDefault(); show(); }
      else if (open && (e.key === "Escape" || k)) { e.preventDefault(); setOpen(false); }
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("open-search", show);
    return () => { document.removeEventListener("keydown", onKey); window.removeEventListener("open-search", show); };
  }, [open, show]);

  if (!open) return null;
  const go = (href: string) => { setOpen(false); router.push(href); };
  const onInput = (e: React.KeyboardEvent) => {
    if (rows.length === 0) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((at + 1) % rows.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((at - 1 + rows.length) % rows.length); }
    else if (e.key === "Enter") { e.preventDefault(); go(rows[at].href); }
  };
  const trap = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab") return;
    const all = [...(panel.current?.querySelectorAll<HTMLElement>("input, button") ?? [])];
    const end = e.shiftKey ? all[0] : all.at(-1);
    if (document.activeElement === end) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0])?.focus(); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[8vh] sm:pt-[14vh]">
      <div aria-hidden onClick={() => setOpen(false)} className="absolute inset-0 bg-black/40" />
      <div ref={panel} role="dialog" aria-modal="true" aria-label="Search" onKeyDown={trap} className="relative flex max-h-[75vh] w-full max-w-xl flex-col overflow-hidden rounded-lg border border-[var(--limestone-line)] bg-background text-foreground shadow-2xl">
        <div className="flex items-center gap-3 border-b border-[var(--limestone-line)] px-4 py-3">
          <Search className="size-4 shrink-0 text-foreground/60" aria-hidden />
          <input
            role="combobox" aria-expanded={rows.length > 0} aria-controls="search-results" aria-autocomplete="list" aria-label="What did you hear?"
            aria-activedescendant={rows.length > 0 ? `hit-${at}` : undefined}
            type="text" value={query} autoFocus autoComplete="off" spellCheck={false} maxLength={200}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }} onKeyDown={onInput}
            placeholder="A name, a story, a saying…"
            className="w-full bg-transparent text-lg outline-none placeholder:text-foreground/55"
          />
          <button type="button" onClick={() => setOpen(false)} className="shrink-0 text-sm text-foreground/70 hover:text-foreground">Close</button>
        </div>
        {!q && <p className="px-4 py-5 text-foreground/75">Heard something and not sure what it is? Type it in, however you think it is spelled.</p>}
        {q && !entries && <p role="status" className="px-4 pt-4 text-foreground/75">{failed ? "The answers could not be loaded." : "Loading…"}</p>}
        {result?.guess && result.hits[0] && <p className="px-4 pt-3 text-sm text-foreground/75">Nothing is called “{q}”. This is for {result.hits[0].entry.name}.</p>}
        {result && result.hits.length === 0 && <p className="px-4 pt-4 text-foreground/80">No answer for “{q}” yet. It may still come up inside a story.</p>}
        <div id="search-results" role="listbox" aria-label="Results" className="min-h-0 flex-1 overflow-y-auto py-1">
          {rows.map((r, i) => (
            <button key={r.key} id={`hit-${i}`} type="button" role="option" aria-selected={i === at} onMouseMove={() => setActive(i)} onClick={() => go(r.href)} className={cn("block w-full px-4 py-2.5 text-left", i === at && "bg-lapis/10")}>
              <span className="flex flex-wrap items-baseline gap-x-3">
                <span className={cn("font-medium", r.key === "all" ? "text-lapis" : "font-display text-lg leading-tight")}>{r.name}</span>
                {r.kind && <span className="text-xs text-foreground/70">{r.kind}</span>}
              </span>
              {r.text && <span className={cn("text-sm leading-relaxed text-foreground/80", i === 0 ? "line-clamp-6" : "line-clamp-1")}>{r.text}</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
