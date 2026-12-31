"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { addGroup, byGroup, change, changeGroup, merge, move, parseStudy, remove, removeGroup, writeStudy, type Study, type StudyGroup, type StudyItem } from "@/lib/study";
import { update, useStudy } from "@/lib/study-store";
import { Report } from "./Report";

const LINK = "text-lapis underline underline-offset-2";
const PILL = "min-h-10 rounded-full border border-foreground/40 px-3.5 text-sm font-medium hover:border-foreground";
const FIELD = "block w-full rounded-sm border border-foreground/30 bg-card px-3 py-2 text-base";
const SMALL = "grid size-10 place-items-center rounded-sm text-foreground/70 hover:text-foreground disabled:opacity-30";
const LINE = "border-[var(--limestone-line)]";
const things = (n: number) => `${n} ${n === 1 ? "thing" : "things"}`;

function Item({ item: i, groups, first, last, onRemove }: { item: StudyItem; groups: StudyGroup[]; first: boolean; last: boolean; onRemove: () => void }) {
  const text = i.text?.split("\n\n") ?? [];
  return (
    <li className={`space-y-3 border-t py-5 ${LINE}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-foreground/70">{[i.kind, i.from].filter(Boolean).join(" · ")}</p>
          <h3 className="font-display text-xl leading-tight font-semibold"><Link href={i.href} className="text-lapis hover:underline">{i.title}</Link></h3>
        </div>
        <div className="-mt-1 flex shrink-0">
          <button type="button" className={SMALL} disabled={first} aria-label={`Move ${i.title} up`} onClick={() => update((s) => move(s, i.href, -1))}><ArrowUp className="size-4" aria-hidden /></button>
          <button type="button" className={SMALL} disabled={last} aria-label={`Move ${i.title} down`} onClick={() => update((s) => move(s, i.href, 1))}><ArrowDown className="size-4" aria-hidden /></button>
          <button type="button" className={SMALL} aria-label={`Remove ${i.title}`} onClick={onRemove}><Trash2 className="size-4" aria-hidden /></button>
        </div>
      </div>
      {text.length > 0 && (
        text.length > 1 || text[0].length > 320
          ? <details className="max-w-2xl"><summary className="cursor-pointer text-sm font-medium">Show the text</summary><div className="space-y-2 pt-2 leading-relaxed text-foreground/85">{text.map((p, n) => <p key={n}>{p}</p>)}</div></details>
          : <p className="max-w-2xl leading-relaxed text-foreground/85">{text[0]}</p>
      )}
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
        <label className="space-y-1 text-sm font-medium"><span>Your note</span>
          <textarea aria-label={`Note on ${i.title}`} rows={1} value={i.note} placeholder="Write something to remember" onChange={(e) => update((s) => change(s, i.href, { note: e.target.value }))} className={`${FIELD} field-sizing-content min-h-11`} />
        </label>
        {groups.length > 0 && (
          <label className="space-y-1 text-sm font-medium"><span>Group</span>
            <select aria-label={`Group for ${i.title}`} value={i.group ?? ""} onChange={(e) => update((s) => change(s, i.href, { group: e.target.value || undefined }))} className={`${FIELD} h-11`}>
              <option value="">No group</option>
              {groups.map((g) => <option key={g.id} value={g.id}>{g.name || "Group with no name"}</option>)}
            </select>
          </label>
        )}
      </div>
    </li>
  );
}

/** Everything the reader saved. It is stored in this browser, and can leave it as a PDF or as a file to load again. */
export function StudyPage() {
  const { study, trouble } = useStudy();
  const [said, setSaid] = useState("");
  const [before, setBefore] = useState<{ was: Study; now: Study }>();
  const [name, setName] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const empty = study.items.length === 0 && study.groups.length === 0;

  /** For what cannot simply be typed again. It can be undone until something else changes. */
  const undoable = (what: string, act: (s: Study) => Study) => {
    let was: Study | undefined, now: Study | undefined;
    update((s) => { was = s; return (now = act(s)); });
    if (was && now) setBefore({ was, now });
    setSaid(what);
  };
  const newGroup = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    update((s) => addGroup(s, crypto.randomUUID(), name.trim()));
    setName("");
  };
  const print = () => {
    // The browser offers the page's title as the name of the PDF.
    const title = document.title;
    document.title = study.title || "My study";
    window.addEventListener("afterprint", () => { document.title = title; }, { once: true });
    window.print();
  };
  const save = () => {
    const url = URL.createObjectURL(new Blob([writeStudy(study)], { type: "application/json" }));
    const day = new Date();
    const a = Object.assign(document.createElement("a"), { href: url, download: `canaan-academy-study-${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  const load = async (f?: File) => {
    if (!f) return;
    const read = await f.text().then(parseStudy, () => undefined);
    if (file.current) file.current.value = "";
    if (!read) { setBefore(undefined); setSaid(`“${f.name}” is not a study file from this site. Nothing was changed.`); return; }
    const known = new Set(study.items.map((i) => i.href));
    const fresh = read.items.filter((i) => !known.has(i.href)).length;
    undoable(`${things(fresh)} ${fresh === 1 ? "was" : "were"} added from the file.${fresh < read.items.length ? ` ${things(read.items.length - fresh)} you already had. If the file had a different note, both notes are there now.` : ""}`, (s) => merge(s, read));
  };

  return (
    <>
      <div className="space-y-10 print:hidden">
        {trouble === "full" && <p role="alert" className="max-w-2xl border-l-4 border-bronze pl-4 leading-relaxed">This browser could not keep your last change. Its storage may be full or turned off, as it is in some private windows. Save a backup file before you close this page.</p>}
        {trouble === "unreadable" && <p role="alert" className="max-w-2xl border-l-4 border-bronze pl-4 leading-relaxed">What this browser had stored could not be read, so this page starts empty. If you have a backup file, load it below.</p>}

        <section aria-label="Save or load" className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {!empty && <button type="button" onClick={print} className={PILL}>Save as PDF</button>}
            {!empty && <button type="button" onClick={save} className={PILL}>Save a backup file</button>}
            <button type="button" onClick={() => file.current?.click()} className={PILL}>Load a backup file</button>
            <input ref={file} type="file" accept=".json,application/json" aria-label="Load a backup file" tabIndex={-1} className="sr-only" onChange={(e) => load(e.target.files?.[0])} />
          </div>
          <p className="max-w-2xl text-sm leading-relaxed text-foreground/75">What you save is stored only in this browser, on this device. If you clear the browser’s data, it is gone.{!empty && " The PDF is a report to read or share: in the window that opens, choose “Save as PDF” as the printer. The backup file is for loading everything again, here or on another device."}</p>
          <p role="status" className="empty:hidden">{said}{" "}{before && before.now === study && <button type="button" className={LINK} onClick={() => { update(() => before.was); setBefore(undefined); setSaid(""); }}>Undo</button>}</p>
        </section>

        {empty ? (
          <div className="max-w-2xl space-y-3 font-prose text-lg leading-relaxed">
            <p>You have not saved anything yet. Look for the bookmark on a story, on each step of a story, on a question, on a person, and on what you find with the search. Tap it, and it is listed here.</p>
            <p>Good places to begin are the <Link href="/stories" className={LINK}>stories</Link> and the <Link href="/questions" className={LINK}>questions</Link>.</p>
          </div>
        ) : (
          <>
            <div className="grid max-w-3xl items-end gap-4 sm:grid-cols-2">
              <label className="space-y-1 text-sm font-medium"><span>Title of the PDF</span>
                <input type="text" value={study.title} placeholder="My study" onChange={(e) => update((s) => ({ ...s, title: e.target.value }))} className={`${FIELD} h-11`} />
              </label>
              <form onSubmit={newGroup} className="flex items-end gap-2">
                <label className="min-w-0 flex-1 space-y-1 text-sm font-medium"><span>New group</span>
                  <input type="text" aria-label="Name of a new group" value={name} placeholder="Such as: Women in the stories" onChange={(e) => setName(e.target.value)} className={`${FIELD} h-11`} />
                </label>
                <button type="submit" className="h-11 shrink-0 rounded-sm bg-foreground px-4 text-sm font-medium text-background hover:opacity-90">Add group</button>
              </form>
            </div>
            {byGroup(study).map(({ group: g, items }) => (g || items.length > 0) && (
              <section key={g?.id ?? "none"} aria-label={g ? g.name || "Group with no name" : "Not in a group"} className="max-w-3xl space-y-3">
                {g ? (
                  <>
                    <div className="flex items-center gap-2">
                      <h2 className="min-w-0 flex-1"><input type="text" aria-label="Name of this group" value={g.name} onChange={(e) => update((s) => changeGroup(s, g.id, { name: e.target.value }))} className="w-full rounded-sm border border-transparent bg-transparent py-1 font-display text-2xl font-semibold tracking-tight hover:border-foreground/30 focus:border-foreground/30 focus:px-2" /></h2>
                      <button type="button" className={`${LINK} min-h-10 shrink-0 text-sm`} onClick={() => undoable(`The group “${g.name}” was deleted. What was in it is still saved, below.`, (s) => removeGroup(s, g.id))}>Delete group</button>
                    </div>
                    <textarea aria-label={`Note on the group ${g.name}`} rows={1} value={g.note} placeholder="A note on the whole group" onChange={(e) => update((s) => changeGroup(s, g.id, { note: e.target.value }))} className={`${FIELD} field-sizing-content min-h-11`} />
                  </>
                ) : study.groups.length > 0 && <h2 className="font-display text-2xl font-semibold tracking-tight">Not in a group</h2>}
                {items.length === 0 && <p className="text-foreground/75">Nothing here yet. To add something, choose this group beside it.</p>}
                <ul>{items.map((i, n) => <Item key={i.href} item={i} groups={study.groups} first={n === 0} last={n === items.length - 1} onRemove={() => undoable(`“${i.title}” was removed.`, (s) => remove(s, i.href))} />)}</ul>
              </section>
            ))}
          </>
        )}
      </div>
      {!empty && <Report study={study} />}
    </>
  );
}
