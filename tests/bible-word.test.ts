import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const DIR = "content/torah";
const files = (fs.readdirSync(DIR, { recursive: true }) as string[]).filter((f) => f.endsWith(".yaml") && !/^(sources|podcasts|also)\.yaml$/.test(f));

describe("whose Bible", () => {
  it("does not say “the Bible says”, which leaves open whose Bible it is", () => {
    const found = files.flatMap((f) => (fs.readFileSync(path.join(DIR, f), "utf8").match(/\b(The|the) Bible (says|gives|does not|never|calls|has|tells|names|itself)\b.{0,40}/g) ?? []).map((x) => `${f}: ${x}`));
    expect(found).toEqual([]);
  });
});
