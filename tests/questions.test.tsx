// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import QuestionPage from "@/app/questions/[slug]/page";
import StoryPage from "@/app/stories/[slug]/page";

afterEach(cleanup);
const hrefs = () => [...document.querySelectorAll("a")].map((a) => a.getAttribute("href"));

// Each test builds a whole page from all the content: over a second alone, and much more on a busy computer.
describe("questions that tell a history", { timeout: 20_000 }, () => {
  it.each([
    ["one-god", "Worship only this one", "/questions/rome-and-three-religions"],
    ["maccabees-and-jesus", "Jesus at Hanukkah", "/questions/rome-and-three-religions"],
    ["rome-and-three-religions", "Rome burns the Temple", "/questions/maccabees-and-jesus"],
  ])("shows the steps of %s and leads on to the next question", async (slug, step, next) => {
    render(await QuestionPage({ params: Promise.resolve({ slug }) }));
    expect(screen.getByRole("heading", { name: "How it happened, step by step" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: step })).toBeTruthy();
    expect(hrefs()).toContain(next);
  });
  it("leaves the steps out where there is no history to tell", async () => {
    render(await QuestionPage({ params: Promise.resolve({ slug: "which-son" }) }));
    expect(screen.queryByRole("heading", { name: "How it happened, step by step" })).toBeNull();
  });
  it("links a story to its bigger questions", async () => {
    render(await StoryPage({ params: Promise.resolve({ slug: "the-hammer" }) }));
    expect(hrefs()).toContain("/questions/maccabees-and-jesus");
  });
});
