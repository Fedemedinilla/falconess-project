/**
 * Ruleset v5 (ADR-0028): the v4 race and season with a workshop that only teaches skills. Wings are
 * the ones chosen with the hangar, no quirks are rolled, and the skills tied to heat and durability
 * are retired. v1-v4 stay byte for byte: nothing here is imported by them. The Némesis leaves
 * `calendars/v5.json` in F-5; the new skill conditions come before v5 becomes `CURRENT_RULESET`.
 */
export const RULESET_VERSION = "v5" as const;

/** ADR-0028: what the workshop of a ruleset may do. Absent = every op of its season (v1-v4). */
export type WorkshopKnobs = {
  /** Only `learn-skill`: no wings swap, parts, repair or quirk reroll; no quirks rolled at start. */
  readonly skillsOnly: boolean;
  /** Skills this ruleset never teaches nor gives to rivals (their files stay for older rulesets). */
  readonly retiredSkills: readonly string[];
};

/** ADR-0028 §2-§4: cool-head cools heat, iron-wings guards durability (which never wears since v3). */
export const WORKSHOP: WorkshopKnobs = {
  skillsOnly: true,
  retiredSkills: ["cool-head", "iron-wings"],
};
