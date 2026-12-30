import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

const ROOT = path.join(process.cwd(), "content/torah");
const files = fs.readdirSync(ROOT, { recursive: true }).map(String).filter((f) => f.endsWith(".yaml"));

/** `{ title: Awake, or asleep }` without quotes gives the title "Awake" and an empty key "or asleep". */
const cutOff = (v: unknown, at = ""): string[] =>
  v && typeof v === "object" ? Object.entries(v).flatMap(([k, x]) => (x === null ? [`${at}.${k}`] : cutOff(x, `${at}.${k}`))) : [];

describe("text with a comma in the content files", () => {
  it.each(files)("is not cut off in %s", (f) => {
    expect(cutOff(parse(fs.readFileSync(path.join(ROOT, f), "utf8")))).toEqual([]);
  });
});
