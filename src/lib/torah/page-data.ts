import { getKB } from "../kb";
import { loadTorah } from "./load";

/** What every Torah page needs: the content, and full source names for citations. */
export async function torahPageData() {
  const [torah, kb] = await Promise.all([loadTorah(), getKB()]);
  const sources = Object.fromEntries([...kb.sources.values()].map((s) => [s.id, s.reference]));
  return { torah, kb, sources };
}

export type Query = Record<string, string | string[] | undefined>;
/** One value from the query; the first, if a link repeats it. */
export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
