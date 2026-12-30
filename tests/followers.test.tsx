// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import FollowersPage from "@/app/followers/page";
import { getEntries } from "@/lib/find/build";
import { find } from "@/lib/find/match";
import type { Entry } from "@/lib/find/types";
import { loadTorah } from "@/lib/torah/load";

let entries: Entry[];
beforeAll(async () => { entries = await getEntries(); });
afterEach(() => { cleanup(); window.location.hash = ""; });
const card = (id: string) => document.getElementById(id) as HTMLDetailsElement;

describe("the followers of Jesus", () => {
  it("shows everyone once, each below the person they learned from", async () => {
    render(await FollowersPage());
    const people = (await loadTorah()).followers!;
    expect(document.querySelectorAll("details")).toHaveLength(people.length);
    for (const p of people) if (p.from && p.from !== "jesus" && p.id !== "jesus") expect(card(p.id).parentElement!.parentElement!.parentElement).toBe(card(p.from).parentElement);
    expect(within(card("irenaeus")).getByText(/not in the New Testament/)).toBeTruthy();
    expect(within(card("paul")).queryByText(/not in the New Testament/)).toBeNull();
    expect(screen.getByText(/These are not family trees/)).toBeTruthy();
  });
  it("opens the person the address names", async () => {
    window.location.hash = "#polycarp";
    render(await FollowersPage());
    expect(card("polycarp").open).toBe(true);
    expect(card("peter").open).toBe(false);
  });
  it.each([["polycarp", "Polycarp"], ["paul", "Paul"], ["doubting thomas", "Thomas"], ["james the just", "James, the brother of Jesus"], ["saint peter", "Saint Peter"], ["pope", "The popes"], ["irenaeus", "Irenaeus"], ["judas", "Judas"]])("a search for %s finds them", (typed, name) => {
    const hit = find(entries, typed).hits[0].entry;
    expect(hit.name).toBe(name);
    expect(JSON.stringify([hit.href, hit.more])).toContain("/followers#");
  });
});
