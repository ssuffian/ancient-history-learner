// @vitest-environment jsdom
import fs from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { StoryView } from "@/components/torah/StoryView";
import { profileMetadata } from "@/lib/profile-metadata";
import { torahPageData } from "@/lib/torah/page-data";
import type { ReadyStory } from "@/lib/torah/schema";

afterEach(cleanup);

describe("every page can be found", () => {
  it("links each story to its “where and when” page, without opening anything", async () => {
    const { torah, sources } = await torahPageData();
    const story = torah.stories.find((s): s is ReadyStory => s.status === "ready")!;
    render(<StoryView story={story} places={torah.places} works={torah.works} sources={sources} />);
    expect([...document.querySelectorAll("a")].map((a) => a.getAttribute("href"))).toContain(`/when-where/${story.id}`);
  });
  it.each(["people", "events", "places", "peoples", "deities"])("gives each page under /%s its own title", async (route) => {
    const slug = fs.readdirSync(`content/${route}`)[0].replace(".mdx", "");
    const { title, description } = await profileMetadata(Promise.resolve({ slug }));
    expect(title).toBeTruthy();
    expect(description).toBeTruthy();
    expect(fs.readFileSync(`src/app/${route}/[slug]/page.tsx`, "utf8")).toContain("generateMetadata");
  });
});
