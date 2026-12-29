import { z } from "zod";
import { BlackBox } from "./blackbox.js";
import {
  Aptitude,
  Difficulty,
  Distance,
  DistanceAptitudes,
  FalconessStats,
  Grade,
  Mood,
  Position,
  PositionAptitudes,
  RulesetVersion,
  Slug,
  StatName,
} from "./core.js";

/** Workshop operations, batched into one `workshop` input. */
export const WorkshopOp = z.discriminatedUnion("op", [
  z.strictObject({ op: z.literal("equip-frame"), frameId: Slug }),
  z.strictObject({ op: z.literal("install-part"), partId: Slug }),
  z.strictObject({ op: z.literal("remove-part"), partId: Slug }),
  z.strictObject({ op: z.literal("repair") }),
  z.strictObject({ op: z.literal("reroll-quirks"), frameId: Slug }),
  z.strictObject({ op: z.literal("learn-skill"), skillId: Slug }),
]);
export type WorkshopOp = z.infer<typeof WorkshopOp>;

/**
 * ADR-0018: what a v3 workshop visit can do (the wings and the skills; nothing to repair, no parts).
 * The same ops as `WorkshopOp`, so the season applies both with the same code.
 */
export const WorkshopVisitOp = z.discriminatedUnion("op", [
  z.strictObject({ op: z.literal("equip-frame"), frameId: Slug }),
  z.strictObject({ op: z.literal("learn-skill"), skillId: Slug }),
]);
export type WorkshopVisitOp = z.infer<typeof WorkshopVisitOp>;

/**
 * The race position of a goal race week (ADR-0008), on the week's action input: absent, she runs in
 * the position of the wings she races with. Only a week with a race accepts it.
 */
const RaceWeek = { position: Position.optional() };

/**
 * Every player decision. A run is `seed + RunInput[]`; state is never saved, only replayed.
 * Kinds follow BRIEF §8 literally; `start` and `event:choose` are the two structural inputs.
 */
export const RunInput = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("start"),
    falconessId: Slug,
    hangar: z.array(Slug).min(1).max(4),
    parents: z.array(BlackBox).max(2).default([]),
    /** ADR-0012: absent = Normal (every save made before the difficulties). */
    difficulty: Difficulty.optional(),
    /**
     * ADR-0042: the season is played with her repertoire; absent = without it, as every save made
     * before it. The marks go last on purpose: the box hashes the inputs with their keys in this
     * order.
     */
    repertoire: z.literal(true).optional(),
    /**
     * ADR-0043: a full bond teaches first a gold that fires in her best position; absent = the
     * order of ADR-0042, as every save made before it. Only with `repertoire`.
     */
    bondByPosition: z.literal(true).optional(),
    /**
     * ADR-0045: the season offers optional races; absent = none, as every save made before them.
     */
    optionalRaces: z.literal(true).optional(),
    /**
     * ADR-0046: the season gives the leaner stats, against weaker rivals; absent = the ruleset's
     * own, as every save made before it.
     */
    leanStats: z.literal(true).optional(),
    /**
     * ADR-0047: the two crews (makers of her hangar, in its order) that can reach sintonía this
     * season; absent = all of them, as every save made before it.
     */
    companions: z.array(Slug).length(2).optional(),
    /**
     * ADR-0051: the season has the short events; absent = none, as every save made before them.
     */
    shortEvents: z.literal(true).optional(),
    /**
     * ADR-0053: a good place in an optional race teaches her a rival's technique; absent = it does
     * not, as every save made before it. Only with `optionalRaces`.
     */
    rivalHints: z.literal(true).optional(),
    /**
     * ADR-0054: every skill past the sixth makes all of hers stronger; absent = it does not, as
     * every save made before it.
     */
    wideRepertoire: z.literal(true).optional(),
  }),
  z.strictObject({ kind: z.literal("train:agility"), ...RaceWeek }),
  z.strictObject({ kind: z.literal("train:stamina"), ...RaceWeek }),
  z.strictObject({ kind: z.literal("train:technique"), ...RaceWeek }),
  z.strictObject({ kind: z.literal("train:risk-flight"), ...RaceWeek }),
  z.strictObject({ kind: z.literal("train:simulator"), ...RaceWeek }),
  z.strictObject({
    kind: z.literal("workshop"),
    ops: z.array(WorkshopOp).min(1).max(8),
    ...RaceWeek,
  }),
  /**
   * ADR-0018 (ruleset v3): a workshop visit that does not spend the week. It closes no week, costs
   * no vigor and is not counted in `inputsApplied`; it never carries a race position.
   */
  z.strictObject({
    kind: z.literal("workshop:visit"),
    ops: z.array(WorkshopVisitOp).min(1).max(8),
  }),
  z.strictObject({ kind: z.literal("rest"), ...RaceWeek }),
  z.strictObject({ kind: z.literal("outing"), manufacturer: Slug.optional(), ...RaceWeek }),
  /**
   * ADR-0045: the week spent on one of the optional races it offers (`optionalOffers`), in
   * `position` (absent, as in a goal race).
   */
  z.strictObject({ kind: z.literal("race:optional"), courseId: Slug, ...RaceWeek }),
  z.strictObject({ kind: z.literal("event:choose"), option: z.number().int().min(0).max(2) }),
]);
export type RunInput = z.infer<typeof RunInput>;
export type RunInputKind = RunInput["kind"];

export const TrainingKind = z.enum([
  "train:agility",
  "train:stamina",
  "train:technique",
  "train:risk-flight",
  "train:simulator",
]);
export type TrainingKind = z.infer<typeof TrainingKind>;

/** Which crews showed up this turn and for which training. Rolled at the start of each turn. */
export const CrewPresence = z.record(z.string(), z.array(Slug));

/** How strong the rivals of an optional race are and how much it pays (ADR-0045). */
export const RaceStars = z.union([z.literal(1), z.literal(2), z.literal(3)]);

/** One of the races a week offers (ADR-0045). */
export const OptionalOffer = z.strictObject({ courseId: Slug, stars: RaceStars });
export type OptionalOffer = z.infer<typeof OptionalOffer>;

export const RaceResultEntry = z.strictObject({
  courseId: Slug,
  turn: z.number().int(),
  place: z.number().int().min(1),
  fieldSize: z.number().int().min(2),
  /** Finish time in ticks (1/15 s). */
  timeTicks: z.number().int().min(0),
  frameId: Slug,
  /** The position she raced in (ADR-0008): the one the week chose, or her wings' default. */
  position: Position,
  /** `stub` while the race engine is not wired in (phase 1); `v1` once it is. */
  engine: z.enum(["stub", "v1"]),
  /**
   * ADR-0045: an optional race, with the skill points it paid; absent in a goal race. `hint` is the
   * technique a rival taught her there (ADR-0053), by its white: the hint rose on the white, on its
   * gold or on both, wherever she still gained.
   */
  optional: z
    .strictObject({ stars: RaceStars, points: z.number().int().min(0), hint: Slug.optional() })
    .optional(),
});
export type RaceResultEntry = z.infer<typeof RaceResultEntry>;

/** The event resolved in a week (ADR-0006): chosen by the player, or applied on its own (`auto`). */
export const LoggedEvent = z.strictObject({
  id: Slug,
  option: z.number().int().min(0).max(2),
  /** Index of the chance branch drawn, when the option has branches. */
  branch: z.number().int().min(0).optional(),
  /** True for a luck event applied the turn it was rolled, with no choice. */
  auto: z.literal(true).optional(),
});
export type LoggedEvent = z.infer<typeof LoggedEvent>;

export const TurnLogEntry = z.strictObject({
  turn: z.number().int(),
  input: RunInput.optional(),
  /** Text keys describing what happened, for the CLI and the UI to render. */
  notes: z.array(z.string()),
  deltas: z.partialRecord(StatName, z.number().int()).default({}),
  /** Net mood change of this entry (ADR-0006); absent when it is 0. Causes are `log.mood.*` notes. */
  moodDelta: z.number().int().optional(),
  /**
   * Net fatigue change of this entry (ADR-0006); absent when it is 0. Vigor moves by
   * −fatigueDelta (vigor = fatigueMax − fatigue).
   */
  fatigueDelta: z.number().int().optional(),
  event: LoggedEvent.optional(),
  /**
   * ADR-0013: what each parent's black box did at the season's start or at an inspiration week:
   * whether it inspired her, the stat and what it really added (0 at the cap), and the position
   * letter it lifted, if any. `parent` counts the boxes as `inheritance` does: the parents (0, 1),
   * then each one's own parents in order (ADR-0020). Absent without parents (and on v1, v2); at
   * the start, v3 and v4 log only the parents (ADR-0020, 2026-12-22).
   */
  inspirations: z
    .array(
      z.strictObject({
        parent: z.number().int().min(0).max(5),
        stars: z.number().int().min(1).max(3),
        inspired: z.boolean(),
        stat: StatName,
        gain: z.number().int().min(0),
        letter: z.strictObject({ position: Position, from: Aptitude, to: Aptitude }).optional(),
      }),
    )
    .optional(),
  /**
   * ADR-0028 §8 (F-10.7b, v5): the hints a crew gave this entry, in the order they came: `crew`, a
   * family's hint at a training (`skill` is its white; its gold, if it has one, rose with it);
   * `bond`, the gold the crew taught when the bond reached the top (`skill` is that gold). With a
   * repertoire (ADR-0042) both are what the crew really gave her, which may be of no family of its
   * own. Only what changed a hint; absent when none did (and always on v1-v4, which have no kit).
   */
  hints: z
    .array(z.strictObject({ source: z.enum(["crew", "bond"]), crew: Slug, skill: Slug }))
    .optional(),
});
export type TurnLogEntry = z.infer<typeof TurnLogEntry>;

export const PendingEvent = z.strictObject({ eventId: Slug, turn: z.number().int() });

export const RaceOutcome = z.enum(["win", "podium", "lose", "goal-failed"]);
export type RaceOutcome = z.infer<typeof RaceOutcome>;

export const SeasonStatus = z.enum(["active", "ended"]);
export const SeasonEndReason = z.enum(["completed", "goal-failed"]);

/** Full state of one raising season. Reconstructed from seed + inputs; never trusted from a save. */
export const SeasonState = z.strictObject({
  rulesetVersion: RulesetVersion,
  seed: z.string().min(1),
  /** Number of RunInputs applied so far; the per-input RNG is derived from seed + this counter. */
  inputsApplied: z.number().int().min(0),
  status: SeasonStatus,
  endReason: SeasonEndReason.optional(),
  turn: z.number().int().min(0).max(48),
  falconessId: Slug,
  /** ADR-0012: the season's difficulty, from its `start` input; absent = Normal. */
  difficulty: Difficulty.optional(),
  /** ADR-0042: the season is played with her repertoire (the mark of its `start`). */
  repertoire: z.literal(true).optional(),
  /** ADR-0043: a full bond looks at her best position (the mark of its `start`). */
  bondByPosition: z.literal(true).optional(),
  /** ADR-0045: the season offers optional races (the mark of its `start`). */
  optionalRaces: z.literal(true).optional(),
  /** ADR-0046: the season gives the leaner stats (the mark of its `start`). */
  leanStats: z.literal(true).optional(),
  /** ADR-0047: the two crews chosen at its `start`; absent = every crew can reach sintonía. */
  companions: z.array(Slug).length(2).optional(),
  /** ADR-0051: the season has the short events (the mark of its `start`). */
  shortEvents: z.literal(true).optional(),
  /** ADR-0053: optional races teach rivals' techniques (the mark of its `start`). */
  rivalHints: z.literal(true).optional(),
  /** ADR-0054: many skills make each one stronger (the mark of its `start`). */
  wideRepertoire: z.literal(true).optional(),
  /**
   * ADR-0013: the parents' stat factors, kept for their inspirations at the ruleset's weeks;
   * absent without parents or on a ruleset without inspirations (v1, v2).
   */
  inheritance: z
    .array(
      z.strictObject({
        stat: StatName,
        stars: z.number().int().min(1).max(3),
        /** ADR-0020: a grandparent's factor, after the parents': half the chance and the gain. */
        ancestor: z.literal(true).optional(),
      }),
    )
    .max(6)
    .optional(),
  /**
   * ADR-0020: what the parents' and grandparents' boxes knock off a skill's price, ‰ per skill
   * (absent without boxes that carry skills). A unique skill of another Falconess listed here can
   * be learned in the workshop.
   */
  skillHints: z.record(Slug, z.number().int().min(0).max(1000)).optional(),
  /**
   * ADR-0042: the generic skills outside her repertoire that this season's boxes or, since
   * ADR-0053, her rivals opened: she may learn them, and they never go into her own box. Absent
   * when none did, and without a repertoire.
   */
  inheritedSkills: z.array(Slug).optional(),
  stats: FalconessStats,
  positionAptitude: PositionAptitudes,
  /**
   * v3 (owner 2026-11-09): her letters per distance for this season, birth letters plus at
   * most one step from a black box (`distanceBoost`). Absent in v1 and v2 (and with the flag off).
   */
  distanceAptitude: DistanceAptitudes.optional(),
  /** The distance a parent's black box lifted one step this season (C → B at most); deterministic. */
  distanceBoost: Distance.optional(),
  mood: Mood,
  fatigue: z.number().int().min(0).max(100),
  injuryTurns: z.number().int().min(0),
  skillPoints: z.number().int().min(0),
  learnedSkills: z.array(Slug),
  bond: z.record(Slug, z.number().int().min(0).max(100)),
  hangar: z.array(Slug).max(4),
  equippedFrame: Slug,
  installedParts: z.array(Slug).max(4),
  /** Quirks rolled per Boneyard frame in the hangar. */
  frameQuirks: z.record(Slug, z.array(Slug).max(2)),
  frameDurability: z.record(Slug, z.number().int().min(0)),
  rerollsThisSeason: z.number().int().min(0),
  wallet: z.strictObject({ feathers: z.number().int().min(0), scrap: z.number().int().min(0) }),
  /** Uses per training kind; facility level = 1 + floor(uses / usesPerLevel), max 5. */
  facilityUses: z.record(TrainingKind, z.number().int().min(0)),
  crewPresence: CrewPresence,
  /** Outcome of the race run this turn, if any; drives `race-result` events. */
  lastRace: z.strictObject({ turn: z.number().int(), outcome: RaceOutcome }).optional(),
  pendingEvent: PendingEvent.optional(),
  eventHistory: z.record(Slug, z.number().int().min(0)),
  raceResults: z.array(RaceResultEntry),
  log: z.array(TurnLogEntry),
  grade: Grade.optional(),
});
export type SeasonState = z.infer<typeof SeasonState>;
