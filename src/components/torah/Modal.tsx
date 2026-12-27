"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

/** A window over the page. The browser keeps focus inside it, and Escape or a click outside closes it. */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    if (box.showModal) box.showModal();
    else box.setAttribute("open", "");
    const before = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = before; box.close?.(); };
  }, []);
  return createPortal(
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className="m-auto max-h-[88svh] w-[min(44rem,calc(100vw-1.5rem))] overflow-hidden rounded-md border border-[var(--limestone-line)] bg-background p-0 text-foreground shadow-2xl backdrop:bg-black/50"
    >
      <div className="flex max-h-[88svh] flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--limestone-line)] px-5 py-3">
          <h2 className="font-display text-xl font-semibold leading-snug">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 grid size-9 shrink-0 place-items-center rounded-sm text-foreground/70 hover:text-foreground">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
      </div>
    </dialog>,
    document.body,
  );
}
