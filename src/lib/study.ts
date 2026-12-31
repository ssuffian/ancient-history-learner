/** What a reader keeps: saved things, in groups, with notes. It lives in this browser only. */
export interface StudyItem {
  /** Its address on this site. No two saved things share one. */
  href: string;
  /** What it is, in a word: "Story", "Card", "Step". */
  kind: string;
  title: string;
  /** The page it is part of: "The Flood". */
  from?: string;
  /** The words as they were when it was saved. An empty line starts a new paragraph. */
  text?: string;
  sources?: string[];
  note: string;
  /** The id of its group. */
  group?: string;
  saved: string;
}
export interface StudyGroup { id: string; name: string; note: string }
export interface Study { title: string; groups: StudyGroup[]; items: StudyItem[] }
export type Saveable = Omit<StudyItem, "note" | "group" | "saved">;

const APP = "canaan-academy-study";
export const EMPTY: Study = { title: "", groups: [], items: [] };

const str = (x: unknown) => (typeof x === "string" ? x : undefined);
const rec = (x: unknown) => (typeof x === "object" && x !== null ? (x as Record<string, unknown>) : undefined);
/** Only addresses on this site: a file from somewhere else must not bring in a link to another place, or a script. */
const ours = (href: string) => /^\/(?![/\\])/.test(href) && !/[\u0000-\u001f\\]/.test(href);

/** Reads what was stored or exported, and drops what does not belong. Undefined: this is not a study. */
export function parseStudy(raw: string): Study | undefined {
  let top: Record<string, unknown> | undefined;
  try { top = rec(JSON.parse(raw)); } catch { return undefined; }
  if (!top || top.app !== APP || top.version !== 1 || !Array.isArray(top.groups) || !Array.isArray(top.items)) return undefined;
  const groups = new Map<string, StudyGroup>();
  for (const g of top.groups.map(rec)) {
    const id = str(g?.id);
    if (id && !groups.has(id)) groups.set(id, { id, name: str(g!.name) ?? "", note: str(g!.note) ?? "" });
  }
  const items = new Map<string, StudyItem>();
  for (const i of top.items.map(rec)) {
    const href = str(i?.href), title = str(i?.title);
    if (!i || !href || !title || !ours(href) || items.has(href)) continue;
    const group = str(i.group);
    items.set(href, {
      href, title, kind: str(i.kind) ?? "", from: str(i.from), text: str(i.text),
      sources: Array.isArray(i.sources) ? i.sources.filter((s) => typeof s === "string") : undefined,
      note: str(i.note) ?? "", group: group && groups.has(group) ? group : undefined, saved: str(i.saved) ?? "",
    });
  }
  return { title: str(top.title) ?? "", groups: [...groups.values()], items: [...items.values()] };
}
export const writeStudy = (s: Study) => JSON.stringify({ app: APP, version: 1, ...s }, null, 1);

export const has = (s: Study, href: string) => s.items.some((i) => i.href === href);
export const add = (s: Study, item: Saveable, now: string): Study => (has(s, item.href) ? s : { ...s, items: [...s.items, { ...item, note: "", saved: now }] });
export const remove = (s: Study, href: string): Study => ({ ...s, items: s.items.filter((i) => i.href !== href) });
export const change = (s: Study, href: string, to: Partial<Pick<StudyItem, "note" | "group">>): Study => ({ ...s, items: s.items.map((i) => (i.href === href ? { ...i, ...to } : i)) });
export const addGroup = (s: Study, id: string, name: string): Study => ({ ...s, groups: [...s.groups, { id, name, note: "" }] });
export const changeGroup = (s: Study, id: string, to: Partial<Omit<StudyGroup, "id">>): Study => ({ ...s, groups: s.groups.map((g) => (g.id === id ? { ...g, ...to } : g)) });
/** What was in the group stays saved, outside any group. */
export const removeGroup = (s: Study, id: string): Study => ({ ...s, groups: s.groups.filter((g) => g.id !== id), items: s.items.map((i) => (i.group === id ? { ...i, group: undefined } : i)) });

/** Swaps something with its neighbor inside the same group. */
export function move(s: Study, href: string, by: 1 | -1): Study {
  const at = s.items.findIndex((i) => i.href === href);
  if (at < 0) return s;
  let to = at + by;
  while (s.items[to] && s.items[to].group !== s.items[at].group) to += by;
  if (!s.items[to]) return s;
  const items = [...s.items];
  [items[at], items[to]] = [items[to], items[at]];
  return { ...s, items };
}

const both = (a: string, b: string) => (!b || a.includes(b) ? a : !a || b.includes(a) ? b : `${a}\n\n${b}`);
/** Adds a study from a file to this one. Nothing already here is lost: where both have a note, both are kept. */
export function merge(mine: Study, file: Study): Study {
  const groups = [...mine.groups];
  const now = new Map<string, string>();
  for (const g of file.groups) {
    const i = groups.findIndex((x) => x.id === g.id || (x.name !== "" && x.name === g.name));
    if (i < 0) groups.push(g);
    else groups[i] = { ...groups[i], note: both(groups[i].note, g.note) };
    now.set(g.id, i < 0 ? g.id : groups[i].id);
  }
  const items = [...mine.items];
  for (const f of file.items) {
    const group = f.group && now.get(f.group);
    const i = items.findIndex((x) => x.href === f.href);
    if (i < 0) items.push({ ...f, group });
    else items[i] = { ...items[i], note: both(items[i].note, f.note), group: items[i].group ?? group };
  }
  return { title: mine.title || file.title, groups, items };
}

/** The groups in order, then what is in none. */
export const byGroup = (s: Study): { group?: StudyGroup; items: StudyItem[] }[] => [
  ...s.groups.map((group) => ({ group, items: s.items.filter((i) => i.group === group.id) })),
  { items: s.items.filter((i) => !i.group) },
];
