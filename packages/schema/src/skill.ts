import { z } from "zod";
import {
  Distance,
  Position,
  RacePhase,
  Rarity,
  RulesetVersion,
  SegmentType,
  Slug,
  TextKey,
  Version,
} from "./core.js";
import { RaceModifier } from "./modifiers.js";

export const SkillTrigger = z.strictObject({
  phase: RacePhase.default("any"),
  segment: SegmentType.optional(),
  /** Position range as fraction of the field, 0 = leader, 1 = last. */
  positionRange: z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]).optional(),
  heatAbove: z.number().int().optional(),
  energyBelow: z.number().int().optional(),
  /**
   * ADR-0028 §7 (v5): only when she runs in this position. Checked when she enters the race; a
   * ruleset without skill conditions (v1-v4) ignores it.
   */
  runningPosition: Position.optional(),
  /** ADR-0028 §7 (v5): only on a course of this distance, checked like `runningPosition`. */
  distance: Distance.optional(),
  once: z.boolean().default(true),
});
export type SkillTrigger = z.infer<typeof SkillTrigger>;

export const SkillEffect = z.strictObject({
  /** m/s added while active. */
  speed: z.number().min(-3).max(3).default(0),
  /** m/s² added while active. */
  accel: z.number().min(-1).max(1).default(0),
  energyRefund: z.number().int().min(0).max(60).default(0),
  heatCool: z.number().int().min(0).max(60).default(0),
  durabilityGuard: z.boolean().default(false),
  durationTicks: z.number().int().min(0).max(300).default(0),
});
export type SkillEffect = z.infer<typeof SkillEffect>;

const SkillBase = {
  id: Slug,
  version: Version,
  rarity: Rarity.default("R"),
  /** Skill points to learn. 0 for passives and unique skills. */
  cost: z.number().int().min(0).max(400).default(0),
  /** Set when only one Falconess can learn it. */
  uniqueTo: Slug.optional(),
  /**
   * ADR-0020 §4: the unique skill this is the inherited version of (same `uniqueTo`, 60 % of its
   * effect). Learned only through the original's id, by another Falconess a box brought it to.
   */
  inheritOf: Slug.optional(),
  /**
   * ADR-0028 §7 (F-7b.2): the white skill this gold one upgrades. Learned only over its white,
   * whose place it takes (one slot); same trigger as the white, a stronger effect.
   */
  upgradeOf: Slug.optional(),
  /**
   * ADR-0028 §7: the rulesets this skill exists in; absent = every ruleset. A skill of other
   * rulesets is never taught, drawn for a rival, given by an event nor listed.
   */
  rulesets: z.array(RulesetVersion).min(1).optional(),
  textKey: TextKey,
};

export const ActiveSkill = z.strictObject({
  ...SkillBase,
  kind: z.literal("active"),
  trigger: SkillTrigger.prefault({}),
  effect: SkillEffect.prefault({}),
  /** 1 = use the Intelligence formula; lower values multiply it. */
  activationBase: z.number().min(0).max(1).default(1),
});
export type ActiveSkill = z.infer<typeof ActiveSkill>;

/**
 * ADR-0009 (ruleset v3 only): what a passive does in the air. v1 and v2 never read it, and
 * v3 reads it only with the flight constant `skillFlight` on. A dive from band `diveFromBand` or
 * higher gains `diveVPm` ‰ more Δv (Garra fija: the great dive from the ceiling).
 */
export const SkillFlight = z.strictObject({
  diveFromBand: z.number().int().min(2).max(3),
  diveVPm: z.number().int().min(0).max(500),
  /**
   * ADR-0009 (trim 2026-11-09): ‰ per race distance, read instead of `diveVPm` with the
   * flight constant `skillFlightDistance` on (Garra fija: less in the Sprint and the Milla).
   */
  diveVPmDistance: z.record(Distance, z.number().int().min(0).max(500)).optional(),
});
export type SkillFlight = z.infer<typeof SkillFlight>;

export const PassiveSkill = z.strictObject({
  ...SkillBase,
  kind: z.literal("passive"),
  modifiers: z.array(RaceModifier).min(1),
  /** ADR-0009: the passive's flight effect in ruleset v3; absent = none. */
  flight: SkillFlight.optional(),
});
export type PassiveSkill = z.infer<typeof PassiveSkill>;

export const Skill = z.discriminatedUnion("kind", [ActiveSkill, PassiveSkill]);
export type Skill = z.infer<typeof Skill>;
