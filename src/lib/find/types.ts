/** What the search page and the ⌘K box know. Built once, as a file. */
export interface FindCite { cite: string; label: string; href?: string }
export interface FindLink { label: string; href: string }
export interface Entry {
  id: string;
  /** What it is, in a word: "Story", "Person", "Saying". */
  kind: string;
  name: string;
  /** Other names, spellings and phrases. */
  also: string[];
  /** The answer. */
  text?: string;
  hebrew?: string;
  cites?: FindCite[];
  /** Its own page. */
  href?: string;
  /** Stories it appears in. */
  stories?: FindLink[];
  /** Everything else worth opening. */
  more?: FindLink[];
  /** Breaks ties. Higher comes first. */
  weight: number;
}
/** One step of a story, for finding words inside it. */
export interface SceneText { story: string; title: string; href: string; text: string }
