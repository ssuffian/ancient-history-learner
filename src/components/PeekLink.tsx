"use client";

import { useState, type MouseEvent } from "react";
import { PeekDrawer } from "./PeekDrawer";

/**
 * The client half of {@link EntityLink}. Renders the resolved `<a href>` and
 * progressively enhances it: a PLAIN left-click opens the peek drawer; every
 * other activation is left to the browser so the link keeps working exactly as
 * a link should —
 *   - modified click (⌘/Ctrl/Shift/Alt) → open in new tab / background,
 *   - middle-click → never fires React `onClick` (auxclick), so it navigates,
 *   - keyboard Enter on a focused link → synthetic click with `detail === 0`,
 *     which we let through to navigate,
 *   - no JavaScript → the anchor is server-rendered, so it just navigates.
 */
export function PeekLink({ id, href, label }: { id: string; href: string; label: string }) {
  const [open, setOpen] = useState(false);

  function onClick(e: MouseEvent<HTMLAnchorElement>) {
    // Keyboard activation reports detail 0; leave it to navigate.
    if (e.detail === 0) return;
    // Non-primary button or a modified click → let the browser handle it.
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setOpen(true);
  }

  return (
    <>
      <a className="underline underline-offset-2" href={href} onClick={onClick}>
        {label}
      </a>
      <PeekDrawer id={id} href={href} open={open} onClose={() => setOpen(false)} />
    </>
  );
}
