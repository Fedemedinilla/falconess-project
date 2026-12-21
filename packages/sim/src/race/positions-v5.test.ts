import { describe, expect, it } from "vitest";
import { RULESET_V1, RULESET_V2, RULESET_V3, RULESET_V4, RULESET_V5 } from "../rulesets/index.js";

/**
 * F-10 paso 3a (ADR-0029 §P6, owner 2026-12-20, «s3 como se midió»): the stalk's middle and final
 * pace and the hold's hp drain of the v5, as measured on the guardrails; v1-v4 keep no positions.
 */
describe("the v5 position knobs (ADR-0029 §P6)", () => {
  // F-10 paso 3b.2 (ADR-0032 §5, owner 2026-12-21): the lead 987/976 and the pack 996/991
  it("the stalk runs 997 ‰ in the middle and 993 ‰ in the final; lead and pack as 3b.2 left them", () => {
    expect(RULESET_V5.positions?.pacePm).toEqual([
      [1000, 987, 976],
      [985, 996, 991],
      [965, 997, 993],
      [950, 1000, 1005],
    ]);
  });

  it("held back she drains 450 ‰ of her hp; the hold's pace and windows stay", () => {
    expect(RULESET_V5.positions?.hold).toEqual({
      cruisePm: 935,
      depthPm: 140,
      hpPm: 450,
      windowLoPm: [0, 142, 428, 714],
    });
  });

  it("v1-v4 have no position knobs (B8)", () => {
    for (const R of [RULESET_V1, RULESET_V2, RULESET_V3, RULESET_V4])
      expect(R.positions, R.version).toBeUndefined();
  });
});
