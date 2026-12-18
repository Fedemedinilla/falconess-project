import { loadSeasonContent } from "@falconess/content";
import { describe, expect, it } from "vitest";
import { RULESET_V5 } from "../rulesets/index.js";
import type { SimContext } from "./context.js";

/**
 * F-10.3 (plan F-10, owner 2026-12-15, measured again 2026-12-18 on 07f577b with the positions of
 * ADR-0029): a skill is adjusted only if it is worth less than half or more than double its
 * reference (0,72 m a white, ~1,5 m a gold, 1,88 m a unique in its owner's home position). Still
 * under half with the new positions: Ahorro de cola 0,33 and Cola de reserva 0,43 m in the Closer,
 * Zancada carroñera 0,53 m in Caracara's Pack and Suspensión en el pelotón 0,84 m in Cernícala's
 * Stalk. The owner's three cards: the closer refunds move to the final (13 and 30), Zancada goes to
 * speed 1,0 (inherited 0,6) and Suspensión to the final with 20 (inherited 12). An inherited
 * version keeps 60 % of the effect. Zancada at 1,0 still gave 0,84 m in the Pack (half is 0,94), so
 * it goes to 1,2 (0,96 m; owner via the Manager, 2026-12-18).
 */

const V5: SimContext = { ruleset: RULESET_V5, content: loadSeasonContent("v5") };

const active = (id: string) => {
  const s = V5.content.skills.get(id);
  if (s?.kind !== "active") throw new Error(`${id} is not an active skill`);
  return s;
};

describe("F-10.3: refunds that pay their price in the v5", () => {
  it("Ahorro de cola and Cola de reserva refund 13 and 30 in the final, at the back", () => {
    for (const id of ["closer-breath", "closer-breath-gold"])
      expect(active(id).trigger).toMatchObject({
        phase: "final",
        runningPosition: "closer",
        positionRange: [0.6, 1],
      });
    expect(active("closer-breath").effect).toMatchObject({ energyRefund: 13 });
    expect(active("closer-breath-gold").effect).toMatchObject({ energyRefund: 30 });
  });

  it("Zancada carroñera runs at speed 1,2 on a jump, its inherited version at 0,72", () => {
    expect(active("scavenger-stride-v5").effect).toMatchObject({ speed: 1.2, durationTicks: 90 });
    expect(active("scavenger-stride-v5-inherited").effect).toMatchObject({
      speed: 0.72,
      durationTicks: 90,
    });
  });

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
