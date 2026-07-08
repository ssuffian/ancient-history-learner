"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A basalt side panel (right edge on md+, bottom sheet on mobile). Accessible
 * dialog: labelled, focus moves in on open, Escape and the close button both
 * dismiss. Renders nothing when closed. Transitions are neutralized under
 * prefers-reduced-motion (see globals.css).
 */
export function Drawer({
  open,
  onClose,
  title,
  ariaLabel,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  ariaLabel?: string;
  children: ReactNode;
  className?: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  // Focus moves into the panel only when it OPENS. Keyed on `open` alone:
  // with `onClose` in the deps, an inline closure from the parent would
  // re-fire this on every parent re-render and yank focus from whatever
  // the user is interacting with inside the drawer.
  useEffect(() => {
    if (open) panelRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const label =
    ariaLabel ?? (typeof title === "string" ? title : undefined) ?? "Details";

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Scrim — decorative; keyboard users dismiss via Escape or the close button. */}
      <div
        aria-hidden
        onClick={onClose}
        className="absolute inset-0 bg-black/40 transition-opacity"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={cn(
          "relative flex max-h-full w-full flex-col bg-basalt text-limestone shadow-2xl outline-none transition-transform",
          // bottom sheet on mobile, right panel on md+
          "mt-auto max-h-[85vh] rounded-t-lg",
          "md:mt-0 md:h-full md:max-h-full md:w-[min(28rem,90vw)] md:rounded-none",
          className,
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
          {title ? (
            <div className="font-display text-lg font-medium text-limestone">{title}</div>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-sm p-1 text-limestone/70 transition-colors hover:bg-white/10 hover:text-limestone"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">{children}</div>
      </div>
    </div>
  );
}
