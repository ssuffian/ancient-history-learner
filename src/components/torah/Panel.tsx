"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

/** The window that says who, what and when. It does not cover the chart, so exploring can go on. */
export function Panel({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); if (ref.current) ref.current.scrollTop = 0; }, [title]);
  return (
    <div
      ref={ref} role="dialog" aria-label={title} tabIndex={-1}
      onKeyDown={(e) => { if (e.key === "Escape" && !document.querySelector("dialog[open]")) onClose(); }}
      className="fixed inset-x-0 bottom-0 z-40 max-h-[46svh] overflow-y-auto overscroll-contain border-t-2 border-foreground/70 bg-card text-card-foreground shadow-2xl outline-none sm:inset-x-auto sm:right-4 sm:bottom-4 sm:max-h-[min(34rem,70svh)] sm:w-[25rem] sm:rounded-md sm:border-2"
    >
      <div className="sticky top-0 z-10 flex items-start justify-between gap-3 bg-card px-4 pt-3 pb-2 sm:px-5">
        <h2 className="font-display text-2xl font-semibold leading-tight tracking-tight">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="-mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-sm text-foreground/70 hover:text-foreground"><X className="size-5" aria-hidden /></button>
      </div>
      <div className="space-y-3 px-4 pb-5 sm:px-5">{children}</div>
    </div>
  );
}
