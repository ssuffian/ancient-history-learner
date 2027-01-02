"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Search } from "lucide-react";
import type { Entry } from "@/lib/find/types";
import { cn } from "@/lib/utils";
import { Answer, Results } from "./find/SearchPage";
import { useAnswers, useEntries } from "./find/use-find";

const searchFor = (q: string) => `/search?q=${encodeURIComponent(q)}`;

function isTypingTarget(el: EventTarget | null): boolean {
  return el instanceof HTMLElement && (["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || el.isContentEditable);
}

/**
 * The quick search box, mounted once in the root layout. It opens on ⌘K or Ctrl-K,
 * on "/" outside a field, and on a window `open-search` event from the header.
 * Everything can be read here, over the page the reader is on. Only a link inside an answer leaves it.
 */
export function SearchPalette({ entries: given }: { entries?: Entry[] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  /** The id of the answer being read, or "all" for every answer. Without it, the list of matches shows. */
  const [view, setView] = useState<string>();
  const body = useRef<HTMLDivElement>(null);
  const from = useRef<HTMLElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const { data, failed } = useEntries(open && !given);
  const entries = given ?? data;

  const q = query.trim();
  const result = useAnswers(entries, q, 7);
  const rows = useMemo(() => [
    ...(result?.hits ?? []).map(({ entry: e }) => ({ key: e.id, name: e.name, kind: e.kind, text: e.text })),
    ...(q ? [{ key: "all", name: `See everything for “${q}”`, kind: "", text: undefined }] : []),
  ], [result, q]);
  const at = Math.min(active, Math.max(0, rows.length - 1));

  const show = useCallback(() => {
    from.current = document.activeElement as HTMLElement | null;
    setQuery(""); setActive(0); setView(undefined); setOpen(true);
  }, []);
  const close = useCallback(() => { setOpen(false); from.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => { if (view) { body.current?.focus({ preventScroll: true }); if (body.current) body.current.scrollTop = 0; } }, [view]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // A source that is open on top closes first.
      if (document.querySelector("dialog[open]")) return;
      const k = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k";
      if (!open && (k || (e.key === "/" && !isTypingTarget(e.target)))) { e.preventDefault(); show(); }
      else if (open && (e.key === "Escape" || k)) { e.preventDefault(); close(); }
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("open-search", show);
    return () => { document.removeEventListener("keydown", onKey); window.removeEventListener("open-search", show); };
  }, [open, show, close]);

  if (!open) return null;
  const entry = entries?.find((e) => e.id === view);
  const back = () => { setView(undefined); panel.current?.querySelector("input")?.focus(); };
  /** A plain click on a link to another page closes the window. */
  const leave = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest("a");
    if (a && !a.target && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) setOpen(false);
  };
  const onInput = (e: React.KeyboardEvent) => {
    if (rows.length === 0 || view) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((at + 1) % rows.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((at - 1 + rows.length) % rows.length); }
    else if (e.key === "Enter") { e.preventDefault(); setView(rows[at].key); }
  };
  const trap = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || document.querySelector("dialog[open]")) return;
    const all = [...(panel.current?.querySelectorAll<HTMLElement>("input, button, a[href]") ?? [])];
    const end = e.shiftKey ? all[0] : all.at(-1);
    if (document.activeElement === end) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0])?.focus(); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[8vh] sm:pt-[14vh]">
      <div aria-hidden onClick={close} className="absolute inset-0 bg-black/40" />
      <div ref={panel} role="dialog" aria-modal="true" aria-label="Search" onKeyDown={trap} className="relative flex max-h-[75vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-[var(--limestone-line)] bg-background text-foreground shadow-2xl">
        <div className="flex items-center gap-3 border-b border-[var(--limestone-line)] px-4 py-3">
          <Search className="size-4 shrink-0 text-foreground/60" aria-hidden />
          <input
            role="combobox" aria-expanded={rows.length > 0 && !view} aria-controls="search-results" aria-autocomplete="list" aria-label="What did you hear?"
            aria-activedescendant={rows.length > 0 && !view ? `hit-${at}` : undefined}
            type="text" value={query} autoFocus autoComplete="off" spellCheck={false} maxLength={200}
            onChange={(e) => { setQuery(e.target.value); setActive(0); setView(undefined); }} onKeyDown={onInput}
            placeholder="A name, a story, a saying…"
            className="w-full bg-transparent text-lg outline-none placeholder:text-foreground/55"
          />
          <button type="button" onClick={close} className="shrink-0 text-sm text-foreground/70 hover:text-foreground">Close</button>
        </div>
        {view && entries ? (
          <div ref={body} tabIndex={-1} onClick={leave} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 outline-none sm:px-6">
            <button type="button" onClick={back} className="mt-3 inline-flex min-h-9 items-center gap-1 text-sm text-lapis hover:underline"><ChevronLeft className="size-4" aria-hidden />Back to the list</button>
            {entry ? (
              <>
                <ul><Answer entry={entry} top /></ul>
                {entry.href && <p className="border-t border-[var(--limestone-line)] pt-4"><Link href={entry.href} className="text-lapis underline underline-offset-2">Open the full page: {entry.name}</Link></p>}
              </>
            ) : (
              <div className="space-y-6 pt-3">
                <Results entries={entries} q={q} />
                <p className="border-t border-[var(--limestone-line)] pt-4 text-sm"><Link href={searchFor(q)} className="text-lapis underline underline-offset-2">Open these answers as a page of their own</Link></p>
              </div>
            )}
          </div>
        ) : (
          <>
          {!q && <p className="px-4 py-5 text-foreground/75">Heard something and not sure what it is? Type it in, however you think it is spelled. You can also ask a question in your own words.</p>}
          {q && !entries && <p role="status" className="px-4 pt-4 text-foreground/75">{failed ? "The answers could not be loaded." : "Loading…"}</p>}
          {result?.guess && result.hits[0] && <p className="px-4 pt-3 text-sm text-foreground/75">Nothing is called “{q}”. This is for {result.hits[0].entry.name}.</p>}
          {result?.close && result.hits.length > 0 && <p className="px-4 pt-3 text-sm text-foreground/75">These pages come closest to what you asked.</p>}
          {result && !result.waiting && result.hits.length === 0 && <p className="px-4 pt-4 text-foreground/80">No answer for “{q}” yet. It may still come up inside a story.</p>}
          <div id="search-results" role="listbox" aria-label="Results" className="min-h-0 flex-1 overflow-y-auto py-1">
            {rows.map((r, i) => (
              <button key={r.key} id={`hit-${i}`} type="button" role="option" aria-selected={i === at} onMouseMove={() => setActive(i)} onClick={() => setView(r.key)} className={cn("block w-full px-4 py-2.5 text-left", i === at && "bg-lapis/10")}>
                <span className="flex flex-wrap items-baseline gap-x-3">
                  <span className={cn("font-medium", r.key === "all" ? "text-lapis" : "font-display text-lg leading-tight")}>{r.name}</span>
                  {r.kind && <span className="text-xs text-foreground/70">{r.kind}</span>}
                </span>
                {r.text && <span className={cn("text-sm leading-relaxed text-foreground/80", i === 0 ? "line-clamp-6" : "line-clamp-1")}>{r.text}</span>}
              </button>
            ))}
          </div>
          </>
        )}
      </div>
    </div>
  );
}
