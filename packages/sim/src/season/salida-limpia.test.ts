import { loadSeasonContent } from "@falconess/content";
import { describe, expect, it } from "vitest";
import { RULESET_V4, RULESET_V5 } from "../rulesets/index.js";
import { WORKSHOP } from "../rulesets/v5/constants.js";
import type { SimContext } from "./context.js";
import { skillAvailable, skillCost } from "./workshop.js";

/**
 * F-10.1 (plan F-10, owner 2026-12-14): in the v5, Salida limpia was worth +5,4 m and its gold
 * Largada de rayo +11,7 m against ≈ 1 m for a generic white of 100 points (informe-v5-doradas.md
 * §Desvíos). The v4 also sells `clean-start`, so the v5 races its own version, `clean-start-v5`
 * (accel 0.05 for 30 ticks, ≈ 1,0 m), and the gold sits on it (accel 0.1 for 35 ticks, ≈ 2,3 m).
 */

const V5: SimContext = { ruleset: RULESET_V5, content: loadSeasonContent("v5") };
const V4: SimContext = { ruleset: RULESET_V4, content: loadSeasonContent("v4") };
const START = { falconessId: "peregrina", skillHints: {} };

const effectOf = (ctx: SimContext, id: string) => {
  const s = ctx.content.skills.get(id);
  return s?.kind === "active" ? s.effect : undefined;
};

describe("F-10.1: Salida limpia and Largada de rayo in the v5", () => {
  it("the v5 retires clean-start and sells clean-start-v5 at a generic white's price", () => {
    expect(skillAvailable(V5, "clean-start")).toBe(false);
    expect(skillAvailable(V5, "clean-start-v5")).toBe(true);
    expect(effectOf(V5, "clean-start-v5")).toMatchObject({ accel: 0.05, durationTicks: 30 });
    expect(WORKSHOP.skillPrices?.["clean-start-v5"]).toBe(100);
    expect(skillCost(V5, START, "clean-start-v5")).toBe(100);
  });

  it("Largada de rayo is the gold of clean-start-v5, at half its old acceleration and less", () => {
    const gold = V5.content.skills.get("clean-start-gold");
    expect(gold?.upgradeOf).toBe("clean-start-v5");
    expect(effectOf(V5, "clean-start-gold")).toMatchObject({ accel: 0.1, durationTicks: 35 });
  });

  it("the kits and the crews' hints name the v5 version", () => {
    for (const f of ["peregrina", "alcotana", "chimanga"]) {
      const kit = V5.content.getFalconess(f).skillKit ?? [];
      expect(kit, f).toContain("clean-start-v5");
      expect(kit, f).not.toContain("clean-start");
    }
    for (const m of ["koryu", "steinhaus", "boneyard"]) {
      const hints = V5.content.getManufacturer(m).crew.hints ?? [];
      expect(hints, m).toContain("clean-start-v5");
      expect(hints, m).not.toContain("clean-start");
    }
  });

  it("the v4 keeps clean-start as it was and never sees the v5 version", () => {
    expect(skillAvailable(V4, "clean-start")).toBe(true);
    expect(skillAvailable(V4, "clean-start-v5")).toBe(false);
    expect(effectOf(V4, "clean-start")).toMatchObject({ accel: 0.3, durationTicks: 30 });
  });
});
