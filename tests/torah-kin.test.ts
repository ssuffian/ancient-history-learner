import { beforeAll, describe, expect, it } from "vitest";
import { aliveAt, familyOf, lineTo, relationship } from "@/lib/torah/kin";
import { loadTorah } from "@/lib/torah/load";
import type { TorahPerson } from "@/lib/torah/schema";

let people: TorahPerson[];
beforeAll(async () => { people = (await loadTorah()).people; });
const phrase = (a: string, b: string) => relationship(people, a, b)?.phrase;

describe("relationship", () => {
  it.each([
    ["jacob", "esau", "Jacob is Esau’s brother."],
    ["joseph", "judah", "Joseph is Judah’s half-brother."],
    ["joseph", "benjamin", "Joseph is Benjamin’s brother."],
    ["rebekah", "isaac", "Rebekah is Isaac’s wife, and also his first cousin once removed."],
    ["abraham", "sarah", "Abraham is Sarah’s husband, and also her half-brother."],
    ["leah", "jacob", "Leah is Jacob’s wife, and also his first cousin."],
    ["jochebed", "amram", "Jochebed is Amram’s wife, and also his aunt."],
    ["lot", "abraham", "Lot is Abraham’s nephew."],
    ["sarah", "isaac", "Sarah is Isaac’s mother."],
    ["moses", "miriam", "Moses is Miriam’s brother."],
    ["levi", "moses", "Levi is Moses’ grandfather."],
    ["moab", "ben-ammi", "Moab is Ben-ammi’s half-brother."],
    ["jethro", "moses", "Jethro is the father of Zipporah, who is Moses’ wife."],
    ["moses", "jethro", "Moses is the husband of Zipporah, who is Jethro’s daughter."],
    ["zipporah", "aaron", "Zipporah is the wife of Moses, who is Aaron’s brother."],
    ["hagar", "isaac", "Hagar is the wife of Abraham, who is Isaac’s father."],
    ["hagar", "sarah", "Hagar and Sarah are both wives of Abraham."],
    ["bilhah", "leah", "Bilhah and Leah are both wives of Jacob."],
  ])("%s and %s", (a, b, want) => expect(phrase(a, b)).toBe(want));

  it("describes a distant ancestor by generations", () => {
    expect(phrase("isaac", "moses")).toBe("Isaac is Moses’ great-great-grandfather.");
    expect(phrase("adam", "noah")).toMatch(/^Adam is Noah’s ancestor, 9 generations back\.$/);
  });
  it("gives null when the text gives no link", () => {
    expect(relationship(people, "zipporah", "noah")).toBeNull();
    expect(relationship(people, "nobody", "noah")).toBeNull();
  });
  it("handles the same person twice", () => expect(phrase("noah", "noah")).toBe("That is the same person."));
  it("gives a path that starts and ends with the two people", () => {
    const r = relationship(people, "jacob", "lot")!;
    expect(r.path[0]).toBe("jacob");
    expect(r.path.at(-1)).toBe("lot");
  });
});

describe("the Torah's own count", () => {
  it("adds the Genesis 5 ages to 1656 at the flood", () => {
    const noah = people.find((p) => p.id === "noah")!;
    expect(noah.born! + 600).toBe(1656);
  });
  it("matches every stated father's age", () => {
    const ages: [string, string, number][] = [
      ["adam", "seth", 130], ["seth", "enosh", 105], ["enosh", "kenan", 90], ["kenan", "mahalalel", 70],
      ["mahalalel", "jared", 65], ["jared", "enoch", 162], ["enoch", "methuselah", 65],
      ["methuselah", "lamech", 187], ["lamech", "noah", 182], ["shem", "arpachshad", 100],
      ["arpachshad", "shelah", 35], ["shelah", "eber", 30], ["eber", "peleg", 34], ["peleg", "reu", 30],
      ["reu", "serug", 32], ["serug", "nahor-elder", 30], ["nahor-elder", "terah", 29], ["terah", "abraham", 70],
      ["abraham", "isaac", 100], ["abraham", "ishmael", 86], ["isaac", "jacob", 60],
    ];
    const born = (id: string) => people.find((p) => p.id === id)!.born!;
    for (const [dad, kid, age] of ages) expect(born(kid) - born(dad), `${dad} -> ${kid}`).toBe(age);
  });
  it("finds who was alive together", () => {
    const ids = aliveAt(people, 2000).map((p) => p.id);
    expect(ids).toEqual(expect.arrayContaining(["noah", "shem", "abraham"]));
    expect(ids).not.toContain("isaac");
    expect(ids).not.toContain("leah");
  });
});

describe("family", () => {
  it("lists parents, partners, children and siblings", () => {
    const f = familyOf(people, "jacob")!;
    expect(f.parents.map((p) => p.id)).toEqual(["isaac", "rebekah"]);
    expect(f.partners).toHaveLength(4);
    expect(f.children).toHaveLength(13);
    expect(f.siblings.map((p) => p.id)).toEqual(["esau"]);
  });
  it("is undefined for an unknown person", () => expect(familyOf(people, "nobody")).toBeUndefined());
  it("traces the line from Adam to Moses", () => {
    const line = lineTo(people, "moses").map((p) => p.id);
    expect(line[0]).toBe("adam");
    expect(line.at(-1)).toBe("moses");
    expect(line).toHaveLength(26);
  });
});
