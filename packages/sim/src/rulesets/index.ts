import type { LetterKnobs } from "../race/letters.js";
import type { TechniqueKnobs } from "../race/technique.js";
import type { SeasonKnobs } from "../season/draft-knobs.js";
import {
  APTITUDE_MULT,
  FIELD,
  type FieldConstants,
  MOOD_MULT,
  moodMult,
  type OptionalRaceConstants,
  RACE,
  type RaceConstants,
  RULESET_VERSION,
  SEASON,
  type SeasonConstants,
  TRAINING_SECONDARY,
  TRAINING_STAT,
} from "./v1/constants.js";
import * as V2 from "./v2/constants.js";
import type { FlightConstants } from "./v3/constants.js";
import * as V3 from "./v3/constants.js";
import * as V4 from "./v4/constants.js";
import type { HoldKnobs, PositionKnobs, SkillKnobs, WorkshopKnobs } from "./v5/constants.js";
import * as V5 from "./v5/constants.js";

export type Ruleset = {
  readonly version: string;
  readonly season: SeasonConstants;
  readonly race: RaceConstants;
  readonly field: FieldConstants;
  readonly aptitudeMult: typeof APTITUDE_MULT;
  /** Mood multiplier on race stats. */
  readonly moodMult: typeof MOOD_MULT;
  /** Mood multiplier on training gains (v1: the race table). */
  readonly trainMoodMult: typeof MOOD_MULT;
  readonly trainingStat: typeof TRAINING_STAT;
  readonly trainingSecondary: typeof TRAINING_SECONDARY;
  /** The flight race (ruleset v3, ADR-0011); absent in v1 and v2, which never fly. */
  readonly flight?: FlightConstants;
  /** «La Técnica ejecuta» (ruleset v4, ADR-0027); absent = `TECHNIQUE_OFF` (`race/technique.ts`). */
  readonly technique?: TechniqueKnobs;
  /** Distance letters in the final third (v4); absent = none (`race/letters.ts`). */
  readonly letters?: LetterKnobs;
  /** Grit and tertiary gains (v4); absent = `SEASON_KNOBS_OFF` (`season/draft-knobs.ts`). */
  readonly seasonKnobs?: SeasonKnobs;
  /** ADR-0028 (v5): a workshop that only teaches skills; absent = every op (v1-v4). */
  readonly workshop?: WorkshopKnobs;
  /** ADR-0028 §7 (v5): running position, distance and length-scaled duration; absent = none. */
  readonly skills?: SkillKnobs;
  /** ADR-0029 (v5): the field runs every position; absent = the PW class field (v1-v4). */
  readonly positions?: PositionKnobs;
};

/** A ruleset with flight (v3 and later). */
export type RulesetV3 = Ruleset & { readonly flight: FlightConstants };

export const RULESET_V1: Ruleset = {
  version: RULESET_VERSION,
  season: SEASON,
  race: RACE,
  field: FIELD,
  aptitudeMult: APTITUDE_MULT,
  moodMult: MOOD_MULT,
  trainMoodMult: MOOD_MULT,
  trainingStat: TRAINING_STAT,
  trainingSecondary: TRAINING_SECONDARY,
};

/** ADR-0006: vigor, failure curve, weightier mood, harder field. Same race engine as v1. */
export const RULESET_V2: Ruleset = {
  ...RULESET_V1,
  version: V2.RULESET_VERSION,
  season: V2.SEASON,
  field: V2.FIELD,
  moodMult: V2.MOOD_MULT,
  trainMoodMult: V2.TRAIN_MOOD_MULT,
};

/**
 * ADR-0011: stage 1 of the flight race on v2's season (its goals, vigor and events), with the
 * distance letters, the black box's distance step and no wear. Rival rows of the flying classes
 * get their technique (`V3.FIELD`); the season pays more skill points (`V3.SEASON`).
 */
export const RULESET_V3: RulesetV3 = {
  ...RULESET_V2,
  version: V3.RULESET_VERSION,
  season: V3.SEASON,
  field: V3.FIELD,
  race: V3.RACE,
  flight: V3.FLIGHT,
};

/**
 * ADR-0027: «la Técnica ejecuta» on v3 (the draft `ux3-metas`): technique, training pairs and
 * the risk flight, letters in the final third. Its goals are `calendars/v4.json`.
 */
export const RULESET_V4: RulesetV3 = {
  ...RULESET_V3,
  version: V4.RULESET_VERSION,
  season: V4.SEASON,
  race: V4.RACE,
  trainingSecondary: V4.TRAINING_SECONDARY,
  flight: V4.FLIGHT,
  technique: V4.TECHNIQUE,
  letters: V4.LETTERS,
  seasonKnobs: V4.SEASON_KNOBS,
};

/**
 * ADR-0028: v4 with a workshop that only teaches skills (no wings swap, parts, repair or quirks)
 * and the heat and durability skills retired. Not current until the new skills land (owner).
 */
export const RULESET_V5: RulesetV3 = {
  ...RULESET_V4,
  version: V5.RULESET_VERSION,
  season: { ...RULESET_V4.season, ...V5.SEASON },
  race: { ...RULESET_V4.race, ...V5.RACE },
  field: { ...RULESET_V4.field, ...V5.FIELD },
  workshop: V5.WORKSHOP,
  skills: V5.SKILLS,
  positions: V5.POSITIONS,
};

/** The ruleset new runs start on. Saved runs keep the version they started with. */
// ADR-0033 §3 (F-10.9c): the v5 since its activation; the v4 stays frozen, gated by B8
export const CURRENT_RULESET: Ruleset = RULESET_V5;

const RULESETS: Readonly<Record<string, Ruleset>> = {
  v1: RULESET_V1,
  v2: RULESET_V2,
  v3: RULESET_V3,
  v4: RULESET_V4,
  v5: RULESET_V5,
};

/** Old rulesets stay available so any saved run can be replayed forever. */
export function getRuleset(version: string): Ruleset {
  const r = RULESETS[version];
  if (!r) throw new Error(`unknown ruleset "${version}"`);
  return r;
}

export type { CrewSyncConstants } from "./v1/constants.js";
export type {
  FieldConstants,
  FlightConstants,
  HoldKnobs,
  OptionalRaceConstants,
  PositionKnobs,
  RaceConstants,
  SeasonConstants,
  SkillKnobs,
  WorkshopKnobs,
};
export { moodMult };
