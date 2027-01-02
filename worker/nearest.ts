/** The model that turns a text into numbers for its meaning. Questions and pages must use the same one. */
export const MODEL = "@cf/baai/bge-small-en-v1.5";
export const SIZE = 384;
/** This model wants these words before a question, and nothing before a page. */
export const ASK = "Represent this sentence for searching relevant passages: ";
/** Numbers are kept as whole numbers from -127 to 127. Those of this model stay well under 0.35. */
export const SCALE = 127 / 0.35;

/** Which rows belong to each answer: first its text, then its name, then its other names. */
export interface Rows { model: string; ids: string[]; counts: number[] }

/** How close each answer is to a question, as steps above the average answer. The closest come first. */
export function nearest(question: number[], rows: Int8Array, { ids, counts }: Rows, limit = 80): [id: string, score: number][] {
  const scores = new Float64Array(ids.length);
  let at = 0;
  for (let i = 0; i < ids.length; i++) {
    let text = 0, best = -Infinity;
    for (let r = 0; r < counts[i]; r++) {
      let sum = 0;
      for (let k = 0; k < SIZE; k++) sum += rows[at++] * question[k];
      if (r === 0) text = sum;
      if (sum > best) best = sum;
    }
    scores[i] = (0.3 * text + 0.7 * best) / SCALE;
  }
  const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
  const spread = Math.sqrt(scores.reduce((a, b) => a + (b - mean) ** 2, 0) / scores.length) || 1;
  return ids.map((id, i): [string, number] => [id, Math.round(((scores[i] - mean) / spread) * 1000) / 1000]).sort((a, b) => b[1] - a[1]).slice(0, limit);
}
