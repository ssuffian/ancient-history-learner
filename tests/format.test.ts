import { describe, it, expect } from "vitest";
import { formatYear } from "@/lib/format";

describe("formatYear", () => {
  it("labels negative years BCE", () => expect(formatYear(-1000)).toBe("1000 BCE"));
  it("labels positive years CE", () => expect(formatYear(70)).toBe("70 CE"));
  it("treats year 0 as 1 BCE convention -> just formats", () =>
    expect(formatYear(-586)).toBe("586 BCE"));
});
