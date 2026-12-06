import { clamp, floorDiv } from "@falconess/rng";
import type { Ruleset } from "../rulesets/index.js";

/**
 * «La Técnica ejecuta» (docs/design/stats-con-verbo.md): the knobs of a draft ruleset that give
 * technique the clean start, the re-acceleration and the clean curve. They live outside
 * `rulesets/` while they are measured (like design7's draft): a ruleset carries them as an extra
 * `technique` field, read here by shape. A ruleset without it (v1, v2, v3) gets `TECHNIQUE_OFF`,
 * whose values are v3's formulas byte for byte.
 */
export type TechniqueKnobs = {
  /**
   * Acceleration `fl(kAcc × (accK0 × 1000 + accK1Pm × T) × pwc × f, 1.2 × 10^12)` vu per tick:
   * v3 is accK0 600, accK1Pm 1000 (the brief's `0.5 + T/1200`). Pivot at T 600 keeps
   * `accK0 + accK1Pm × 600 / 1000 = 1200`.
   */
  readonly accK0: number;
  readonly accK1Pm: number;
  /**
   * The start (and recovery) dash ends at `dashUntilPm + fl(dashTechPm × (T − 600), 600)` ‰ of
   * `min(vBase, target)`, clamped to [0, dashMaxPm] (v3: dashTechPm 0, R.dashUntilPm 850).
   */
  readonly dashTechPm: number;
  readonly dashMaxPm: number;
  /**
   * ‰ of the curve skill that is technique instead of agility: the curve reads
   * `fl(A × (1000 − w) + T × w, 1000)` (v3: 0, agility alone).
   */
  readonly curvesTechPm: number;
};

/** v3's formulas: a ruleset without technique knobs. */
export const TECHNIQUE_OFF: TechniqueKnobs = {
  accK0: 600,
  accK1Pm: 1000,
  dashTechPm: 0,
  dashMaxPm: 1000,
  curvesTechPm: 0,
};

/**
 * Upper bound of each knob. With stats ≤ 2000, PW ≤ 1600, f ≤ 1500 and kAcc 400 the acceleration's
 * numerator stays below 2^53 (accK0 1200 and accK1Pm 3000: ≈ 6.9 × 10^15), and the curve weight
 * never turns agility's share negative.
 */
export const TECHNIQUE_MAX: TechniqueKnobs = {
  accK0: 1200,
  accK1Pm: 3000,
  dashTechPm: 2000,
  dashMaxPm: 1000,
  curvesTechPm: 1000,
};

/** A ruleset with technique knobs (a draft: never one of `rulesets/`). */
export type RulesetWithTechnique = Ruleset & { readonly technique: TechniqueKnobs };

/** The knobs a ruleset carries, or `TECHNIQUE_OFF`. A malformed `technique` field throws. */
export function techniqueOf(ruleset: Ruleset): TechniqueKnobs {
  if (!("technique" in ruleset)) return TECHNIQUE_OFF;
  const t: unknown = ruleset.technique;
  if (typeof t !== "object" || t === null) throw new Error("ruleset.technique is not an object");
  const knob = (k: keyof TechniqueKnobs): number => {
    const v: unknown = k in t ? Reflect.get(t, k) : undefined;
    if (typeof v !== "number" || !Number.isInteger(v) || v < 0 || v > TECHNIQUE_MAX[k])
      throw new Error(`ruleset.technique.${k} must be an integer in [0, ${TECHNIQUE_MAX[k]}]`);
    return v;
  };
  return {
    accK0: knob("accK0"),
    accK1Pm: knob("accK1Pm"),
    dashTechPm: knob("dashTechPm"),
    dashMaxPm: knob("dashMaxPm"),
    curvesTechPm: knob("curvesTechPm"),
  };
}

/** A draft: `base` with the given knobs (the rest at their v3 value). */
export function withTechnique<B extends Ruleset>(
  base: B,
  knobs: Partial<TechniqueKnobs>,
  version: string,
): B & { readonly technique: TechniqueKnobs } {
  return { ...base, version, technique: { ...TECHNIQUE_OFF, ...knobs } };
}

/**
 * Acceleration in vu per tick before the rule term:
 * `fl(kAcc × (accK0 × 1000 + accK1Pm × T) × pwc × f, 1.2 × 10^12)`; with v3's knobs it is
 * `fl(kAcc × (600 + T) × pwc × f, 1.2 × 10^9)` exactly (both sides × 1000). `TECHNIQUE_MAX`
 * keeps the numerator below 2^53.
 */
export function techAccelBriefVu(
  K: TechniqueKnobs,
  kAcc: number,
  technique: number,
  pwc: number,
  f: number,
): number {
  return Math.floor(
    (kAcc * (K.accK0 * 1000 + K.accK1Pm * technique) * pwc * f) / 1_200_000_000_000,
  );
}

/** `techAccelBriefVu` with the rule's telemetry term (13.1), as `accelVu` writes it. */
export function techAccelVu(
  K: TechniqueKnobs,
  kAcc: number,
  technique: number,
  pwc: number,
  f: number,
  accelPm: number,
): number {
  return Math.floor((techAccelBriefVu(K, kAcc, technique, pwc, f) * accelPm) / 1000);
}

/** ‰ of `min(vBase, target)` where her dash ends (v3: `dashUntilPm`). */
export function techDashUntilPm(K: TechniqueKnobs, dashUntilPm: number, technique: number): number {
  if (K.dashTechPm === 0) return dashUntilPm;
  return clamp(dashUntilPm + floorDiv(K.dashTechPm * (technique - 600), 600), 0, K.dashMaxPm);
}

/** The stat the curve reads (v3: agility). */
export function techCurveSkill(K: TechniqueKnobs, agility: number, technique: number): number {
  if (K.curvesTechPm === 0) return agility;
  return floorDiv(agility * (1000 - K.curvesTechPm) + technique * K.curvesTechPm, 1000);
}
