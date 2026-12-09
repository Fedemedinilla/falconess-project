/**
 * Ruleset v5 (ADR-0028): the v4 race and season with a workshop that only teaches skills. Wings are
 * the ones chosen with the hangar, no quirks are rolled, and the skills tied to heat and durability
 * are retired. v1-v4 stay byte for byte: nothing here is imported by them. The Némesis left
 * `calendars/v5.json` in F-5; the skill conditions (`SKILLS`, F-7b) apply when a runner enters a race.
 */
export const RULESET_VERSION = "v5" as const;

/** ADR-0028: what the workshop of a ruleset may do. Absent = every op of its season (v1-v4). */
export type WorkshopKnobs = {
  /** Only `learn-skill`: no wings swap, parts, repair or quirk reroll; no quirks rolled at start. */
  readonly skillsOnly: boolean;
  /** Skills this ruleset never teaches nor gives to rivals (their files stay for older rulesets). */
  readonly retiredSkills: readonly string[];
};

/**
 * ADR-0028 §2-§4: cool-head cools heat, iron-wings guards durability (which never wears since v3).
 * §7 (F-7b): lead-guard, last-gasp and pack-shadow are replaced by the new position skills.
 */
export const WORKSHOP: WorkshopKnobs = {
  skillsOnly: true,
  retiredSkills: ["cool-head", "iron-wings", "last-gasp", "lead-guard", "pack-shadow"],
};

/** ADR-0028 §7: the skill conditions of a ruleset. Absent = none (v1-v4). */
export type SkillKnobs = {
  /**
   * A skill's `durationTicks` hold for a course of this many metres and stretch with the length:
   * `floor(ticks × length / durationRefM)`.
   */
  readonly durationRefM: number;
};

/**
 * ADR-0028 §7 (owner 2026-12-09): 2000 m, so today's durations keep their scale (the Travesía,
 * 3600 m, runs a skill 1.8 times longer). Running position and distance conditions are on with it.
 */
export const SKILLS: SkillKnobs = { durationRefM: 2000 };
