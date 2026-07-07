import { describe, it, expect } from "vitest";
import path from "node:path";
import { loadKnowledgeBase } from "@/lib/content";
import { lintKnowledgeBase } from "@/lib/linter";

const VALID = path.join(__dirname, "fixtures/valid");
const INVALID = path.join(__dirname, "fixtures/invalid");

describe("lintKnowledgeBase", () => {
  it("passes the valid fixture with no errors", async () => {
    const issues = lintKnowledgeBase(await loadKnowledgeBase(VALID));
    expect(issues.filter((i) => i.level === "error")).toEqual([]);
  });

  it("flags an id that does not match its filename", async () => {
    const issues = lintKnowledgeBase(await loadKnowledgeBase(INVALID));
    expect(issues.some((i) => i.level === "error" && /filename/.test(i.message))).toBe(true);
  });
});
