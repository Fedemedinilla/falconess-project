import { loadSeasonContent } from "@falconess/content";
import { describe, expect, it } from "vitest";
import { RULESET_V1, RULESET_V3 } from "../rulesets/index.js";
import { seasonFeathers } from "./feathers.js";

/**
 * ADR-0021, «Números aplicados»: the v3 season pays its own feathers table; v1 and v2 keep the
 * old one, so their recorded runs do not move a byte (B8).
 */
describe("the feathers a season pays by grade", () => {
  const v1 = { ruleset: RULESET_V1, content: loadSeasonContent("v1") };
  const v3 = { ruleset: RULESET_V3, content: loadSeasonContent("v3") };

  it("v1 pays the old table", () => {
    expect(seasonFeathers(v1, "B")).toBe(v1.content.economy?.feathersByGrade.B);
    expect(seasonFeathers(v1, "B")).toBe(1200);
  });

  it("v3 pays its own, the economy simulator's ×0.08 (economia-e0.md §7)", () => {
    expect(seasonFeathers(v3, "B")).toBe(96);
    expect(seasonFeathers(v3, "SS")).toBe(160);
    expect(seasonFeathers(v3, "G")).toBe(0);
  });
});
