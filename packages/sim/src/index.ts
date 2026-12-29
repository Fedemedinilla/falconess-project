export {
  dismantleValue,
  type FinishedSeason,
  grantPulls,
  NEW_ACCOUNT,
  paySeason,
  type SeasonPay,
  ssrCosmeticLevel,
} from "./account/account.js";
export { type AccountPull, pullFor, sparkFor } from "./account/pull.js";
export { type FrameBuild, installPart, resolveFrameBuild } from "./frame-build.js";
export {
  carrySpark,
  type GachaPull,
  type GachaRoll,
  type RarityOf,
  rarityOfContent,
  rollGacha,
  sparkExchange,
  topRarity,
} from "./gacha/roll.js";
// ADR-0042: the reference policy asks it before she pays for a skill
export { firesIn } from "./race/entry.js";
export {
  canonicalJson,
  DETERMINISM_EXTRAS,
  GOLDEN_SCENARIOS,
  type GoldenScenario,
  goldenDiffHint,
  goldenEntries,
  runGoldenScenario,
} from "./race/golden.js";
export {
  GOLDEN_V3_SCENARIOS,
  type GoldenV3Scenario,
  runGoldenV3Scenario,
} from "./race/golden-v3.js";
export {
  GOLDEN_V4_SCENARIOS,
  type GoldenV4Scenario,
  runGoldenV4Scenario,
} from "./race/golden-v4.js";
export {
  GOLDEN_V5_SCENARIOS,
  type GoldenV5Scenario,
  runGoldenV5Scenario,
} from "./race/golden-v5.js";
export {
  airOffsetPm,
  buildCourseGeometry,
  type CourseGeometry,
  createRaceArena,
  disableSkill,
  distanceLetterPm,
  distanceOfLength,
  type FixtureBuild,
  fixtureBuild,
  flightOf,
  freezeEntry,
  freezeSkill,
  type GenerateFieldArgs,
  type GoalRaceSetup,
  generateField,
  goalRaceSetup,
  LETTERS_UMA,
  type LetterKnobs,
  lettersOf,
  MIRROR_RUNNER_ID,
  mirrorOf,
  mirrorRivalInput,
  NAMED_RUNNER_PREFIX,
  namedRivalInput,
  neutralFixtureEntry,
  PLAYER_RUNNER_ID,
  type RaceArena,
  type RulesetWithTechnique,
  raceMaxTicks,
  raceSkillId,
  rivalPool,
  type SimulateOptions,
  simulateRace,
  skillsForRace,
  TECHNIQUE_OFF,
  type TechniqueKnobs,
  techniqueOf,
  withLetters,
  withTechnique,
} from "./race/index.js";
// ADR-0054: how much stronger her skills are, for the workshop to say
export { widePm } from "./race/wide.js";
export {
  type CrewSyncConstants,
  CURRENT_RULESET,
  type FlightConstants,
  getRuleset,
  RULESET_V1,
  RULESET_V2,
  RULESET_V3,
  RULESET_V4,
  RULESET_V5,
  type Ruleset,
  type RulesetV3,
  type SkillKnobs,
  type WorkshopKnobs,
} from "./rulesets/index.js";
export { NEUTRAL_WING, WINGS as WINGS_V3N, type WingFlight } from "./rulesets/v3/constants.js";
// ADR-0011 §7: the invariance switches (B8 and the sim's tests only; nothing plays them)
export {
  FIELD_V3_R4,
  FLIGHT_OFF_1_2,
  FLIGHT_OFF_1_3,
  FLIGHT_OFF_ALLFLY,
  FLIGHT_OFF_HOMES,
  FLIGHT_OFF_JUMPSKIM,
  FLIGHT_OFF_KICK,
  FLIGHT_OFF_LINES,
  FLIGHT_OFF_NEUTRAL,
  FLIGHT_OFF_POLISH,
  FLIGHT_OFF_R5,
  FLIGHT_OFF_STAMINA,
  FLIGHT_OFF_TRIM,
  NEUTRAL_WINGS_R5,
  NEUTRAL_WINGS_V3N,
  rulesetV3With,
  WINGS_R4,
  WINGS_V3,
} from "./rulesets/v3/switches.js";
export {
  type AdvanceOptions,
  advanceSeason,
  goalRaceState,
  InvalidInputError,
} from "./season/advance.js";
export { type MoodCause, rngForInput, type SimContext, seasonContext } from "./season/context.js";
export { canBond, crewBonusPm, crewSyncOf, inSync } from "./season/crew-sync.js";
export { difficultyOf, seasonGoalsOf, statCap } from "./season/difficulty.js";
export {
  SEASON_KNOBS_OFF,
  type SeasonKnobs,
  seasonKnobsOf,
  withSeasonKnobs,
} from "./season/draft-knobs.js";
export { eligibleEvents } from "./season/events.js";
export { seasonFeathers } from "./season/feathers.js";
export { goalForTurn, inputPosition } from "./season/goals.js";
export {
  createBlackBox,
  gradeFor,
  seasonScore,
  skillScore,
  stableInputsHash,
} from "./season/grade.js";
export { bondLevel, hangarManufacturers } from "./season/hangar.js";
export { type KinProblem, kinProblems, newSeason } from "./season/kin.js";
export { gradeLadder } from "./season/lean.js";
export {
  offerOf,
  optionalOffers,
  optionalRaceCost,
  optionalRaceSetup,
  optionalRacesOf,
  optionalRivalPm,
  optionalStatGain,
  raceStreak,
  seasonOffers,
} from "./season/optional.js";
export {
  bestLetterPosition,
  bondGoldFor,
  kitWhitesOf,
  offered,
  repertoireOf,
  withRepertoire,
} from "./season/repertoire.js";
export { blackBoxFor, replaySeason } from "./season/replay.js";
export {
  type ActionBlock,
  actionBlock,
  moodDriftPm,
  nextTrainingDriftPm,
  type RestOption,
  raceLossCostsMood,
  restOptions,
  type TrainingRisk,
  trainingMoodMultiplier,
  trainingRisk,
  trainingStreak,
  vigor,
} from "./season/rules.js";
export { boxDistanceFactor, seasonDistanceAptitudes, startSeason } from "./season/start.js";
export {
  facilityLevel,
  type StatGain,
  softenedGain,
  trainingGain,
  trainingGains,
} from "./season/training.js";
export {
  canLearnForeignUnique,
  goldFor,
  goldOf,
  goldUnlocked,
  KIT_OFF,
  kitOf,
  learnCap,
  maxDurability,
  rerollCost,
  rollQuirks,
  skillAvailable,
  skillCost,
  storeLearned,
  uniqueSkillsOf,
  upgradeAllows,
  WorkshopError,
} from "./season/workshop.js";
export {
  addStat,
  aptitudeMult,
  aptitudeRank,
  clampStat,
  effectiveStats,
  highestStat,
  lowestStat,
  moodMultiplier,
  STAT_ORDER,
  statTotal,
  upgradeAptitude,
} from "./stats.js";
