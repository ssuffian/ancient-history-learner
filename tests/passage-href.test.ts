import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { passageHref } from "../src/lib/passage-href";
import { HEBREW, NEW_TESTAMENT } from "../src/lib/torah/cite";

describe("passageHref", () => {
  it.each([
    ["2kgs", "2 Kgs 18:3-7", "https://ebible.org/engwebu/2KI18.htm#V3"],
    ["ps", "Ps 82:1, 6-7", "https://ebible.org/engwebu/PSA082.htm#V1"],
    ["josh", "Josh 6-11", "https://ebible.org/engwebu/JOS06.htm"],
    ["1-maccabees", "1 Macc 3:10-4:35", "https://ebible.org/engwebu/1MA03.htm#V10"],
    ["talmud-bavli", "b. Sanhedrin 19b", "https://www.sefaria.org/Sanhedrin.19b"],
    ["talmud-bavli", "b. Ta'anit 23a", "https://www.sefaria.org/Taanit.23a"],
    ["quran", "Q 21:57-70", "https://quran.com/21/57-70"],
  ])("%s %s", (source, locus, href) => expect(passageHref(source, locus)).toBe(href));

  it("knows every Bible book that the site cites", () => {
    const files = fs.readdirSync("content/sources").filter((f) => /^type: biblical-text$/m.test(fs.readFileSync(`content/sources/${f}`, "utf8")));
    // Dead Sea Scroll copies, the Greek translation and the Samaritan Torah as wholes, and two books that no profile page cites.
    const other = /^(4q|septuagint|samaritan-torah|judith|psalm-151)/;
    const ids = files.map((f) => f.replace(".yaml", "")).filter((id) => !other.test(id));
    expect(ids.length).toBeGreaterThan(30);
    for (const id of [...ids, ...Object.keys(HEBREW), ...Object.keys(NEW_TESTAMENT)]) expect(passageHref(id, "X 1:1"), id).toContain("ebible.org");
  });
  it("gives nothing for a source without a free text or a passage", () => {
    expect(passageHref("josephus-wars", "War 1.270")).toBeUndefined();
    expect(passageHref("gen")).toBeUndefined();
  });
});
