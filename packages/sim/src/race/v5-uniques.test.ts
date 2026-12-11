import { loadSeasonContent } from "@falconess/content";
import type { Position, RunInput } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { RULESET_V4, RULESET_V5 } from "../rulesets/index.js";
import { startSeason } from "../season/start.js";
import { skillAvailable, uniqueSkillsOf } from "../season/workshop.js";
import { freezeSkill, raceSkillId, skillsForRace } from "./entry.js";
import { distanceOfLength, flightOf } from "./flight.js";

/**
 * F-8b.1 (ADR-0028 §8, plan approved by the owner on 2026-12-11): the five Falconess with no
 * unique get one, of the v5 only, each with its role, and its inherited version (ADR-0020 §4).
 * A v4 season of theirs still starts with none.
 */

const UNIQUES = {
  lanaria: "lanner-snap",
  primilla: "kestrel-break",
  chimanga: "chimango-rest",
  azora: "azure-glide",
  mixta: "mixed-arc",
} as const;

const POSITIONS: readonly Position[] = ["lead", "pack", "stalk", "closer"];
const v5 = { ruleset: RULESET_V5, content: loadSeasonContent("v5") };
const v4 = { ruleset: RULESET_V4, content: loadSeasonContent("v4") };
const lengthMm = (id: string) =>
  v5.content.getCourse(id).segments.reduce((a, sg) => a + sg.length, 0) * 1000;

const start = (falconessId: string): Extract<RunInput, { kind: "start" }> => ({
  kind: "start",
  falconessId,
  hangar: ["shiden", "mule", "kite", "falke"],
  parents: [],
});

describe("the five new uniques (F-8b.1)", () => {
  it("are SSR uniques of the v5 only, each with its inherited version at 60 %", () => {
    for (const [owner, id] of Object.entries(UNIQUES)) {
      const u = v5.content.getSkill(id);
      if (u.kind !== "active") throw new Error(`${id} is not active`);
      expect(u.uniqueTo, id).toBe(owner);
      expect(u.rarity, id).toBe("SSR");
      expect(u.cost, id).toBe(0);
      expect(u.rulesets, id).toEqual(["v5"]);
      expect(skillAvailable(v5, id), id).toBe(true);
      expect(skillAvailable(v4, id), id).toBe(false);

      const h = v5.content.getSkill(`${id}-inherited`);
      if (h.kind !== "active") throw new Error(`${id}-inherited is not active`);
      expect(h.inheritOf, id).toBe(id);
      expect(h.uniqueTo, id).toBe(owner);
      expect(h.rulesets, id).toEqual(["v5"]);
      expect(h.trigger, id).toEqual(u.trigger);
      expect(h.effect.speed, id).toBe(Math.round(u.effect.speed * 600) / 1000);
      expect(h.effect.accel, id).toBe(Math.round(u.effect.accel * 600) / 1000);
      expect(h.effect.energyRefund, id).toBe(Math.round((u.effect.energyRefund * 600) / 1000));
      expect(h.effect.durationTicks, id).toBe(u.effect.durationTicks);
      // another Falconess races the inherited version
      expect(raceSkillId(v5.content, "peregrina", id), id).toBe(`${id}-inherited`);
    }
  });

  it("start learned in a v5 season of their owner, and a v4 season has none", () => {
    for (const [owner, id] of Object.entries(UNIQUES)) {
      const f = v5.content.getFalconess(owner);
      expect(f.uniqueSkills, owner).toEqual([id]);
      expect(startSeason(v5, "u5", start(owner)).learnedSkills, owner).toEqual([id]);
      expect(startSeason(v4, "u5", start(owner)).learnedSkills, owner).toEqual([]);
      expect(uniqueSkillsOf(v4, v4.content.getFalconess(owner)), owner).toEqual([]);
    }
  });

  it("enter a race only in their condition", () => {
    const F = flightOf(RULESET_V5);
    if (F === null) throw new Error("v5 has flight constants");
    for (const id of Object.values(UNIQUES)) {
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

  it("each has the trigger of its role", () => {
    const t = (id: string) => {
      const s = v5.content.getSkill(id);
      if (s.kind !== "active") throw new Error(id);
      return s;
    };
    // Lanaria: a short, strong burst in the final from the back
    expect(t(UNIQUES.lanaria).trigger.phase).toBe("final");
    expect(t(UNIQUES.lanaria).trigger.positionRange?.[0]).toBeGreaterThanOrEqual(0.5);
    // Primilla: out of the middle of the field in the final, with acceleration
    expect(t(UNIQUES.primilla).trigger.positionRange).toEqual([0.3, 0.7]);
    expect(t(UNIQUES.primilla).effect.accel).toBeGreaterThan(0);
    // Chimanga: energy back in the middle, running in the Pack
    expect(t(UNIQUES.chimanga).trigger.runningPosition).toBe("pack");
    expect(t(UNIQUES.chimanga).effect.energyRefund).toBeGreaterThan(0);
    // Azora: a long, moderate speed from the back
    expect(t(UNIQUES.azora).effect.durationTicks).toBeGreaterThan(
      t(UNIQUES.lanaria).effect.durationTicks,
    );
    expect(t(UNIQUES.azora).effect.speed).toBeLessThan(t(UNIQUES.lanaria).effect.speed);
    // Mixta: a little speed on each curve
    expect(t(UNIQUES.mixta).trigger.segment).toBe("curves");
    expect(t(UNIQUES.mixta).trigger.once).toBe(false);
  });
});
