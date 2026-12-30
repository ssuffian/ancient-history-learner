// @vitest-environment jsdom
import { cloneElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import QuestionPage from "@/app/questions/[slug]/page";
import StoryPage from "@/app/stories/[slug]/page";
import { partOf } from "@/lib/torah/part";
import { loadTorah } from "@/lib/torah/load";
import { questionList } from "@/lib/find/build";
import { questionsAbout } from "@/lib/torah/questions-about";

afterEach(cleanup);
const hrefs = () => [...document.querySelectorAll("a")].map((a) => a.getAttribute("href"));

// Each test builds a whole page from all the content: over a second alone, and much more on a busy computer.
describe("questions that tell a history", { timeout: 20_000 }, () => {
  it.each([
    ["one-god", "Worship only this one", "/questions/rome-and-three-religions"],
    ["did-god-have-a-wife", "The women answer back", "/questions/one-god"],
    ["maccabees-and-jesus", "Jesus at Hanukkah", "/questions/rome-and-three-religions"],
    ["rome-and-three-religions", "Rome burns the Temple", "/questions/maccabees-and-jesus"],
  ])("shows the steps of %s and leads on to the next question", async (slug, step, next) => {
    render(await QuestionPage({ params: Promise.resolve({ slug }) }));
    expect(screen.getByRole("heading", { name: "How it happened, step by step" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: step })).toBeTruthy();
    expect(hrefs()).toContain(next);
  });
  it("draws the family of gods in the story", async () => {
    render(await StoryPage({ params: Promise.resolve({ slug: "how-el-became-god" }) }));
    const part = screen.getByRole("region", { name: "The family of gods" });
    expect(within(part).getByRole("img", { name: /El, the father, and Asherah, the mother/ })).toBeTruthy();
    expect([...part.querySelectorAll("dt")].map((d) => d.textContent!.split(",")[0])).toEqual(["El", "Asherah", "Baal", "Anat", "Yam", "Mot"]);
    expect(screen.getByText(/This is the longer story/).querySelector("a")!.getAttribute("href")).toBe("/questions/one-god");
  });
  it("leads from the one God question to its longer story", async () => {
    render(await QuestionPage({ params: Promise.resolve({ slug: "one-god" }) }));
    expect(screen.queryByRole("heading", { name: "The family of gods" })).toBeNull();
    expect(screen.getByRole("link", { name: /Read more: the longer story/ }).getAttribute("href")).toBe("/stories/how-el-became-god");
    expect(hrefs()).toContain("/stories/how-el-became-god#gods");
  });
  it.each(["which-son", "was-there-an-exodus", "is-the-flood-older"])("leads from %s to the same question in its story, and back", async (slug) => {
    render(await QuestionPage({ params: Promise.resolve({ slug }) }));
    const question = screen.getByRole("heading", { level: 1 }).textContent!;
    const [page, id] = screen.getByRole("link", { name: /Read more: the longer answer/ }).getAttribute("href")!.split("#");
    cleanup();
    // Without the older essay at the end, which only the server can render.
    render(cloneElement(await StoryPage({ params: Promise.resolve({ slug: page.replace("/stories/", "") }) }), { essay: undefined }));
    const debate = document.getElementById(id) as HTMLDetailsElement;
    expect(debate.querySelector("summary h3")!.textContent).toBe(question);
    expect(debate.querySelector(`a[href="/questions/${slug}"]`)).toBeTruthy();
    cleanup();
    const list = questionList(await loadTorah());
    expect([...list.full, ...list.stories].filter((q) => q.q === question)).toHaveLength(1);
  });
  it("has every part that a Read more leads to", async () => {
    const torah = await loadTorah();
    for (const q of torah.questions) for (const s of q.steps) if (s.more) expect(partOf(torah.stories, s.more), `${q.id}: ${s.title}`).toBeTruthy();
  });
  it("leaves the steps out where there is no history to tell", async () => {
    render(await QuestionPage({ params: Promise.resolve({ slug: "which-son" }) }));
    expect(screen.queryByRole("heading", { name: "How it happened, step by step" })).toBeNull();
  });
  it("finds the questions about a god, by the whole name only", async () => {
    const about = async (name: string) => questionsAbout((await loadTorah()).questions, name).map((q) => q.id);
    expect(await about("Asherah")).toEqual(["one-god", "did-god-have-a-wife"]);
    expect(await about("Ashera")).toEqual([]);
  });
  it("links a story to its bigger questions", async () => {
    render(await StoryPage({ params: Promise.resolve({ slug: "the-hammer" }) }));
    expect(hrefs()).toContain("/questions/maccabees-and-jesus");
  });
});

describe("the first answer to a question", () => {
  it("is a full answer, not a teaser", async () => {
    const { full, stories, table } = questionList(await loadTorah());
    // Holiday questions are longer: they are talked through at the table.
    const all = [...full, ...stories, ...table.filter((x) => x.href.startsWith("/calendar/"))];
    const count = (x: { text: string }) => x.text.split(/\s+/).length;
    expect(all.filter((x) => count(x) < 25 || count(x) > 80).map((x) => `${count(x)} words: ${x.q}`)).toEqual([]);
  });
});
