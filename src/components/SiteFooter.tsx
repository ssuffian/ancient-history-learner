import Link from "next/link";

const LINKS = [
  { href: "/after", label: "After the Torah" },
  { href: "/sources", label: "Sources" },
  { href: "/tellers", label: "The tellers" },
];

export function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-[var(--limestone-line)]">
      <nav aria-label="More" className="mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-2 px-4 py-6 text-sm">
        {LINKS.map((l) => <Link key={l.href} href={l.href} className="text-foreground/75 hover:text-foreground hover:underline">{l.label}</Link>)}
      </nav>
    </footer>
  );
}
