import Link from "next/link";
import { cn } from "@/lib/utils";

/** The two timelines: people’s lives, and the stories. */
export function TimelineTabs({ on }: { on: "people" | "stories" }) {
  return (
    <nav aria-label="Which timeline" className="flex gap-2">
      {([["people", "People", "/timeline"], ["stories", "Stories", "/timeline/stories"]] as const).map(([id, label, href]) => (
        <Link key={id} href={href} aria-current={on === id ? "page" : undefined} className={cn("inline-flex min-h-10 items-center rounded-full border px-4 font-medium", on === id ? "border-foreground bg-foreground text-background" : "border-foreground/40 hover:border-foreground")}>{label}</Link>
      ))}
    </nav>
  );
}
