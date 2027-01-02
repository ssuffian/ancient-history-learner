# How to write a story

The Flood page (`content/torah/stories/the-flood.yaml`) is the model. When this guide and your instinct disagree, read a Flood scene aloud and match it.

**The reader** is curious and smart, and knows no ancient history. They have not heard of Josephus, Ugarit or King Saul. They read on a phone.

To start a story, copy [`story-template.yaml`](story-template.yaml) to `content/torah/stories/<id>.yaml`.

## Sentences

- Average about 12 words. Keep almost all under 25. `npm run check:style` measures this.
- One idea in each sentence. Say who did what, in that order.
- Tell the story in the present tense: "Saul offers David his own armor." Use the past tense for history: "Josephus wrote about 94 CE."
- Use the short, common word: "about", not "approximately"; "fight", not "engagement".

## No name drops

Say who or what something is in the same sentence where it first appears.

| Not this | This |
|---|---|
| Kenyon's trenches showed | The British archaeologist Kathleen Kenyon dug there in the 1950s, and found |
| Josephus says | Josephus, a Jewish historian writing for Romans about 94 CE, says |
| the LXX is shorter | the oldest Greek translation is shorter |
| in the MT | in the Hebrew text used today |

- Each account must make sense alone. A reader may open only that one.
- Add names that come up on many pages to `content/torah/glossary.yaml`. The reader can then tap them. A tap is a bonus. The sentence must work without it.
- Never write "of course", "famously" or "as everyone knows".

## The first answer to a question

This is the short text under every question: `short` in `questions.yaml`, `short` in a story's `debates`, and the text of a weekly reading's `ask`. Many readers read nothing else, so it must be a real answer and make sense alone.

1. **Answer first.** Start with "Yes", "Probably not, most historians say", "The Bible gives two answers" or "Nobody knows". The reader should not have to work out which it is.
2. **Say what the question is about.** Name the people, the event and the place, and explain each one. A reader may not know the story.
3. **Say who disagrees, and about what.** Not "this is argued". Say "Some scholars think …. Others think …."
4. **Give the content, not a hint of it.** If the answer says that there are reasons, sides or changes, say what they are.

Use 2 to 6 short sentences, about 40 to 70 words. `npm test` fails if one has under 25 words or over 80.

| Not this | This |
|---|---|
| Genesis simply says that he had one. | Genesis does not say who she was or where she came from. The old Jewish answer is that Cain married his sister. |
| The Bible says so, and is against it. Whether they saw her as God’s wife is argued. | They worshipped a goddess called Asherah as well as the God of the Bible, and the Bible condemns them for it. Scholars disagree about whether those people saw her as God’s wife. |
| Later, female pictures of God’s wisdom came up again, in new forms. | Later Jewish books describe God’s wisdom as a woman. |

The question itself must also make sense in a list, away from its story. Not “Did they lie to him?” but “Did Joseph’s brothers lie to him about their father’s last wish?”

Every fact in the answer needs a source in its `cites`, one that you have read.

## Short version and long version

When two pages answer the same question, make one the short version and the other its "Read more". Do not explain the same thing twice.

1. **Give them the same title.** The short one is a question, the long one a statement: "How did people come to believe in one God?" and "How People Came to Believe in One God".
2. **Put "Read more" right under the short answer.** Each step or view of the short version can also have its own "Read more" to the exact part that tells it in full.
3. **Keep the short version short.** One to three sentences for each step. Quotations, arguments, pictures and names of scholars belong in the long version.
4. **Link back, and say what differs.** At the top of the long version, say that it is the longer one, and say if one covers something that the other does not.
5. **Before you add a question, look for it in the stories.** If a story's `debates` already asks it, use the same words for the question, and link the two.

In the files: `longer` on a question, `more` on a step, and `partOf` on a story. A debate that is the long version asks the question in exactly the same words.

## Plain headings

Do not be kitschy. A heading says what the part is about, in words that make sense to someone who has not read it yet. It is not a slogan, a riddle, a teaser or a moral.

| Kitschy | Plain |
|---|---|
| It happened, and it is still happening | Remember it as your own story |
| The event everything rests on | Yes, and it was huge |
| Egypt is silent | No Egyptian record |
| Same plot, new meaning | The same events for a different reason |

- Test it alone, in a list. If a reader cannot guess what the part says, rewrite it.
- For a view in a debate, the heading is the answer itself: "No, it was added later".
- The same goes for the text. End on a fact, not on a line that tries to sound deep.
- No quips or punchy fragments, such as “So no cheeseburgers.” State the rule and where it comes from: “The Torah forbids cooking a young goat in its mother’s milk. The rabbis applied this to all meat and all milk products.”

## Leave out

- Jokes, winks and wordplay that you must already know the story to get.
- Modern comparisons: résumés, seminars, franchises, body counts.
- Sentences about the writing: "the seams", "the scene works because", "this site exists for".
- Drama: "blinked first", "does the math", "a reign in one line".
- Judging a tradition, or making fun of one.

**Before:** "The Philistine brings a sword, a spear, and a javelin, and the text counts them; David brings a stick, five stones, and the sentence 'the battle is the LORD's.'"

**After:** "Goliath has a sword, a spear and a javelin. David has a stick, a sling and five stones. He says that God does not need a sword to win."

## What goes in each part

| Part | What it does | Length |
|---|---|---|
| `line` | The whole story in one sentence | up to 25 words |
| scene `text` | What the Bible says happens. No opinions, no scholars | 40–85 words |
| account `text` | What one teller says at this step, and who that teller is | 30–85 words |
| `matters` | What that telling changes, and why someone wanted it | 1–4 sentences |
| `more` | Something **new**: a detail, a quotation, a discovery | 1–3 short paragraphs |
| `brief` | One line for a teller with little to say here | 1–2 sentences |
| `remember` | Three things to keep | 1 sentence each |

- Use 5 to 9 scenes. Each one is a step in the action.
- `more` must never repeat its card. If there is nothing new to say, leave it out. `about` finishes the button "Read more: …", so make it a promise the window keeps.
- Do not invent something for a teller to say. "The Qur'an leaves this out" is a good `brief`.

## Being fair and being right

- Read a passage before you cite it. Every claim has a source, written `"source|passage"`.
- Put each view in its own terms, and say whose it is: "The rabbis say", "Many scholars think".
- Say how sure anyone is. "Nobody has found it" is worth writing.
- When the Bible tells something two ways, show both, in plain words.
- Mark ideas that scholars work out, but that no text states, with `theory`.
- Keep the Bible's own count of years apart from historians' dates.

## Before you publish

1. Read it as someone who has never opened a Bible. Underline each name. Is each one explained where it first appears?
2. `npm run check:style`
3. `npm run fetch:passages`, then `npm run lint:kb` and `npm test`
4. Look at the page at phone width, and open every "Read more".

## Keep the religions level

No religion is the main line with the others as a before or an after. Do not call this a site about “the stories of the Bible”: they are stories that Jews, Christians and Muslims tell. Name a time by its date (“After 70 CE”), not by one religion’s book (“After the Bible”). “The Bible” means different books to Jews and to Christians, so do not use it alone. Name the book if you can (“the Book of Kings says”). If not, say “the Hebrew Bible”, “the New Testament” or “the Christian Bible”. Before you write that nothing outside a book mentions someone, remember the Qur’an. Do not say “the Old Testament” in our own voice. The Qur’an is a scripture of its own, not a retelling of someone else’s.

## Words to search by

The words that someone might type are all in `content/torah/search-words.yaml`, grouped by kind: questions, stories, cards, holidays and so on. Write the topic (“age”, “slavery”), other spellings, and other ways to ask the same thing. Every question needs a line there, and a test fails if one has none. Also write how someone would describe it who does not know its name (“spinning top” for Hanukkah).

A question in someone’s own words is answered by the closest pages. `worker/nearest.ts` compares its meaning with every page, and `src/lib/find/meaning.ts` adds the words they share. After any change to the content, `npm run build:vectors` brings the numbers up to date. `npm run deploy` does this first.

## How things look

Each kind of thing has one look, so that a reader can see what matters and what a tap will do. The classes are in `src/app/globals.css`.

| What it is | How it looks |
|---|---|
| A link to a page of ours, inside a text | Blue and underlined |
| A link to another website | The same with a small arrow, which the style sheet adds. Open it in a new tab |
| A source | `source`, by way of `Cites`: small and gray |
| The main way on from a page | `btn-main`: one on a page at most |
| Anything else that does something, and the pages before and after | `btn` |
| Names in a row, such as people or places | `tag` |
| A choice between views | A round pill. Nothing else is round |
| A main part of the page | The big heading |
| An extra, such as podcasts or “Where it fits” | `minor` |
