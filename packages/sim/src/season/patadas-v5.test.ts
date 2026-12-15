import { loadSeasonContent } from "@falconess/content";
import { describe, expect, it } from "vitest";
import { RULESET_V4, RULESET_V5 } from "../rulesets/index.js";
import type { SimContext } from "./context.js";
import { skillAvailable } from "./workshop.js";

/**
 * F-10.2 (plan F-10, owner 2026-12-14): Escapada final and Fuga imposible fired in 31 % of the
 * Lead's races (window 0-0,15: places 1-2 of 8) and were worth +0,43 / +0,96 m against 0,72 / 1,44
 * for the other kicks of their price; Salida del pelotón and Hueco abierto were an acceleration
 * where everyone is already at speed (+0,15 / +0,23 m in Stalk). Escapada and Fuga open to the
 * front half (0-0,5: places 1-4 of 8); Salida and Hueco become speed from behind (0,6-1,0: places
 * 6-8, second F-10.2 card), so they never fire with Salto de acecho (0,3-0,7: places 4-5).
 */

const V5: SimContext = { ruleset: RULESET_V5, content: loadSeasonContent("v5") };
const V4: SimContext = { ruleset: RULESET_V4, content: loadSeasonContent("v4") };

const active = (id: string) => {
  const s = V5.content.skills.get(id);
  if (s?.kind !== "active") throw new Error(`${id} is not an active skill`);
  return s;
};

describe("F-10.2: the Lead's kick and the Stalk's break in the v5", () => {
  it("Escapada final and Fuga imposible fire in the front half of the field", () => {
    for (const id of ["lead-kick", "lead-kick-gold"])
      expect(active(id).trigger.positionRange, id).toEqual([0, 0.5]);
    expect(active("lead-kick").effect).toMatchObject({ speed: 0.6, durationTicks: 40 });
    expect(active("lead-kick-gold").effect).toMatchObject({ speed: 1.2, durationTicks: 45 });
  });

  it("Salida del pelotón and Hueco abierto are speed from behind (places 6-8), not an acceleration", () => {
    for (const id of ["stalk-break", "stalk-break-gold"]) {
      expect(active(id).trigger, id).toMatchObject({
        phase: "final",
        runningPosition: "stalk",
        positionRange: [0.6, 1],
      });
      expect(active(id).effect.accel, id).toBe(0);
    }
    expect(active("stalk-break").effect).toMatchObject({ speed: 0.6, durationTicks: 40 });
    expect(active("stalk-break-gold").effect).toMatchObject({ speed: 1.2, durationTicks: 45 });
    // Salto de acecho keeps its own window, and no place of a field of 8 falls in both
    expect(active("stalk-kick").trigger.positionRange).toEqual([0.3, 0.7]);
    const frac = (place: number) => Math.floor(((place - 1) * 1000) / 7) / 1000;
    const inRange = (id: string, place: number) => {
      const [lo, hi] = active(id).trigger.positionRange ?? [0, 1];
      return lo <= frac(place) && frac(place) <= hi;
    };
    const places = [1, 2, 3, 4, 5, 6, 7, 8];
    expect(places.filter((p) => inRange("stalk-kick", p))).toEqual([4, 5]);
    expect(places.filter((p) => inRange("stalk-break", p))).toEqual([6, 7, 8]);
    expect(places.filter((p) => inRange("lead-kick", p))).toEqual([1, 2, 3, 4]);
  });

  it("the four are the v5's alone: the v4 never sees them", () => {
    for (const id of ["lead-kick", "lead-kick-gold", "stalk-break", "stalk-break-gold"]) {
      expect(skillAvailable(V4, id), id).toBe(false);
      expect(skillAvailable(V5, id), id).toBe(true);
    }
  });
});
