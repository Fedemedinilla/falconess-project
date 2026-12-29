import { floorDiv } from "@falconess/rng";
import type { RaceSkill } from "@falconess/schema";
import type { Ruleset } from "../rulesets/index.js";

/**
 * ADR-0054: a wide repertoire. In a season whose `start` carries `wideRepertoire`, every skill she
 * learns past the `from`-th makes all of hers stronger. The one place that says by how much: the
 * race and the screens read it here.
 */

/** ‰ every skill of hers works at with `learned` skills: 1000 up to `from`, then `stepPm` more each. */
export function widePm(ruleset: Ruleset, learned: number): number {
  const K = ruleset.skills?.wide;
  if (K === undefined)
    throw new Error(`ruleset ${ruleset.version} has no wideRepertoire (ADR-0054)`);
  return Math.min(K.maxPm, 1000 + K.stepPm * Math.max(0, learned - K.from));
}

/** A frozen skill at `pm` ‰: its speed, acceleration and energy, never how long it lasts. */
export function strengthen(skill: RaceSkill, pm: number): RaceSkill {
  if (pm === 1000) return skill;
  const at = (v: number) => floorDiv(v * pm, 1000);
  const { effect } = skill;
  return {
    ...skill,
    effect: {
      ...effect,
      speedMms: at(effect.speedMms),
      accelMms2: at(effect.accelMms2),
      energyRefundMilli: at(effect.energyRefundMilli),
    },
  };
}
