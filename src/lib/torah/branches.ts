import type { SplitGroup } from "./schema";

/** The chart of splits: one row for each group, and a line from each group to the one it came out of. */
export const FROM = -1000;
export const PX = 0.95;
export const ROW = 34;
export const PAD = 20;
/** Room for the names of the youngest groups, to the right of today. */
export const TAIL = 190;
/** The first centuries hold few groups, so they are drawn closer together. */
export const DENSE = -200;
export const xOf = (year: number) => PAD + (Math.min(year, DENSE) - FROM) * PX * 0.38 + Math.max(0, year - DENSE) * PX;

/**
 * The order of the rows. A group's branches stand above and below it, the oldest farthest away.
 * So the line down to a branch passes only groups that had not begun yet, and never crosses a bar.
 */
export function rows(groups: SplitGroup[]): SplitGroup[] {
  const lay = (g: SplitGroup): SplitGroup[] => {
    const from = (side: SplitGroup["side"]) => groups.filter((x) => x.parent === g.id && x.side === side).sort((a, b) => a.from - b.from);
    return [...from("above").flatMap(lay), g, ...from("below").reverse().flatMap(lay)];
  };
  const out: SplitGroup[] = [];
  for (const g of groups.filter((x) => !x.parent)) {
    // A group with no known parent stands right after the other groups of its religion.
    const last = out.findLastIndex((x) => x.faith === g.faith);
    out.splice(last < 0 ? out.length : last + 1, 0, ...lay(g));
  }
  return out;
}
