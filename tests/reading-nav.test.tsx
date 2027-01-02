// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";

vi.mock("next/navigation", () => ({ usePathname: () => "/calendar/x", notFound: () => { throw new Error("not found"); } }));

import ReadingPage from "@/app/calendar/[id]/page";

afterEach(cleanup);
it.each([["shemot", "vayechi", "vaera"], ["bereshit", "vezot-haberachah", "noach"], ["vezot-haberachah", "haazinu", "bereshit"]])("leads from %s to the readings on either side, at the top and at the end", async (id, before, next) => {
  render(await ReadingPage({ params: Promise.resolve({ id }) }));
  const navs = screen.getAllByRole("navigation", { name: /^Previous and next reading/ });
  expect(navs).toHaveLength(2);
  for (const nav of navs) expect(within(nav).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual([`/calendar/${before}`, `/calendar/${next}`]);
  expect(navs[0].compareDocumentPosition(screen.getByRole("heading", { level: 1 })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});
