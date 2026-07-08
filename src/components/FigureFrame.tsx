import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The signature "inscribed tablet": a full-bleed dark basalt surface that sits
 * on the limestone page in BOTH themes. Views drop their SVG/board into the
 * body; legends and captions render in light letters on the stone.
 */
export function FigureFrame({
  title,
  legend,
  caption,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode;
  legend?: ReactNode;
  caption?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <figure
      className={cn(
        "overflow-hidden rounded-sm bg-basalt text-limestone shadow-sm ring-1 ring-black/20",
        className,
      )}
    >
      {(title || legend) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
          {title ? (
            <div className="font-display text-lg font-medium text-limestone">{title}</div>
          ) : (
            <span />
          )}
          {legend ? (
            <div className="flex flex-wrap items-center gap-3 text-xs text-limestone/70">
              {legend}
            </div>
          ) : null}
        </div>
      )}
      <div className={cn("overflow-x-auto", bodyClassName)}>{children}</div>
      {caption ? (
        <figcaption className="border-t border-white/10 px-4 py-2.5 text-xs text-limestone/65">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
