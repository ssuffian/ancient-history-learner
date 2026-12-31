import Link from "next/link";

const link = "underline underline-offset-2 hover:no-underline";

/** On every page: where all of it comes from. Dark in both themes, so that it is plainly the end of the page. */
export function SiteFooter() {
  return (
    <footer className="print:hidden mt-10 bg-[var(--basalt)] text-[var(--limestone)]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-baseline justify-between gap-x-10 gap-y-4 px-4 py-8">
        <Link href="/" className="font-display text-lg font-semibold tracking-tight">Canaan Academy</Link>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <Link href="/sources" className={link}>All our sources</Link>
          <Link href="/how-sure" className={link}>How sure we are</Link>
          <Link href="/tellers" className={link}>Who tells the stories</Link>
        </nav>
        <p className="max-w-3xl basis-full text-sm leading-relaxed">Most of the text on this site was written by AI. It simplifies, and it can contain mistakes. Follow the links to the sources to check what it says.</p>
      </div>
    </footer>
  );
}
