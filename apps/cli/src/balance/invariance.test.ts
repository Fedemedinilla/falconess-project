/**
 * B8 «lo viejo no se mueve» (ADR-0010): the groups it gates and their references. Before the v5
 * becomes the current ruleset (F-10.9), the v4 is gated like the v3 was before the v4 (ADR-0027
 * step 4): its logs and its reference-policy seasons, recorded on the commit before.
 */
import { readFileSync } from "node:fs";
import { loadSeasonContent } from "@falconess/content";
import { describe, expect, it } from "vitest";
import { baseGroup, GATED_GROUPS, SEASON_FALCONESS } from "./invariance.js";

const REFS = JSON.parse(readFileSync(new URL("./invariance.json", import.meta.url), "utf8")) as {
  full: Record<string, string>;
  quick: Record<string, string>;
};

describe("B8 gated groups", () => {
  it("gates the v4 logs and seasons (F-10.9a)", () => {
    expect(GATED_GROUPS).toContain("v4");
    expect(GATED_GROUPS).toContain("v4-seasons");
  });

  it("plays seasons of the whole roster in every frozen version (ADR-0039)", () => {
    // the letters, growth, passive and unique of a Falconess live in content every version reads:
    // editing one that no season plays moved old saves with B8 at 0 bytes
    for (const v of ["v2", "v3", "v4"]) {
      const played = GATED_GROUPS.filter((g) => baseGroup(g) === v)
        .flatMap((g) => SEASON_FALCONESS[g] ?? [])
        .sort();
      expect(played, v).toEqual([...loadSeasonContent(v).falconess.keys()].sort());
    }
  });

  it("races the frozen flight engines up to the cap of 1200 (ADR-0039)", () => {
    expect(GATED_GROUPS).toContain("v3-high");
    expect(GATED_GROUPS).toContain("v4-high");
  });

  it("has a full and a quick reference for every gated group, and none more", () => {
    expect(Object.keys(REFS.full).sort()).toEqual([...GATED_GROUPS].sort());
    expect(Object.keys(REFS.quick).sort()).toEqual([...GATED_GROUPS].sort());
    for (const g of GATED_GROUPS) {
      expect(REFS.full[g]).toMatch(/^[0-9a-f]{24}$/);
      expect(REFS.quick[g]).toMatch(/^[0-9a-f]{24}$/);
    }
  });
});
