/** Public API of the race engine (docs/race-engine.md 23). */
export { type SimulateOptions, simulateRace } from "./engine.js";
export { freezeEntry, freezeSkill, raceSkillId, skillsForRace } from "./entry.js";
export {
  type GenerateFieldArgs,
  type GoalRaceSetup,
  generateField,
  goalRaceSetup,
  MIRROR_RUNNER_ID,
  mirrorOf,
  mirrorRivalInput,
  NAMED_RUNNER_PREFIX,
  namedRivalInput,
  PLAYER_RUNNER_ID,
  rivalPool,
} from "./field.js";
export {
  disableSkill,
  type FixtureBuild,
  fixtureBuild,
  neutralFixtureEntry,
} from "./fixtures.js";
export { airOffsetPm, distanceLetterPm, distanceOfLength, flightOf } from "./flight.js";
export { buildCourseGeometry, type CourseGeometry, raceMaxTicks } from "./geometry.js";
export {
  LETTER_MAX_PM,
  LETTERS_UMA,
  type LetterKnobs,
  letterAgility,
  lettersOf,
  withLetters,
} from "./letters.js";
export { createRaceArena, type RaceArena } from "./state.js";
export {
  type RulesetWithTechnique,
  TECHNIQUE_OFF,
  type TechniqueKnobs,
  techniqueOf,
  withTechnique,
} from "./technique.js";
