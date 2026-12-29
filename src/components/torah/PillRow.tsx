"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** A row of buttons that scrolls sideways, with an arrow at each end that has more. On a wide screen it wraps instead. */
export function PillRow({ children, at }: { children: ReactNode; /** The pressed button is brought into view when this changes. */ at?: string | number }) {
  const row = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ left: false, right: false });

  const look = useCallback(() => {
    const el = row.current;
    if (!el) return;
    const [left, right] = [el.scrollLeft > 4, el.scrollLeft + el.clientWidth < el.scrollWidth - 4];
    setMore((m) => (m.left === left && m.right === right ? m : { left, right }));
  }, []);
  useEffect(() => {
    const el = row.current;
    if (!el || !window.ResizeObserver) return;
    const watch = new ResizeObserver(look);
    watch.observe(el);
    if (el.firstElementChild) watch.observe(el.firstElementChild);
    return () => watch.disconnect();
  }, [look]);
  useEffect(() => {
    const el = row.current;
    const on = el?.querySelector('[aria-pressed="true"]');
    if (!el || !on) return;
    const [a, b] = [el.getBoundingClientRect(), on.getBoundingClientRect()];
    el.scrollLeft += b.left + b.width / 2 - (a.left + a.width / 2);
  }, [at]);

  const move = (way: 1 | -1) => {
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    row.current?.scrollBy({ left: way * row.current.clientWidth * 0.7, behavior: calm ? "auto" : "smooth" });
  };
  const arrow = (way: 1 | -1, shown: boolean) => (
    <div className={cn("pointer-events-none absolute inset-y-0 z-10 flex w-16 items-center from-background from-60% to-transparent lg:hidden", way < 0 ? "left-0 justify-start bg-linear-to-r" : "right-0 justify-end bg-linear-to-l", !shown && "invisible")}>
      <button type="button" aria-label={way < 0 ? "Earlier buttons" : "More buttons"} onClick={() => move(way)} className="pointer-events-auto grid size-10 place-items-center rounded-full text-foreground">
        {way < 0 ? <ChevronLeft className="size-5" aria-hidden /> : <ChevronRight className="size-5" aria-hidden />}
      </button>
    </div>
  );

  return (
    <div className="relative -mx-4 sm:mx-0">
      {arrow(-1, more.left)}
      <div ref={row} onScroll={look} className="overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:px-0 [&::-webkit-scrollbar]:hidden">{children}</div>
      {arrow(1, more.right)}
    </div>
  );
}
