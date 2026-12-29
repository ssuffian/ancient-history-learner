# Overheard: search that answers — design

**Status:** waiting for Steve’s approval

## Why

Steve hears a name, a story or a phrase and wants to type it in and find out what it is. Today’s search box matches page titles. Of 43 test phrases, 15 gave a useful answer, 6 gave a wrong guess and 22 gave nothing. Many of the misses are already explained on the site.

## Goals

- Type what you heard, even misspelled, and read a short answer without leaving the results.
- Then see where it appears: stories (down to the scene), people, places, questions.
- Cover the references people really drop, even when no story here tells them yet.
- Lead from a card into a question worth discussing, and back.

**Not now:** live AI answers, saving what people search for, new full-length questions.

**It fails if** it guesses wrongly with confidence, or names people without explaining them.

## Approaches considered

1. **Written cards (picked by Steve).** Free to run, sourced and checked. Rare things can still miss.
2. **Live AI answers.** Handles almost anything. Costs money per search, needs a server, can be wrong.
3. **Cards, then AI on a miss.** Can be added later without redoing this.

## Design

**Cards.** New file `content/torah/cards.yaml`, about 150 cards: `id`, `term`, `also` (other spellings and the phrases people say), `text` (2–4 plain sentences), `cites` (at least one, with a checked passage), and links to `stories`, `people`, `questions` and other cards. Glossary words, names, people, places, works, neighbors, holidays and portions become answers from the content they already have; none of it is copied.

What gets a card: Bible stories we do not tell yet (Babel, Jonah, Job, Samson, Daniel), sayings (“split the baby”, “an eye for an eye”, “the writing on the wall”), beings and legends (Lilith, Leviathan), Jewish life and learning (Shabbat, Kabbalah, Maimonides), and names from Christianity and Islam that touch these stories.

**Search page.** `/search?q=…`, so a search can be linked and shared. A search box also goes on the home page. The ⌘K box stays, shows the top answer, and offers “See all results”.

    [ split the baby                         ]

    Solomon and the two mothers
    Two women claim one baby. King Solomon orders it cut in half …
    1 Kings 3:16-28
    Appears in   The Succession
    Talk about it   (a question, when one is linked)

    Also mentioned in
    Story · scene title · the sentence, with the words marked

**Matching.** Exact term or phrase first, then the start of a word, then all the words in any order, then a close spelling. Short words need a closer spelling, so “Job” never becomes “Joab”. On a true miss the page says so plainly and does not offer David, Solomon and Abraham.

**Questions.** The Questions page is the site’s version of Family Mysteries.
- Cards and questions link to each other in both directions.
- The 64 “talk about it” questions now on the calendar pages are listed on the Questions page too, under the 4 full ones, and can be searched.
- Next project: more full questions with each side explained. Cards give those questions their background.

**Speed.** The index is one file, fetched when someone first searches. Today about 77 KB of it is built into every page; that goes away.

## Checks

- The 43 phrases become a test, each with the answer it must give.
- The build fails if a card lacks a source, links to something missing, or shares a term with another card.
- Cards follow `docs/style-guide.md`: every name is explained where it first appears.

## Builder’s calls

The file format, the ranking numbers, the final list of cards, and retiring `src/lib/concepts.ts` into card `also` lines.
