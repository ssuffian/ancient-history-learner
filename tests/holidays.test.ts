import { beforeAll, describe, expect, it } from "vitest";
import { getEntries } from "@/lib/find/build";
import { find } from "@/lib/find/match";
import type { Entry } from "@/lib/find/types";
import { torahPageData } from "@/lib/torah/page-data";
import { storyTimes } from "@/lib/torah/story-times";

let data: Awaited<ReturnType<typeof torahPageData>>;
let entries: Entry[];
beforeAll(async () => { data = await torahPageData(); entries = await getEntries(); });

describe("holidays", () => {
  it("covers three faiths, and every holiday in the calendar", () => {
    const ids = data.torah.holidays.map((h) => h.id);
    expect(new Set(data.torah.holidays.map((h) => h.faith)).size).toBe(3);
    for (const d of data.torah.calendar.holidays) expect(ids).toContain(d.holiday);
    expect(ids).toEqual(expect.arrayContaining(["christmas", "easter", "ramadan", "shabbat"]));
  });
  it.each([["pesach", "passover"], ["xmas", "christmas"], ["chanukah", "hanukkah"], ["shabbos", "shabbat"], ["eid", "ramadan"], ["hajj", "eid-al-adha"], ["yom kippur", "yom-kippur"], ["rosh hashana", "rosh-hashanah"], ["lag b'omer", "lag-baomer"], ["ashura", "ashura"], ["pentecost", "shavuot"], ["tisha b'av", "tisha-bav"], ["easter", "easter"], ["purim", "purim"]])("%s leads to its page", (typed, id) => {
    expect(find(entries, typed).hits[0].entry.href).toBe(`/holidays/${id}`);
  });
  it("tags the stories each one is about", () => {
    const kept = new Map(storyTimes(data.torah, data.kb).flatMap((g) => g.stories).map((s) => [s.title, s.kept.map((k) => k.name)]));
    expect(kept.get("The birth of Jesus")).toEqual(["Christmas"]);
    expect(kept.get("The Exodus")).toContain("Passover");
    expect(kept.get("The Hammer")).toEqual(["Hanukkah"]);
  });
});
