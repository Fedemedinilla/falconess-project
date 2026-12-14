/**
 * F-10.0: `pnpm balance:barandas -- --ruleset v5` measures another flight ruleset with the same
 * gates, so each F-10 PR reports v5 while CI keeps measuring `barandas.json`'s ruleset (v4).
 */
import { getRuleset } from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { measuredRuleset, rulesetLabelSuffix } from "./barandas.js";

const exists = (v: string) => {
  try {
    getRuleset(v);
    return true;
  } catch {
    return false;
  }
};

describe("barandas --ruleset (F-10.0)", () => {
  it("without the flag measures barandas.json's ruleset", () => {
    expect(measuredRuleset("v4", "", exists)).toBe("v4");
  });

  it("with the flag measures that ruleset", () => {
    expect(measuredRuleset("v4", "v5", exists)).toBe("v5");
    expect(measuredRuleset("v4", "v3", exists)).toBe("v3");
  });

  it("refuses v1 and v2 (no flight: v2 is B6's reference) and unknown rulesets", () => {
    for (const bad of ["v1", "v2", "v9", "5", "latest"])
      expect(() => measuredRuleset("v4", bad, exists)).toThrow(/--ruleset/);
  });

  it("labels the report with the ruleset only when it is not barandas.json's", () => {
    expect(rulesetLabelSuffix("v4", "v4")).toBe("");
    expect(rulesetLabelSuffix("v4", "v5")).toBe("-v5");
  });
});
