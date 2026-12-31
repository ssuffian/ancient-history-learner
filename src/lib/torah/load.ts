import fs from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import * as yaml from "js-yaml";
import { z } from "zod";
import {
  Authors, Branches, Custom, Cycle, Josephus, Sundays, Book, Calendar, Card, Holiday, LaterPeriod, Neighbor, Podcast, Portion, Question, Teller, PeopleMore, Territories, Timeline, TorahName, TorahPerson, TorahPlace, TorahStory, Tradition, Word, Work, Writing, Follower, type Torah,
} from "./schema";

async function readList<T extends z.ZodType>(dir: string, file: string, item: T): Promise<z.output<T>[]> {
  const parsed = z.array(item).safeParse(yaml.load(await fs.readFile(path.join(dir, file), "utf8")));
  if (!parsed.success) throw new Error(`Invalid content in ${file}:\n${z.prettifyError(parsed.error)}`);
  return parsed.data;
}

async function readOne<T extends z.ZodType>(dir: string, file: string, shape: T): Promise<z.output<T>> {
  const parsed = shape.safeParse(yaml.load(await fs.readFile(path.join(dir, file), "utf8")));
  if (!parsed.success) throw new Error(`Invalid content in ${file}:\n${z.prettifyError(parsed.error)}`);
  return parsed.data;
}

async function readStories(dir: string) {
  const files = (await fs.readdir(path.join(dir, "stories"))).filter((f) => f.endsWith(".yaml"));
  const ready = await Promise.all(files.map(async (f) => {
    const parsed = TorahStory.safeParse(yaml.load(await fs.readFile(path.join(dir, "stories", f), "utf8")));
    if (!parsed.success) throw new Error(`Invalid story in ${f}:\n${z.prettifyError(parsed.error)}`);
    return parsed.data;
  }));
  return [...ready, ...(await readList(dir, "coming.yaml", TorahStory))].sort((a, b) => a.order - b.order);
}

/** One file for each holiday, in the order of the year. */
async function readHolidays(dir: string): Promise<Holiday[]> {
  const files = (await fs.readdir(path.join(dir, "holidays"))).filter((f) => f.endsWith(".yaml"));
  const list = await Promise.all(files.map((f) => readOne(dir, path.join("holidays", f), Holiday)));
  return list.sort((a, b) => (a.season ?? 0) - (b.season ?? 0) || a.name.localeCompare(b.name));
}

/** The Torah content layer (content/torah). Read once per request or build worker. */
/** Each Sunday’s Gospel reading, with our line on it. */
async function readSundays(dir: string) {
  const lines = await readOne(dir, "gospels.yaml", z.record(z.string(), z.string()));
  const { source, link, sundays } = Sundays.parse(JSON.parse(await fs.readFile(path.join(dir, "sundays.json"), "utf8")));
  return { source, link, list: sundays.map((s) => {
    if (!lines[s.reading]) throw new Error(`gospels.yaml has no line for ${s.reading}`);
    return { ...s, line: lines[s.reading] };
  }) };
}

export const loadTorah = cache(async (root: string = process.cwd()): Promise<Torah> => {
  const dir = path.join(root, "content", "torah");
  const [stories, later, people, names, neighbors, questions, tellers, places, portions, holidays, works, glossary, podcasts, calendar, timeline, map, books, cards, traditions, also, peoples, writings, followers, rabbis, companions, authors, josephus, cycles, customs, branches, sundays] = await Promise.all([
    readStories(dir),
    readList(dir, "later.yaml", LaterPeriod),
    readList(dir, "people.yaml", TorahPerson),
    readList(dir, "names.yaml", TorahName),
    readList(dir, "neighbors.yaml", Neighbor),
    readList(dir, "questions.yaml", Question),
    readList(dir, "tellers.yaml", Teller),
    readList(dir, "places.yaml", TorahPlace),
    readList(dir, "portions.yaml", Portion),
    readHolidays(dir),
    readList(dir, "works.yaml", Work),
    readList(dir, "glossary.yaml", Word),
    readList(dir, "podcasts.yaml", Podcast),
    fs.readFile(path.join(dir, "calendar.json"), "utf8").then((t) => Calendar.parse(JSON.parse(t))),
    readOne(dir, "timeline.yaml", Timeline),
    readOne(dir, "territories.yaml", Territories),
    readList(dir, "books.yaml", Book),
    readList(dir, "cards.yaml", Card),
    readList(dir, "traditions.yaml", Tradition),
    readOne(dir, "also.yaml", z.record(z.string(), z.array(z.string()))),
    readList(dir, "peoples.yaml", PeopleMore),
    readList(dir, "writings.yaml", Writing),
    readList(dir, "followers.yaml", Follower),
    readList(dir, "rabbis.yaml", Follower),
    readList(dir, "companions.yaml", Follower),
    readOne(dir, "authors.yaml", Authors),
    readOne(dir, "josephus.yaml", Josephus),
    readList(dir, "cycles.yaml", Cycle),
    readList(dir, "customs.yaml", Custom),
    readOne(dir, "branches.yaml", Branches),
    readSundays(dir),
  ]);
  return { stories, later, people, names, neighbors, questions, tellers, places, portions, holidays, works, glossary, podcasts, calendar, timeline, map, books, cards, traditions, also, peoples, writings, followers, rabbis, companions, authors, josephus, cycles, customs, branches, sundays };
});
