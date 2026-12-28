/** The book a story is told in: "Exodus 1–15" is in Exodus. */
export const bookOf = (story: { reference: string }) => story.reference.replace(/ [\d–:-]+$/, "");
