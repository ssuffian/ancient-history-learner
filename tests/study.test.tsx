// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";

vi.mock("next/navigation", () => ({ usePathname: () => "/stories/the-flood" }));

import { SaveButton } from "@/components/study/SaveButton";
import { StudyPage } from "@/components/study/StudyPage";
import { add, addGroup, change, EMPTY, merge, move, parseStudy, removeGroup, writeStudy, type Study } from "@/lib/study";
import { KEY, update } from "@/lib/study-store";

const thing = (href: string, title = href) => ({ href, title, kind: "Card", text: "One.\n\nTwo.", sources: ["Genesis 6:9"] });
const kept = () => parseStudy(localStorage.getItem(KEY)!)!;
const two = (): Study => change(addGroup(add(add(EMPTY, thing("/a", "Ark"), "2026-01-01"), thing("/b", "Babel"), "2026-01-02"), "g", "Floods"), "/a", { group: "g", note: "My note" });

// Node has a localStorage of its own, which does not work here and hides the browser's.
const box = new Map<string, string>();
const store = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { box.set(k, v); } };
beforeEach(() => { vi.stubGlobal("localStorage", store); update(() => ({ ...EMPTY })); box.clear(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe("a study", () => {
  it("is the same after it is exported and read again", () => {
    expect(parseStudy(writeStudy(two()))).toEqual(JSON.parse(JSON.stringify(two())));
  });
  it("refuses a file that is not a study", () => {
    for (const x of ["", "hello", "[]", "null", "{}", '{"app":"other","version":1,"groups":[],"items":[]}']) expect(parseStudy(x), x).toBeUndefined();
  });
  it("drops links that lead off the site", () => {
    const bad = ["javascript:alert(1)", "//evil.example", "/\\evil.example", "https://evil.example"].map((href) => ({ ...thing(href), note: "", saved: "" }));
    expect(parseStudy(writeStudy({ ...EMPTY, items: [...bad, { ...thing("/ok"), note: "", saved: "" }] }))!.items.map((i) => i.href)).toEqual(["/ok"]);
  });
  it("keeps both notes when a file is added, and changes nothing the second time", () => {
    const file = change(add(two(), thing("/c"), "2026-01-03"), "/a", { note: "Another note" });
    const once = merge(two(), file);
    expect(once.items.map((i) => i.href)).toEqual(["/a", "/b", "/c"]);
    expect(once.items[0].note).toBe("My note\n\nAnother note");
    expect(merge(once, file)).toEqual(once);
  });
  it("puts a file's group with the group of the same name", () => {
    const file = change(addGroup(add(EMPTY, thing("/c"), ""), "other", "Floods"), "/c", { group: "other" });
    const all = merge(two(), file);
    expect(all.groups).toHaveLength(1);
    expect(all.items.find((i) => i.href === "/c")!.group).toBe("g");
  });
  it("keeps what was in a group that is deleted", () => {
    expect(removeGroup(two(), "g").items.map((i) => [i.href, i.group])).toEqual([["/a", undefined], ["/b", undefined]]);
  });
  it("moves only within a group", () => {
    const s = change(add(two(), thing("/c"), ""), "/c", { group: "g" });
    expect(move(s, "/c", -1).items.map((i) => i.href)).toEqual(["/c", "/b", "/a"]);
    expect(move(s, "/b", 1)).toBe(s);
  });
});

describe("the bookmark", () => {
  it("saves a part of the page under its own address, and takes it off again", () => {
    render(<SaveButton item={thing("#step-2", "The rain")} />);
    const b = screen.getByRole("button", { name: "Save to study: The rain" });
    fireEvent.click(b);
    expect(b.getAttribute("aria-pressed")).toBe("true");
    expect(kept().items[0].href).toBe("/stories/the-flood#step-2");
    fireEvent.click(b);
    expect(kept().items).toEqual([]);
  });
  it("asks before it deletes a note", () => {
    update(() => change(add(EMPTY, thing("/x", "X"), ""), "/x", { note: "Mine" }));
    render(<SaveButton item={thing("/x", "X")} />);
    const ask = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getByRole("button"));
    expect(ask).toHaveBeenCalled();
    expect(kept().items[0].note).toBe("Mine");
  });
  it("sees what another tab saved, and does not undo it", () => {
    render(<SaveButton item={thing("/mine", "Mine")} />);
    localStorage.setItem(KEY, writeStudy(add(EMPTY, thing("/theirs"), "")));
    fireEvent.click(screen.getByRole("button"));
    expect(kept().items.map((i) => i.href)).toEqual(["/theirs", "/mine"]);
  });
});

describe("the study page", () => {
  it("says how to start when nothing is saved", () => {
    render(<StudyPage />);
    expect(screen.getByText(/You have not saved anything yet/)).toBeTruthy();
  });
  it("makes a group, moves something into it, and keeps a note", () => {
    update(() => add(EMPTY, thing("/a", "Ark"), ""));
    render(<StudyPage />);
    fireEvent.change(screen.getByLabelText("Name of a new group"), { target: { value: "Boats" } });
    fireEvent.click(screen.getByRole("button", { name: "Add group" }));
    const { id } = kept().groups[0];
    fireEvent.change(screen.getByLabelText("Group for Ark"), { target: { value: id } });
    fireEvent.change(screen.getByLabelText("Note on Ark"), { target: { value: "Made of gopher wood" } });
    expect(kept().items[0]).toMatchObject({ group: id, note: "Made of gopher wood" });
  });
  it("can undo a removal, with its note", () => {
    update(two);
    render(<StudyPage />);
    fireEvent.click(screen.getByRole("button", { name: "Remove Ark" }));
    expect(kept().items).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(kept()).toEqual(parseStudy(writeStudy(two())));
  });
  it("has a report with everything in it, for the PDF", () => {
    update(two);
    render(<StudyPage />);
    const report = document.getElementById("report")!;
    for (const words of ["Floods", "Ark", "Babel", "My note", "Genesis 6:9", "One.", "Two."]) expect(report.textContent).toContain(words);
    const print = vi.fn();
    window.print = print;
    fireEvent.click(screen.getByRole("button", { name: "Save as PDF" }));
    expect(print).toHaveBeenCalledOnce();
  });
  it("reads a file, and says so when the file is not one of ours", async () => {
    render(<StudyPage />);
    const pick = screen.getByLabelText("Load a backup file");
    fireEvent.change(pick, { target: { files: [new File(["nope"], "x.json")] } });
    expect(await screen.findByText(/not a study file/)).toBeTruthy();
    fireEvent.change(pick, { target: { files: [new File([writeStudy(two())], "y.json")] } });
    expect(await screen.findByText(/2 things were added/)).toBeTruthy();
    expect(within(screen.getByRole("region", { name: "Floods" })).getByRole("link", { name: "Ark" })).toBeTruthy();
  });
  it("says so when the browser cannot keep it", () => {
    update(two);
    vi.spyOn(store, "setItem").mockImplementation(() => { throw new Error("full"); });
    render(<StudyPage />);
    fireEvent.change(screen.getByLabelText("Name of a new group"), { target: { value: "Boats" } });
    fireEvent.click(screen.getByRole("button", { name: "Add group" }));
    expect(screen.getByRole("alert").textContent).toMatch(/could not keep/);
  });
});
