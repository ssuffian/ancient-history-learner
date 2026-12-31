// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import CustomsPage from "@/app/customs/page";
import CustomPage from "@/app/customs/[id]/page";
import BranchesPage from "@/app/branches/page";
import { SiteFooter } from "@/components/SiteFooter";

vi.mock("next/navigation", () => ({ usePathname: () => "/", notFound: () => { throw new Error("not found"); } }));
afterEach(cleanup);

it.each([
  ["customs", () => CustomsPage()],
  ["food", () => CustomPage({ params: Promise.resolve({ id: "food" }) })],
  ["branches", () => BranchesPage()],
] as const)("the %s page says at the top that it is a simplification by AI", async (_, page) => {
  render(await page());
  const note = screen.getByRole("complementary", { name: "About this page" });
  expect(note.textContent).toMatch(/simplification.*summarized by AI/);
});
it("the footer of every page says that AI wrote most of the text", () => {
  render(<SiteFooter />);
  expect(screen.getByRole("contentinfo").textContent).toContain("written by AI");
});
