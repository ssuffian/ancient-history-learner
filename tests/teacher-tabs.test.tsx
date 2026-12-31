// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import CompanionsPage from "@/app/companions/page";
import FollowersPage from "@/app/followers/page";
import RabbisPage from "@/app/rabbis/page";
import { SiteHeader } from "@/components/SiteHeader";

const path = vi.hoisted(() => ({ now: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => path.now }));
afterEach(cleanup);

describe("teachers and followers", () => {
  it.each([["/rabbis", "Rabbis", RabbisPage], ["/followers", "Followers of Jesus", FollowersPage], ["/companions", "Muhammad’s companions", CompanionsPage]] as const)("%s shows the three tabs, with its own marked in the tabs and the menu", async (href, label, Page) => {
    path.now = `${href}/`;
    render(<><SiteHeader />{await Page()}</>);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Teachers and followers");
    const tabs = within(screen.getByRole("navigation", { name: "Teachers of each religion, and its branches" })).getAllByRole("link");
    expect(tabs.map((a) => a.getAttribute("href"))).toEqual(["/rabbis", "/followers", "/companions", "/branches"]);
    expect(tabs.filter((a) => a.getAttribute("aria-current")).map((a) => a.textContent)).toEqual([label]);
    expect(screen.getByRole("link", { name: "Teachers and followers" }).getAttribute("aria-current")).toBe("page");
  });
});
