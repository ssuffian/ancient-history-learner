import Link from "next/link";

const link = "text-lapis underline underline-offset-2";

/** On every page: where all of it comes from. */
export function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-[var(--limestone-line)]">
      <nav aria-label="Footer" className="mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-2 px-4 py-6 text-sm">
        <Link href="/sources" className={link}>All our sources</Link>
        <Link href="/how-sure" className={link}>How sure we are</Link>
        <Link href="/tellers" className={link}>Who tells the stories</Link>
      </nav>
    </footer>
  );
}
