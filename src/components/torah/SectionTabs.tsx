import Link from "next/link";
import { SECTIONS } from "@/lib/torah/sections";
import { cn } from "@/lib/utils";

/** The tabs of the menu item that holds this page. `on` is the address of the tab that is open. */
export function SectionTabs({ on }: { on: string }) {
  const section = SECTIONS.find((s) => s.tabs?.some((t) => t.href === on))!;
  return (
    <nav aria-label={section.tabsLabel} className="flex flex-wrap gap-2">
      {section.tabs!.map(({ label, href }) => (
        <Link key={href} href={href} aria-current={on === href ? "page" : undefined} className={cn("inline-flex min-h-10 items-center rounded-full border px-4 font-medium", on === href ? "border-foreground bg-foreground text-background" : "border-foreground/40 hover:border-foreground")}>{label}</Link>
      ))}
    </nav>
  );
}
