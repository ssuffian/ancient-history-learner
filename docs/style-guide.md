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
