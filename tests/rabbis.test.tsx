// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import RabbisPage from "@/app/rabbis/page";
import { getEntries } from "@/lib/find/build";
import { find } from "@/lib/find/match";
import type { Entry } from "@/lib/find/types";
import { loadTorah } from "@/lib/torah/load";

let entries: Entry[];
beforeAll(async () => { entries = await getEntries(); });
afterEach(cleanup);

describe("the chain of the rabbis", () => {
  it("runs in one line, each after the teacher, with every side branch under its own", async () => {
    render(await RabbisPage());
    const people = (await loadTorah()).rabbis!;
    const line = people.filter((p) => !p.side);
    line.slice(1).forEach((p, i) => expect(p.from, p.id).toBe(line[i].id));
    expect([...document.querySelectorAll("details")].map((d) => d.id).sort()).toEqual(people.map((p) => p.id).sort());
    for (const p of people.filter((x) => x.side)) expect(document.getElementById(p.id)!.closest("ol > li")!.contains(document.getElementById(p.from!))).toBe(true);
    expect(document.getElementById("great-assembly")!.textContent).toContain("a jump in the chain");
    expect(document.getElementById("meir")!.textContent).not.toContain("a jump in the chain");
  });
  it.each(["hillel", "akiva", "rav ashi", "beruriah", "yohanan ben zakkai", "judah hanasi", "rashi", "great assembly", "shimon bar yochai"])("a search for %s leads to the chain", (typed) => {
    expect(JSON.stringify(find(entries, typed).hits.slice(0, 3).map((h) => h.entry))).toContain("/rabbis#");
  });
});
