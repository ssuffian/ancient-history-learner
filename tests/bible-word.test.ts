import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const read = (dir: string, end: string) => (fs.readdirSync(dir, { recursive: true }) as string[]).filter((f) => f.endsWith(end)).map((f) => path.join(dir, f));
const files = [
  ...read("content/torah", ".yaml").filter((f) => !/torah\/(sources|podcasts|also)\.yaml$/.test(f)),
  ...["people", "events", "deities", "places", "peoples", "eras"].flatMap((d) => read(`content/${d}`, ".mdx")),
];

describe("whose Bible", () => {
  it("does not say “the Bible says”, which leaves open whose Bible it is", () => {
    const found = files.flatMap((f) => (fs.readFileSync(f, "utf8").match(/\b(The|the)\s+Bible\s+(says|gives|does\s+not|never|calls|has|tells|names|itself)\b.{0,40}/g) ?? []).map((x) => `${f}: ${x}`));
    expect(found).toEqual([]);
  });
});
