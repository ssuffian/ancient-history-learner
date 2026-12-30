import type { Question } from "./schema";

/** Questions that use this name in the question, the short answer or a step. */
export function questionsAbout(questions: Question[], name: string): Question[] {
  const named = new RegExp(`(?<!\\p{L})${name}(?!\\p{L})`, "u");
  return questions.filter((q) => [q.question, q.short, ...q.steps.map((s) => s.text)].some((t) => named.test(t)));
}
