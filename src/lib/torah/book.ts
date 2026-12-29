/** The book a story is told in: "Exodus 1–15" is in Exodus. */
/** What a story’s own text is called: the Torah, or for later stories the Bible. */
export const textOf = (story: { group: string }) => (story.group === "later" ? "Bible" : "Torah");

export const bookOf = (story: { reference: string }) => story.reference.replace(/ [\d–:-]+$/, "");
