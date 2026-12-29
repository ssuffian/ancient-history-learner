// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import CompanionsPage from "@/app/companions/page";
import { getEntries } from "@/lib/find/build";
import { find } from "@/lib/find/match";
import type { Entry } from "@/lib/find/types";
import { citeKey } from "@/lib/torah/cite";
import { loadTorah } from "@/lib/torah/load";
import passages from "../content/torah/passages.json";

let entries: Entry[];
beforeAll(async () => { entries = await getEntries(); });
afterEach(cleanup);

describe("Muhammad’s companions", () => {
  it("shows everyone once, and every link on the page goes to someone", async () => {
    render(await CompanionsPage());
    const people = (await loadTorah()).companions!;
    expect([...document.querySelectorAll("details")].map((d) => d.id).sort()).toEqual(people.map((p) => p.id).sort());
    for (const a of document.querySelectorAll('a[href^="#"]')) expect(document.getElementById(a.getAttribute("href")!.slice(1)), a.textContent!).toBeTruthy();
  });
  it("gives each side its own order of leaders", async () => {
    render(await CompanionsPage());
    const order = [...document.querySelectorAll("p")].map((p) => p.textContent!).filter((t) => t.startsWith("Their order"));
    expect(order).toEqual(["Their order: Abu Bakr, then Umar, then Uthman, then Ali.", "Their order: Ali, then Hasan and Husayn, then their descendants."]);
  });
  it("runs one unbroken chain from a companion to the book", async () => {
    const chain = (await loadTorah()).companions!.filter((p) => p.group === "words");
    expect(chain.map((p) => p.from)).toEqual(["umar", "ibn-umar", "nafi", "malik"]);
    expect(citeKey(chain[0].cites[0])).toBe("bukhari|2111");
    expect(Object.keys(passages)).toContain("quran|Q 9:100");
  });
  it.each(["abu bakr", "umar", "ali", "aisha", "bilal", "khadija", "caliph", "hidden imam", "bukhari", "salman al farsi", "husayn"])("a search for %s leads there", (typed) => {
    expect(JSON.stringify(find(entries, typed).hits.slice(0, 3).map((h) => h.entry))).toContain("/companions#");
  });
});
