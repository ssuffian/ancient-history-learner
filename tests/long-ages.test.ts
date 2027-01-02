import { expect, it } from "vitest";
import { loadTorah } from "@/lib/torah/load";

// The page says that 29 of the 30 numbers in Genesis 5 end in 0, 2, 5 or 7, and that Enoch is a father at 65.
it("counts the numbers in Genesis 5 as the page on long lives says", async () => {
  const ages = [[130, 800, 930], [105, 807, 912], [90, 815, 905], [70, 840, 910], [65, 830, 895], [162, 800, 962], [65, 300, 365], [187, 782, 969], [182, 595, 777], [500, 450, 950]];
  for (const [before, after, all] of ages) expect(before + after).toBe(all);
  expect(ages.flat()).toHaveLength(30);
  expect(ages.flat().filter((n) => [0, 2, 5, 7].includes(n % 10))).toHaveLength(29);
  const q = (await loadTorah()).questions.find((x) => x.id === "why-so-old")!;
  expect(q.positions.some((p) => p.text.includes("Of these thirty numbers, 29 end in 0, 2, 5 or 7"))).toBe(true);
});
