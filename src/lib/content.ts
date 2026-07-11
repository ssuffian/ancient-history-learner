import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import * as yaml from "js-yaml";
import { Agent, Entity, Era, Framework, Source, Story } from "./schema";

export interface LoadedEntity { entity: Entity; body: string; filePath: string; }
export interface LoadedStory { story: Story; body: string; filePath: string; }
export interface LoadedEra { era: Era; body: string; filePath: string; }
export interface KnowledgeBase {
  entities: Map<string, LoadedEntity>;
  sources: Map<string, Source>;
  agents: Map<string, Agent>;
  frameworks: Map<string, Framework>;
  stories: Map<string, LoadedStory>;
  eras: Map<string, LoadedEra>;
}

const DIR_TYPE: Record<string, string> = {
  people: "person", peoples: "people", places: "place", events: "event", deities: "deity",
};

async function listFiles(dir: string, ext: string): Promise<string[]> {
  try {
    const names = await fs.readdir(dir);
    return names.filter((n) => n.endsWith(ext)).map((n) => path.join(dir, n));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw e;
  }
}

export async function loadKnowledgeBase(root = process.cwd()): Promise<KnowledgeBase> {
  const contentRoot = path.join(root, "content");
  const entities = new Map<string, LoadedEntity>();
  const sources = new Map<string, Source>();
  const agents = new Map<string, Agent>();
  const frameworks = new Map<string, Framework>();
  const stories = new Map<string, LoadedStory>();
  const eras = new Map<string, LoadedEra>();

  for (const [dir, expectedType] of Object.entries(DIR_TYPE)) {
    for (const file of await listFiles(path.join(contentRoot, dir), ".mdx")) {
      const raw = await fs.readFile(file, "utf8");
      const { data, content } = matter(raw);
      const parsed = Entity.safeParse(data);
      if (!parsed.success) {
        throw new Error(`Invalid entity in ${file}:\n${parsed.error.message}`);
      }
      const entity = parsed.data;
      if (entity.type !== expectedType) {
        throw new Error(`${file}: type "${entity.type}" does not match directory "${dir}" (expected "${expectedType}")`);
      }
      entities.set(entity.id, { entity, body: content.trim(), filePath: file });
    }
  }

  for (const file of await listFiles(path.join(contentRoot, "sources"), ".yaml")) {
    const raw = await fs.readFile(file, "utf8");
    const parsed = Source.safeParse(yaml.load(raw));
    if (!parsed.success) throw new Error(`Invalid source in ${file}:\n${parsed.error.message}`);
    sources.set(parsed.data.id, parsed.data);
  }

  for (const file of await listFiles(path.join(contentRoot, "agents"), ".yaml")) {
    const raw = await fs.readFile(file, "utf8");
    const parsed = Agent.safeParse(yaml.load(raw));
    if (!parsed.success) throw new Error(`Invalid agent in ${file}:\n${parsed.error.message}`);
    agents.set(parsed.data.id, parsed.data);
  }

  for (const file of await listFiles(path.join(contentRoot, "frameworks"), ".yaml")) {
    const raw = await fs.readFile(file, "utf8");
    const parsed = Framework.safeParse(yaml.load(raw));
    if (!parsed.success) throw new Error(`Invalid framework in ${file}:\n${parsed.error.message}`);
    frameworks.set(parsed.data.id, parsed.data);
  }

  for (const file of await listFiles(path.join(contentRoot, "stories"), ".mdx")) {
    const raw = await fs.readFile(file, "utf8");
    const { data, content } = matter(raw);
    const parsed = Story.safeParse(data);
    if (!parsed.success) throw new Error(`Invalid story in ${file}:\n${parsed.error.message}`);
    const story = parsed.data;
    if (stories.has(story.id))
      throw new Error(`Duplicate story id "${story.id}" in ${file}`);
    stories.set(story.id, { story, body: content.trim(), filePath: file });
  }

  for (const file of await listFiles(path.join(contentRoot, "eras"), ".mdx")) {
    const raw = await fs.readFile(file, "utf8");
    const { data, content } = matter(raw);
    const parsed = Era.safeParse(data);
    if (!parsed.success) throw new Error(`Invalid era in ${file}:\n${parsed.error.message}`);
    const era = parsed.data;
    if (eras.has(era.id))
      throw new Error(`Duplicate era id "${era.id}" in ${file}`);
    eras.set(era.id, { era, body: content.trim(), filePath: file });
  }

  return { entities, sources, agents, frameworks, stories, eras };
}
