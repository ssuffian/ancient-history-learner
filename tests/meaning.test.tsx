// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { getEntries } from "@/lib/find/build";
import { find } from "@/lib/find/match";
import { closest, isQuestion } from "@/lib/find/meaning";
import type { Entry } from "@/lib/find/types";
import { useAnswers } from "@/components/find/use-find";
import worker from "../worker/index";
import { nearest, SIZE } from "../worker/nearest";

const entry = (name: string, text: string, weight = 20): Entry => ({ id: name, kind: "Idea", name, also: [], text, weight });
const FEW = [entry("Ramadan", "The month when Muslims fast."), entry("Kosher", "Fit to eat by Jewish law."), entry("Jonah", "A man inside a great fish.")];

describe("closest pages", () => {
  it("leaves names, sayings and close spellings to the exact search", async () => {
    const all = await getEntries();
    for (const q of ["moses", "split the baby", "burning bush", "nephelim", "writing on the wall"]) expect(isQuestion(q, find(all, q)), q).toBe(false);
    for (const q of ["who was paul and why does he matter", "why do muslims go to mecca", "story about gods anger and the flood"]) expect(isQuestion(q, find(all, q)), q).toBe(true);
  });
  it("finds the page by its words alone when the server cannot help", async () => {
    const all = await getEntries();
    const top = (q: string) => closest(all, q).slice(0, 5).map((f) => f.entry.name);
    expect(top("why do some jews wear black hats")).toContain("Hasidic Jews");
    expect(top("what are the five pillars")).toContain("The five pillars of Islam");
    expect(top("why do women wear headscarves")).toContain("Head coverings for women");
  });
  it("puts the closest meaning first, even without a shared word", () => {
    expect(closest(FEW, "nothing to eat all day").map((f) => f.entry.name)[0]).toBe("Kosher");
    expect(closest(FEW, "going hungry all day", { Ramadan: 4, Kosher: 1, Jonah: -1 }).map((f) => f.entry.name)).toEqual(["Ramadan", "Kosher", "Jonah"]);
    expect(closest(FEW, "zzz qqq")).toEqual([]);
  });
});

const row = (k: number) => Array.from({ length: SIZE }, (_, i) => (i === k ? 100 : 0));
const question = (k: number) => row(k).map((x) => x / 100);
const META = { model: "m", ids: ["a", "b"], counts: [2, 3] };
const ROWS = Int8Array.from([row(0), row(1), row(2), row(3), row(4)].flat());

describe("the server's part", () => {
  it("scores each answer by its best text", () => {
    expect(nearest(question(4), ROWS, META)[0][0]).toBe("b");
    expect(nearest(question(1), ROWS, META)[0][0]).toBe("a");
  });
  const env = (ok = true, broken = false) => ({
    ASSETS: { fetch: async (r: Request | string) => (String(r).endsWith("rows.bin") ? new Response(ROWS.buffer as ArrayBuffer) : String(r).endsWith("rows.json") ? Response.json(META) : new Response("page")) },
    AI: { run: async () => { if (broken) throw new Error("no allowance left"); return { data: [question(3)] }; } },
    LIMIT: { limit: async () => ({ success: ok }) },
  });
  const get = (path: string, e = env()) => worker.fetch(new Request(`https://x.test${path}`), e);
  it("answers, refuses and fails in a way that the search understands", async () => {
    expect(((await (await get("/api/nearest?q=hello")).json()) as { near: [string, number][] }).near[0][0]).toBe("b");
    expect((await get("/api/nearest")).status).toBe(400);
    expect((await get("/api/nearest?q=hello", env(false))).status).toBe(429);
    expect((await get("/api/nearest?q=hello", env(true, true))).status).toBe(503);
    expect(await (await get("/other")).text()).toBe("page");
  });
});

describe("what the reader sees", () => {
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
  function Show({ q }: { q: string }) {
    const r = useAnswers(FEW, q, 10);
    return <p>{r?.waiting ? "waiting " : "done "}{r?.hits.map((h) => h.entry.name).join(",")}</p>;
  }
  it("asks the server about a question, and not about a name", async () => {
    const asked = vi.fn(async () => Response.json({ near: [["Jonah", 4], ["Ramadan", 1]] }));
    vi.stubGlobal("fetch", asked);
    const { rerender } = render(<Show q="kosher" />);
    await new Promise((r) => setTimeout(r, 450));
    expect(asked).not.toHaveBeenCalled();
    rerender(<Show q="swallowed by something at sea" />);
    expect(await screen.findByText("done Jonah,Ramadan")).toBeTruthy();
    expect(asked).toHaveBeenCalledTimes(1);
  });
  it("still answers from the words when the server fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 503 })));
    render(<Show q="that muslims month of hunger" />);
    expect(await screen.findByText("done Ramadan")).toBeTruthy();
  });
});
