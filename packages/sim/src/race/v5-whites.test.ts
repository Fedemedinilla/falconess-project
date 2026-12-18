import { loadSeasonContent } from "@falconess/content";
import type { Position } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { RULESET_V4, RULESET_V5 } from "../rulesets/index.js";
import { skillAvailable } from "../season/workshop.js";
import { freezeSkill, skillsForRace } from "./entry.js";
import { distanceOfLength, flightOf } from "./flight.js";

/**
 * F-7c.1 (ADR-0028 §7): the 15 white skills of the v5, the real content. They exist only in the
 * v5, each enters a race only in its position or distance, and none lasts over the cap on the
 * longest course.
 */

const WHITES = [
  "lead-breath",
  "pack-breath",
  "stalk-breath",
  "closer-breath",
  "curve-breath",
  "long-reserve",
  "lead-kick",
  "pack-kick",
  "stalk-kick",
  "closer-kick",
  "sprint-kick",
  "mile-kick",
  "medium-kick",
  "long-kick",
  "stalk-break",
] as const;

const POSITIONS: readonly Position[] = ["lead", "pack", "stalk", "closer"];
const v5 = { ruleset: RULESET_V5, content: loadSeasonContent("v5") };
const v4 = { ruleset: RULESET_V4, content: loadSeasonContent("v4") };
const lengthMm = (id: string) =>
  v5.content.getCourse(id).segments.reduce((a, sg) => a + sg.length, 0) * 1000;

describe("the v5 white skills (F-7c.1)", () => {
  it("are generic R actives of the v5 only, sold in the workshop", () => {
    for (const id of WHITES) {
      const s = v5.content.getSkill(id);
      expect(s.kind, id).toBe("active");
      expect(s.rarity, id).toBe("R");
      expect(s.uniqueTo, id).toBeUndefined();
      expect(s.upgradeOf, id).toBeUndefined();
      expect(s.rulesets, id).toEqual(["v5"]);
      expect(s.cost, id).toBeGreaterThan(0);
      expect(skillAvailable(v5, id), id).toBe(true);
      expect(skillAvailable(v4, id), id).toBe(false);
    }
  });

  it("enter a race only in their position and on their distance", () => {
    const F = flightOf(RULESET_V5);
    if (F === null) throw new Error("v5 has flight constants");
    for (const id of WHITES) {
      const s = v5.content.getSkill(id);
      if (s.kind !== "active") throw new Error(id);
      const frozen = freezeSkill(v5.content, id);
      for (const course of v5.content.courses.values()) {
        const L = lengthMm(course.id);
        for (const p of POSITIONS) {
          const ok =
            (s.trigger.runningPosition ?? p) === p &&
            (s.trigger.distance ?? distanceOfLength(F, L)) === distanceOfLength(F, L);
          const entered = skillsForRace(RULESET_V5, v5.content, [frozen], p, L);
          expect(entered.length, `${id} ${course.id} ${p}`).toBe(ok ? 1 : 0);
        }
      }
    }
  });

  it("every distance has its kick and every position its breath and kick", () => {
    const by = (key: "runningPosition" | "distance", phase: string) =>
      new Set(
        WHITES.map((id) => v5.content.getSkill(id))
          .filter((s) => s.kind === "active" && s.trigger.phase === phase)
          .map((s) => (s.kind === "active" ? s.trigger[key] : undefined))
          .filter((x) => x !== undefined),
      );
    // F-10.3 (owner 2026-12-15): Ahorro de cola, the closer's breath, refunds in the final
    expect([...by("runningPosition", "middle")].sort()).toEqual(
      POSITIONS.filter((p) => p !== "closer").sort(),
    );
    expect([...by("runningPosition", "final")].sort()).toEqual([...POSITIONS].sort());
    expect([...by("distance", "final")].sort()).toEqual(["long", "medium", "mile", "sprint"]);
  });
});

const GOLDS = [
  "curve-breath-gold",
  "pack-breath-gold",
  "closer-breath-gold",
  "lead-kick-gold",
  "closer-kick-gold",
  "medium-kick-gold",
  "stalk-break-gold",
  "clean-start-gold",
] as const;

describe("the v5 gold skills (F-7c.2)", () => {
  it("each upgrades its white in the v5 only: same trigger, a stronger effect, a higher price", () => {
    for (const id of GOLDS) {
      const g = v5.content.getSkill(id);
      if (g.kind !== "active" || g.upgradeOf === undefined) throw new Error(id);
      const w = v5.content.getSkill(g.upgradeOf);
      if (w.kind !== "active") throw new Error(g.upgradeOf);
      expect(g.rulesets, id).toEqual(["v5"]);
      expect(skillAvailable(v5, id), id).toBe(true);
      expect(skillAvailable(v4, id), id).toBe(false);
      expect(g.trigger, id).toEqual(w.trigger);
      expect(g.cost, id).toBeGreaterThan(w.cost);
      const power = (s: typeof g) =>
        [s.effect.energyRefund, s.effect.speed, s.effect.accel] as const;
      const [gr, gs, ga] = power(g);
      const [wr, ws, wa] = power(w);
      expect(gr >= wr && gs >= ws && ga >= wa, id).toBe(true);
      expect(gr > wr || gs > ws || ga > wa, id).toBe(true);
    }
  });

  it("never has two golds over one white", () => {
    const over = GOLDS.map((id) => v5.content.getSkill(id).upgradeOf);
    expect(new Set(over).size).toBe(GOLDS.length);
  });
});
