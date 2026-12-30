import type { Word } from "../torah/schema";
import { plain } from "./match";
import type { Entry } from "./types";

/** Pages about one person, people, place, god or holiday. */
const OWN = /^\/(holidays|people|peoples|places|deities)\/[^/#]+$/;

/** Gives each glossary word the page to read next: the one it names, or else the page with the word's own name. */
export function withPages(words: Word[], entries: Entry[]): Word[] {
  return words.map((w) => {
    if (w.page) {
      const name = w.page === "/authors" ? "Who wrote the Torah"
        : (entries.find((e) => e.href === w.page) ?? entries.find((e) => e.more?.some((m) => m.href === w.page)))?.name;
      if (!name) throw new Error(`glossary.yaml: "${w.term}" points to ${w.page}, which is not a page we know`);
      const label = w.page.startsWith("/stories/") ? `the story “${name}”` : name;
      return { ...w, more: { label, href: w.page } };
    }
    const own = entries.find((e) => plain(e.name) === plain(w.term) && e.href && OWN.test(e.href));
    return own ? { ...w, more: { label: own.name, href: own.href! } } : w;
  });
}
