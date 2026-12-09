/**
 * Ruleset v4 (ADR-0027): «la Técnica ejecuta». The v3 race and season with four levers measured in
 * a chain as the draft `ux3-metas` of `apps/cli/src/balance/drafts.ts` (docs/design/stats-con-verbo.md):
 * - technique (`tec-t1`): the clean start, the clean curve and the clean landing;
 * - training pairs and the risk flight (`tp-premio`);
 * - distance letters in the final third like Umamusume (`uma-letras-x3`), with v3's flight letters off;
 * - each Falconess's goals, which live in `packages/content/calendars/v4.json` (ADR-0014).
 * v3 stays byte for byte: nothing here is imported by it. `rulesets-v4.test.ts` checks that this
 * ruleset is the draft `v3+ux3-metas` field by field.
 */
import type { StatName, TrainingKind } from "@falconess/schema";
import type { LetterKnobs } from "../../race/letters.js";
import type { TechniqueKnobs } from "../../race/technique.js";
import type { SeasonKnobs } from "../../season/draft-knobs.js";
import type { RaceConstants, SeasonConstants } from "../v1/constants.js";
import { TRAINING_SECONDARY as TRAINING_SECONDARY_V1 } from "../v1/constants.js";
import {
  FLIGHT as FLIGHT_V3,
  type FlightConstants,
  RACE as RACE_V3,
  SEASON as SEASON_V3,
} from "../v3/constants.js";

export const RULESET_VERSION = "v4" as const;

/** Clean landing: `landBasePm + landTechPm × (T − 600)` with the pivot at Technique 600 (`tec-t1`). */
export const RACE: RaceConstants = {
  ...RACE_V3,
  landBasePm: 830,
  landTechPm: 200,
};

/** The risk flight fails less, costs less vigor and pays Courage, Agility and Technique (`tp-premio`). */
export const SEASON: SeasonConstants = {
  ...SEASON_V3,
  riskFlightFail: 60,
  riskFlightCourage: 1400,
  riskFlightAgility: 300,
  fatigueCost: { ...SEASON_V3.fatigueCost, "train:risk-flight": 25 },
};

/** Umamusume's pairs on our stats: Speed = Agility, Power = Technique, Guts = Courage, Wit = Intelligence. */
export const TRAINING_SECONDARY: Readonly<Record<TrainingKind, StatName | null>> = {
  ...TRAINING_SECONDARY_V1,
  "train:agility": "technique",
  "train:stamina": "courage",
  "train:technique": "stamina",
  "train:simulator": "agility",
};

/** v3's flight letters off: in v4 only the final-third letters read the distance letter. */
export const FLIGHT: FlightConstants = {
  ...FLIGHT_V3,
  distancePm: [0, 0, 0, 0, 0, 0, 0, 0],
};

/** `tec-t1`: the curve reads `A × 0.7 + T × 0.3` and the start dash goes further with Technique. */
export const TECHNIQUE: TechniqueKnobs = {
  accK0: 600,
  accK1Pm: 1000,
  dashTechPm: 250,
  dashMaxPm: 1000,
  curvesTechPm: 300,
};

/** Option 2 of the letters: the agility of the final third × the letter, S..G (B = 1000). */
export const LETTERS: LetterKnobs = {
  finalAgiPm: [2000, 1700, 1000, 370, 150, 50, 10, 0],
};

/** No grit (it breaks E1's owner level); the risk flight pays Technique as a tertiary gain. */
export const SEASON_KNOBS: SeasonKnobs = {
  gritPm: 0,
  tertiary: { "train:risk-flight": { technique: 300 } },
};
