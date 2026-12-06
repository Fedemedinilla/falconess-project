import { getRuleset, TECHNIQUE_OFF, techniqueOf } from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { balanceRuleset, DRAFTS } from "./drafts.js";

describe("balance drafts (stats-con-verbo.md)", () => {
  it("a plain version is its ruleset, untouched", () => {
    expect(balanceRuleset("v3")).toBe(getRuleset("v3"));
    expect(balanceRuleset("v2")).toBe(getRuleset("v2"));
    expect(techniqueOf(balanceRuleset("v3"))).toBe(TECHNIQUE_OFF);
  });

  it("a draft is v3 with its knobs and race constants, still version v3", () => {
    for (const [name, d] of Object.entries(DRAFTS)) {
      const R = balanceRuleset(`v3+${name}`);
      expect(R.version).toBe("v3");
      expect(techniqueOf(R)).toEqual({ ...TECHNIQUE_OFF, ...d.technique });
      expect(R.race).toEqual({ ...getRuleset("v3").race, ...d.race });
      expect(R.flight).toBe(getRuleset("v3").flight);
    }
  });

  it("an unknown draft throws", () => {
    expect(() => balanceRuleset("v3+nope")).toThrow(/unknown draft/);
  });
});
