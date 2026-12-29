import { searchLink } from "../find/build";
import type { Follower, Torah } from "./schema";

/** Where each person in a tree of teachers leads: cards, holidays and other pages. */
export const followerLinks = (torah: Torah, people: Follower[]) => Object.fromEntries(people.map((p) => [p.id, [
  ...p.see.map((s) => ({ label: s, href: searchLink(s) })),
  ...p.holidays.map((id) => ({ label: torah.holidays.find((h) => h.id === id)!.name, href: `/holidays/${id}` })),
  ...p.go,
]]));
