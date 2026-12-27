// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Suspense } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  usePathname: () => window.location.pathname,
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

const ENTRIES = [
  { key: "t", voice: "torah" as const, node: "torah text" },
  { key: "j", voice: "jewish" as const, node: "jewish text" },
  { key: "i", voice: "islamic" as const, node: "islamic text" },
];

/** A fresh page load at this address: the store reads the URL once. */
async function open(search = "") {
  vi.resetModules();
  window.history.replaceState(null, "", `/names${search}`);
  const { VoiceSwitch } = await import("@/components/torah/VoiceSwitch");
  const { VoiceGroup } = await import("@/components/torah/VoiceGroup");
  const page = () => <Suspense><VoiceSwitch /><VoiceGroup entries={ENTRIES} /></Suspense>;
  const { rerender } = render(page());
  return () => rerender(page());
}
const pressed = () => screen.getAllByRole("button").filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.textContent);
const choose = (name: string) => act(() => { fireEvent.click(screen.getByRole("button", { name })); });

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

describe("Who’s telling it?", () => {
  it("starts with everyone", async () => {
    await open();
    expect(pressed()).toEqual(["Everyone"]);
    for (const t of ["torah text", "jewish text", "islamic text"]) expect(screen.getByText(t)).toBeTruthy();
  });

  it("keeps the Torah beside one chosen voice, and records it in the address", async () => {
    await open("?person=noah");
    choose("Jewish tradition");
    expect(screen.getByText("torah text")).toBeTruthy();
    expect(screen.getByText("jewish text")).toBeTruthy();
    expect(screen.queryByText("islamic text")).toBeNull();
    expect(window.location.search).toBe("?person=noah&voice=jewish");
    choose("Everyone");
    expect(window.location.search).toBe("?person=noah");
  });

  it("opens on the voice in the link", async () => {
    await open("?voice=islamic");
    expect(pressed()).toEqual(["Qur’an and Islam"]);
    expect(screen.queryByText("jewish text")).toBeNull();
  });

  it("treats an unknown voice in the link as everyone", async () => {
    await open("?voice=martian");
    expect(pressed()).toEqual(["Everyone"]);
    expect(window.location.search).toBe("");
  });

  it("treats an unknown voice in the link as everyone, whatever was chosen before", async () => {
    sessionStorage.setItem("voice", "jewish");
    await open("?voice=martian");
    expect(pressed()).toEqual(["Everyone"]);
  });

  // Next.js ignores a replaceState call that carries its own state object: its
  // router then holds the old address, and the next link click goes nowhere.
  it("changes the address in the way the Next.js router can see", async () => {
    await open();
    window.history.replaceState({ __NA: true }, "", "/names"); // as Next.js leaves it
    const replace = vi.spyOn(window.history, "replaceState");
    choose("Scholars");
    expect(replace).toHaveBeenCalledWith(null, "", expect.anything());
    replace.mockRestore();
  });

  it("puts the voice back in the address after a link drops it", async () => {
    const next = await open("?person=jacob&voice=jewish");
    window.history.replaceState(null, "", "/tree?person=joseph");
    next();
    expect(window.location.search).toBe("?person=joseph&voice=jewish");
  });

  it("says so when the chosen voice has nothing", async () => {
    await open("?voice=christian");
    expect(screen.getByText(/Nothing here yet from: Christian Bible/)).toBeTruthy();
    expect(screen.getByText("torah text")).toBeTruthy();
  });

  it("remembers the choice on the next page", async () => {
    await open("?voice=jewish");
    choose("Scholars");
    cleanup();
    await open();
    expect(pressed()).toEqual(["Scholars"]);
  });
});
