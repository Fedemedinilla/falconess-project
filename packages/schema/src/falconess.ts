import { z } from "zod";
import {
  Aptitude,
  DistanceAptitudes,
  FalconessStats,
  Position,
  PositionAptitudes,
  Slug,
  StatName,
  TextKey,
  Version,
} from "./core.js";

/** The rounds of the Copa (ADR-0012), the end of an Exigente season. */
export const CupRound = z.enum(["qualifier", "semifinal", "final"]);
export type CupRound = z.infer<typeof CupRound>;

/** Five stat shares in ‰ (agility, stamina, technique, courage, intelligence), summing to 1000. */
const StatSharesPm = z
  .array(z.number().int().min(0).max(1000))
  .length(5)
  .refine((a) => a.reduce((s, v) => s + v, 0) === 1000, "shares must sum to 1000");

/**
 * ADR-0015: a goal's field of specialists (Peregrina's Larga: every rival is built for it). The
 * rivals' stats follow these shares instead of their wings' row, and their letter at every distance
 * is `distanceLetter`. No draw moves.
 */
export const SpecialistField = z.strictObject({
  sharesPm: StatSharesPm,
  distanceLetter: Aptitude,
});
export type SpecialistField = z.infer<typeof SpecialistField>;

/**
 * ADR-0015: a named rival in a goal race (Milana in Peregrina's Larga), built like the Copa's
 * mirror on the player's level: her stat total is the field's mean total at the goal's week ×
 * `floorPm` ‰ plus `excessPm` ‰ of the player's total above that, spread in her own shares. Her
 * name on screen is `speaker.<id>`.
 */
export const NamedRival = z.strictObject({
  id: Slug,
  floorPm: z.number().int().min(500).max(2000),
  excessPm: z.number().int().min(0).max(1500),
  sharesPm: StatSharesPm,
  position: Position,
  distanceLetter: Aptitude,
  skills: z.array(Slug).max(8),
});
export type NamedRival = z.infer<typeof NamedRival>;

/**
 * ADR-0012 and ADR-0019: the rival built on the player's own Falconess («Nemesis» in the code; its
 * name on screen is the speaker's). `true` takes the ruleset's floor and excess; a goal can give its
 * own (a gentler rival on Normal).
 */
export const MirrorRival = z.union([
  z.boolean(),
  z.strictObject({
    floorPm: z.number().int().min(500).max(2000),
    excessPm: z.number().int().min(0).max(1500),
  }),
]);
export type MirrorRival = z.infer<typeof MirrorRival>;

export const SeasonGoal = z.strictObject({
  turn: z.number().int().min(1).max(48),
  courseId: Slug,
  minPlace: z.number().int().min(1).max(8),
  /** ADR-0012: a round of the Copa (its name on screen). */
  cup: CupRound.optional(),
  /** ADR-0012: the rival built on the player's own Falconess runs in this race. */
  mirrorRival: MirrorRival.optional(),
  /**
   * ADR-0014: the race's grade on screen. Like Umamusume's G3 to G1, a lesser race has a weaker
   * field, so a sprinter can win most of her season (Sakura Bakushin O, Nishino Flower).
   */
  grade: z.enum(["g3", "g2", "g1"]).optional(),
  /** ADR-0014: that grade's field, the rival curve's mean × this ‰ (absent = 1000, as before). */
  fieldPm: z.number().int().min(500).max(1500).optional(),
  /**
   * ADR-0048: in place of `fieldPm` in a season with the leaner stats (`leanStats`), where her goals
   * need another field; the leaner season's own `rivalPm` still applies on top.
   */
  leanFieldPm: z.number().int().min(500).max(1500).optional(),
  /** ADR-0015: every rival of this race is a specialist of its distance. */
  field: SpecialistField.optional(),
  /** ADR-0015: a named rival runs in this race. */
  namedRival: NamedRival.optional(),
});
export type SeasonGoal = z.infer<typeof SeasonGoal>;

/** Per-stat training multiplier bonus: 0.3 = +30 % gains on that stat. */
export const Growth = z.record(StatName, z.number().min(0).max(0.3));
export type Growth = z.infer<typeof Growth>;

/**
 * ADR-0042: the generic skills a Falconess works with, by their whites; each one's gold comes with
 * it and is not listed. She starts the season knowing `knows`; `kit` takes the place of her
 * `skillKit` (hints from the start, golds that need no other hint). Read only by a season whose
 * `start` carries the mark.
 */
export const Repertoire = z
  .strictObject({
    knows: Slug,
    kit: z.array(Slug).length(2),
    whites: z.array(Slug).min(5).max(8),
  })
  .superRefine((r, ctx) => {
    const issue = (message: string) => ctx.addIssue({ code: "custom", message });
    if (new Set(r.whites).size !== r.whites.length) issue("whites repeats a skill");
    if (new Set(r.kit).size !== r.kit.length) issue("kit repeats a skill");
    for (const id of new Set([r.knows, ...r.kit]))
      if (!r.whites.includes(id)) issue(`"${id}" is not one of her whites`);
  });
export type Repertoire = z.infer<typeof Repertoire>;

/**
 * A playable character. Art is out of scope; `species` and `textKey` are the only identity fields.
 * A ruleset's calendar may give her its own `growth` (ADR-0041).
 */
export const Falconess = z.strictObject({
  id: Slug,
  version: Version,
  species: z.string().min(1),
  baseStats: FalconessStats,
  growth: Growth,
  /** One letter per race position (ADR-0008); it scales her Intelligence in that position. */
  positionAptitude: PositionAptitudes,
  /** Her best position: the season starts on the first hangar wings whose default it is. */
  preferredPosition: Position,
  uniqueSkills: z.array(Slug).max(2),
  /**
   * ADR-0028 §8 (F-8, v5): her kit, up to two whites that have a gold. Their whites and golds
   * start the season with a hint, and her kit's golds need no other hint. Older rulesets never
   * read it.
   */
  skillKit: z.array(Slug).max(2).optional(),
  /** ADR-0042: her repertoire (only from the ruleset's calendar); absent = every generic skill. */
  repertoire: Repertoire.optional(),
  /**
   * v3 (owner 2026-11-08, wings lose their stats): her signature frame's passive as her own
   * skill, racing with her on any wings. v1 and v2 never read it (there the frame carries it).
   */
  passive: Slug.optional(),
  /**
   * v3 (owner 2026-11-09): one letter per race distance, a staircase. It acts on flight (the
   * distance is played in the air); v1 and v2 never read it.
   */
  distanceAptitude: DistanceAptitudes.optional(),
  sponsor: Slug,
  seasonGoals: z.array(SeasonGoal).min(1).max(8),
  /** ADR-0012: her goals on Exigente (from the ruleset's calendar); absent = `seasonGoals`. */
  exigenteGoals: z.array(SeasonGoal).min(1).max(8).optional(),
  textKey: TextKey,
});
export type Falconess = z.infer<typeof Falconess>;
