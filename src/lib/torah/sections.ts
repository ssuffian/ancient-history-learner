export interface Section { label: string; href: string; tabs?: { label: string; href: string }[]; tabsLabel?: string; also?: string[] }

/** The menu, and the tabs inside each item. `also`: addresses that belong to the item without a tab. */
export const SECTIONS: Section[] = [
  { label: "Stories", href: "/stories" },
  { label: "Timeline", href: "/timeline", tabsLabel: "Which timeline", also: ["/tree"], tabs: [
    { label: "People", href: "/timeline" }, { label: "Stories", href: "/timeline/stories" },
    { label: "Periods", href: "/when-where" }, { label: "Who tells it", href: "/timeline/tellings" },
  ] },
  { label: "Places", href: "/places", tabsLabel: "Map or neighbors", tabs: [{ label: "Map", href: "/places" }, { label: "Neighbors", href: "/neighbors" }] },
  { label: "Calendar", href: "/calendar", also: ["/holidays"] },
  { label: "Teachers and followers", href: "/rabbis", tabsLabel: "Teachers of each religion, and its branches", tabs: [
    { label: "Rabbis", href: "/rabbis" }, { label: "Followers of Jesus", href: "/followers" }, { label: "Muhammad’s companions", href: "/companions" }, { label: "Branches", href: "/branches" },
  ] },
  { label: "Rules and customs", href: "/customs" },
  { label: "Questions", href: "/questions" },
  { label: "Glossary", href: "/glossary", tabsLabel: "Words, names, tellers or authors", also: ["/josephus"], tabs: [
    { label: "Words", href: "/glossary" }, { label: "Names", href: "/names" }, { label: "Who tells the stories", href: "/tellers" }, { label: "Who wrote the Torah", href: "/authors" },
  ] },
  { label: "Study", href: "/study" },
];

const under = (path: string, href: string) => path === href || path.startsWith(`${href}/`);
/** Is this address part of the menu item? */
export const inSection = (s: Section, path: string) => [s.href, ...(s.tabs ?? []).map((t) => t.href), ...(s.also ?? [])].some((href) => under(path, href));
