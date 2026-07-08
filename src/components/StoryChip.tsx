import Link from "next/link";
import { cn } from "@/lib/utils";

/** A small bronze-tinted chip linking to a story. */
export function StoryChip({
  id,
  title,
  className,
}: {
  id: string;
  title: string;
  className?: string;
}) {
  return (
    <Link
      href={`/stories/${id}`}
      className={cn(
        "inline-flex items-center rounded-full border border-bronze/30 bg-bronze/10 px-2.5 py-0.5",
        "text-xs font-medium text-bronze transition-colors hover:bg-bronze/20",
        className,
      )}
    >
      {title}
    </Link>
  );
}
