# Canaan Academy: a learning site for the Torah

## Intent

The owner wants a better grasp of the who, what and when of the Torah: the major stories, their context, and who else was around. It is for one person's own learning. They like how a family-history site they own is organised (family tree, map-and-text stories, a "mysteries" page, places and a timeline) and want those ideas here, without copying them exactly.

Success: after ten minutes with a story they can say who was in it, what happened, where, roughly when, how it connects to the previous story, and how one other tradition tells it differently.

## Goals

- Teach the Torah as one connected family story, Adam to the death of Moses.
- Let the reader compare who is telling it: Torah, Jewish tradition, Christian Bible, Qur'an and Islamic tradition, neighbors' stories, archaeology and scholars.
- Show honestly what is dated, what is undated, and what is disputed.
- Keep a source behind every factual statement.

## Non-goals

Accounts, scores, streaks, AI-generated answers at run time, commentary on every verse or law, and new content about anything after the Torah.

## Anti-goals (it fails if…)

- It is a wall of text, or a list of claims with badges. Short first, detail on request.
- It presents traditional dates as history, or mixes the two clocks.
- It favors or mocks any tradition. Each voice is described in terms its holders would accept.
- Any content or data from the family-history site appears here. Only page ideas are borrowed.

## Approaches

1. **Add a Torah section to the current app.** Quickest. Leaves two competing designs.
2. **New front end on the existing content. Chosen by the owner.** Keeps the cited content, schema, linter and tests; replaces the pages.
3. **Port the family site's static code.** Closest look. Loses source checking and needs all content converted.

## Decided by the owner

- Option 2, on a local branch, starting with three stories: the Flood, the Binding of Isaac, the Exodus.
- Family tree, stories, a mystery-style Q&A, and a places/timeline idea. The exact form is open.
- More pages are welcome where they make sense, and name meanings can have a page.
- A "who's telling it" filter in place of the family site's "sides of the family".

Everything below is the designer's call unless listed above.

## Site map

| Page | Route | Purpose |
|---|---|---|
| Home | `/` | The Torah as one ordered path of stories; the filter explained in a sentence; one featured question |
| Stories | `/stories`, `/stories/[slug]` | Torah stories in order, grouped Beginnings, The family, Out of Egypt, The wilderness |
| Family tree | `/tree` | Adam to Moses and the twelve tribes |
| When & where | `/when-where` | One page: story strip, map, who was alive, what the neighbors were doing |
| Names | `/names` | What the names mean, and what the story does with them |
| Neighbors | `/neighbors` | Who else was around: Egypt, Canaan, Mesopotamia, Midian, Moab and the rest |
| Questions | `/questions`, `/questions/[slug]` | The mysteries, asked and answered |
| The tellers | `/tellers` | The six voices behind the filter: what each one's texts are, roughly when they were written, and what they care about |
| After the Torah | `/after` | Existing stories and eras, Joshua to 70 CE; linked from the footer and the end of the Torah path |
| Sources | `/sources` | Existing page, linked from the footer |

Existing entity pages (`/people/…`, `/places/…`, `/events/…`, `/peoples/…`, `/deities/…`) and `/eras/[slug]` keep their URLs. `/web`, `/connections`, `/browse`, `/timeline`, `/map` and `/eras` are removed and redirect to the nearest new page (`/tree`, `/tree`, `/after`, `/when-where`, `/when-where`, `/after`). Search stays, and also covers questions.

### Story page

```
THE FLOOD                                   Genesis 6–9
One-sentence version.
WHO  Noah, Shem, Ham, Japheth    WHERE  Ararat
WHEN Torah's count: year 1656  |  History: no agreed date

[Scenes: 3–6 short steps; the map follows the scene in view]

HOW OTHERS TELL IT   [Jewish][Christian][Qur'an][Neighbors][Scholars]
  Same: …      Different: …      Sources

REMEMBER  three lines
CHECK YOURSELF  three questions; tap to reveal
<- previous story     how it leads to the next ->
```

Each scene is 40–90 words. The long essays that already exist stay available as "Read more".

### Family tree

Centered on one person, showing parents, partners, children and siblings; tap to move. A "whole line" view shows Adam to Moses with branches folded. A card shows name meaning, lifespan as the Torah gives it, the stories they appear in and the one thing to remember. "How are they related?" takes two people and returns the path in words. Tree data covers everyone named in the direct line from Adam to Moses, plus the partners, siblings and children who appear in the 14 stories. The twelve tribes and their mothers are included.

### When & where

Pick a story from an ordered strip. The page shows two separately labelled clocks:

- **The Torah's own count**, in years from Adam, worked out from the ages in the Hebrew (Masoretic) text. It answers "who was alive at the same time". Each year is marked *stated* (added up from given ages) or *worked out by tradition*. Example: Isaac's age at the Binding is not in the Torah; 37 is rabbinic. The Exodus is 2448 on the rabbinic reading and later if the 430 years are all counted in Egypt.
- **History's dates**, as BCE ranges from the existing early and late frameworks. It drives "what the neighbors were doing". Where there is no agreed date (everything before Abraham), it says so and shows no neighbors at that year. The patriarchs carry the existing "tradition's math" warning.

The two clocks never share an axis. The map covers Egypt to Mesopotamia and Ararat. Places of unknown location, such as Eden and Sinai, are drawn as uncertain areas with the main candidates, not pins.

### Names

The Torah explains many of its own names, so this page teaches the people through them. Each entry gives the Hebrew, how to say it, the meaning the Torah gives with its verse, and what language scholars say when that differs (Moses: "drawn out" in Exodus, Egyptian "born of" to scholars). Three groupings: names the Torah explains; people who are renamed (Abram to Abraham, Sarai to Sarah, Jacob to Israel, Hoshea to Joshua); and the same person across traditions (Abraham, Ibrahim). Place names such as Bethel, Babel and Beersheba are included. The same data feeds the tree cards.

### Neighbors

One short entry per people: who they were, where, what is known of them outside the Torah, how the Torah says they are related to Israel (Moab and Ammon through Lot, Edom through Esau, Midian through Keturah), and which stories they appear in. It also holds the neighbors' own stories that echo the Torah. It builds on the existing peoples and deities content.

### The tellers

A short page that keeps the filter honest: for each voice, its main texts, when they were written as far as is known, and how that compares with the events they describe. For the Torah's own date it gives both the traditional and the scholarly view.

### Questions

Each card has the question, a two-sentence answer, how settled it is (*widely agreed*, *debated*, *cannot be known*, *a matter of faith*), and positions grouped by voice with the best evidence for each. First set: Was there an Exodus? Where is Mount Sinai? Who wrote the Torah? How did El become God? Which son was on the altar? Is the flood story older than Genesis? Did Moses live, and why an Egyptian name? Who was the pharaoh?

## The filter

A control at the top of Stories, Tree, When & where, Names, Neighbors and Questions: **Torah alone**, **Torah and one other voice**, or **All**. The Torah is always shown. The choice is kept in the URL (`?voice=`) and follows internal links. Default: All.

- Stories: which retelling is open.
- Tree: adds that tradition's name for a person and its differences (Ibrahim; the line through Ishmael).
- When & where: adds that tradition's places (Mecca) or, for Neighbors, their texts with dates.
- Names: shows that tradition's form of the name and its explanation.
- Neighbors: opens what that voice says about the people.
- Questions: opens that voice's position first.

"Neighbors" means ancient texts from surrounding cultures, such as Gilgamesh, Atrahasis, the Sargon birth legend and the Merneptah Stele. Modern retellings are out of scope.

## Data

Extends the current schema; nothing existing is dropped.

- **Voice** is derived for every claim, with an optional explicit `voice` to override:
  1. `assertedBy: tradition:x` gives that tradition.
  2. Provenance `scholarly` or `archaeology` gives scholars.
  3. Any citation to the five Torah books, with provenance `biblical`, gives Torah.
  4. New Testament sources give Christian; the rest of the Hebrew Bible, Josephus and the Talmud give Jewish; the Qur'an gives Islamic.
  5. Extra-biblical claims citing an inscription or ancient neighbor text give Neighbors.
  6. Anything else is a lint warning and needs an explicit value.
- **Story** gains optional Torah fields: order, group, reference, one-line version, narrated scenes, torah-year, retellings, remember, check-yourself, link to the next story. Stories still hold no facts of their own: each scene and retelling lists the claim ids it rests on, and the linter rejects one with none or an unknown id.
- **Person** gains optional gender, and Torah birth year and lifespan with a verse and a stated/tradition marker. Parent links use the existing `descent` relationship with `kinship`, which existing edges such as Abraham to Isaac lack and need.
- **Names**: people and places gain an optional name entry (Hebrew, pronunciation, the Torah's meaning with its verse, the linguistic view with its source, former names, names in other traditions). This replaces a bare "name meaning" field.
- **Question** is a new content type in `content/questions/`.
- New sources are added for neighbor texts, New Testament books and rabbinic works as cited. A citation is only added after its passage has been checked. Quotations use public-domain translations (JPS 1917, KJV, Pickthall) or paraphrase.

## Look and voice

Keep the existing limestone, lapis and bronze palette and typefaces. Each voice gets a name and an icon as well as a color, so color is never the only signal. It must work on a phone, by keyboard, and in dark mode. New writing is plain and short: explain each unfamiliar term at first use, and no jokes at a tradition's expense.

## Order of work

1. **First slice:** data changes, filter, all the pages in the site map, the tree from Adam to Moses, and the Flood, Binding and Exodus stories. The other 11 stories appear on the path as "coming". Four questions: which son, was there an Exodus, is the flood story older, how did El become God.
   **Stop for the owner to use it.**
2. **The rest:** Creation and Eden; Cain and Abel; Babel; Abraham's call with Hagar and Ishmael; Sodom; Jacob and Esau; Jacob, Leah and Rachel; Joseph; Sinai and the golden calf; the wilderness (spies, Korah, Balaam); the death of Moses. Remaining questions.
3. **Clean up:** delete replaced pages and components and their tests; update the README and the `/ask` skill.

## Constraints

- Next.js 16, React 19 and Tailwind 4, already in place. Static, with no database.
- Content lint, type check and tests pass at each step. Tests for removed pages go with those pages; tests for the content core stay.
- Work stays on the local `torah` branch. Nothing is pushed or deployed until the owner asks.

## Left to the builder

Component structure, field names, map drawing method, tree layout, transitions, exact scene breaks and wording.
