import { loadSeasonContent } from "@falconess/content";
import { describe, expect, it } from "vitest";
import { RULESET_V5 } from "../rulesets/index.js";
import type { SimContext } from "./context.js";

/**
 * F-10.3 (plan F-10, owner 2026-12-15). Front 5 of the plan: Suspensión en el pelotón, Cernícala's
 * unique, was worth 0,70 m in her Stalk against 1,88 m for the median unique in its owner's home
 * position: an energy refund in the middle phase serves the Lead and the Pack (1,29 / 1,37 m), not
 * the Stalk. The first F-10.3 card moves it to the final phase with 20 of energy (1,32 m in Stalk),
 * and its inherited version keeps 60 % of the effect (12).
 */

const V5: SimContext = { ruleset: RULESET_V5, content: loadSeasonContent("v5") };

const active = (id: string) => {
  const s = V5.content.skills.get(id);
  if (s?.kind !== "active") throw new Error(`${id} is not an active skill`);
  return s;
};

describe("F-10.3: refunds that pay their price in the v5", () => {
  it("Suspensión en el pelotón refunds 20 of energy in the final, mid-field", () => {
    expect(active("wind-hover-v5").trigger).toMatchObject({
      phase: "final",
      positionRange: [0.3, 0.7],
    });
    expect(active("wind-hover-v5").effect).toMatchObject({ energyRefund: 20 });
    expect(active("wind-hover-v5-inherited").trigger).toEqual(active("wind-hover-v5").trigger);
    expect(active("wind-hover-v5-inherited").effect).toMatchObject({ energyRefund: 12 });
  });
});
