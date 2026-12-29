/**
 * Ruleset v5 (ADR-0028): the v4 race and season with a workshop that only teaches skills. Wings are
 * the ones chosen with the hangar, no quirks are rolled, and the skills tied to heat and durability
 * are retired. v1-v4 stay byte for byte: nothing here is imported by them. The Némesis left
 * `calendars/v5.json` in F-5; the skill conditions (`SKILLS`, F-7b) apply when a runner enters a race.
 */
import type { FieldConstants, RaceConstants, SeasonConstants } from "../v1/constants.js";

export const RULESET_VERSION = "v5" as const;

/** ADR-0028: what the workshop of a ruleset may do. Absent = every op of its season (v1-v4). */
export type WorkshopKnobs = {
  /** Only `learn-skill`: no wings swap, parts, repair or quirk reroll; no quirks rolled at start. */
  readonly skillsOnly: boolean;
  /** Skills this ruleset never teaches nor gives to rivals (their files stay for older rulesets). */
  readonly retiredSkills: readonly string[];
  /** ADR-0028 §8 (F-8): a Falconess's kit and her crews' hints. Absent = all off (`KIT_OFF`). */
  readonly kit?: KitKnobs;
  /**
   * F-9b: what each skill this workshop teaches costs, before any hint; it wins over the skill's
   * `cost` (which the older rulesets keep reading). A skill missing here costs its `cost`. Absent
   * = every skill at its `cost` (v1-v4).
   */
  readonly skillPrices?: Readonly<Record<string, number>>;
  /**
   * F-9c.2: what a learned gold (`upgradeOf`) adds to the season's score, instead of
   * `scorePerSkill`. Absent = every skill at `scorePerSkill` (v1-v4).
   */
  readonly scorePerGold?: number;
};

/**
 * ADR-0028 §8 (F-8, owner 2026-12-11), like a trainee's own skills and a support card's in
 * Umamusume. Every ‰ is a discount on a skill's price; all of them share the cap of the boxes'
 * hints (`skillDiscountMaxPm`).
 */
export type KitKnobs = {
  /** Her kit's whites and their golds start the season with this hint. 0 = none. */
  readonly kitHintPm: number;
  /** A gold is learned only from her kit or with a hint (a box, a crew). False = every gold. */
  readonly goldNeedsHint: boolean;
  /**
   * Each crew at the training she does gives, with `chancePm` ‰, the hint of one family of its
   * list (`crew.hints`): `stepPm` ‰ on its white and on its gold. Drawn from its own stream
   * (`${seed}/crew-hint/${turn}`), so no draw of the season moves. `chancePm` 0 = never.
   */
  readonly crewHint: { readonly chancePm: number; readonly stepPm: number };
  /**
   * The first time her bond with a crew reaches `bondMax`, its `crew.bondGold` and that gold's
   * white get at least this hint, and the gold is unlocked. Learned in the workshop, never for
   * free. 0 = never.
   */
  readonly bondGoldPm: number;
};

/**
 * ADR-0028 §2-§4: cool-head cools heat, iron-wings guards durability (which never wears since v3).
 * §7 (F-7b): lead-guard, last-gasp and pack-shadow are replaced by the new position skills.
 * §8 (F-8b.2): wind-hover cools heat and scavenger-stride guards the wings; their owners race
 * the v5 versions (`wind-hover-v5`, `scavenger-stride-v5`).
 */
export const WORKSHOP: WorkshopKnobs = {
  skillsOnly: true,
  retiredSkills: [
    "cool-head",
    "iron-wings",
    "last-gasp",
    "lead-guard",
    "pack-shadow",
    // F-8b.2: Cernícala's and Caracara's uniques race their v5 versions (`-v5`), without the
    // heat they cooled and the wings' guard
    "scavenger-stride",
    "scavenger-stride-inherited",
    "wind-hover",
    "wind-hover-inherited",
    // F-10.1 (plan F-10, owner 2026-12-14): Salida limpia was worth +5,4 m in the v5 against
    // ≈ 1 m for a generic white; the v5 races `clean-start-v5` (accel 0.05) and the v4 keeps this one
    "clean-start",
  ],
  // ADR-0028 §8: the kit rules (F-8a), on since the kits landed (F-8c). F-9c.1 (plan F-9c, owner
  // 2026-12-13): a crew's hint half as often (150 → 75 ‰) and a bond gold at 300 ‰ (was 500), so
  // a hint is rarer and the bond's gold costs 112 instead of 80
  kit: {
    kitHintPm: 200,
    goldNeedsHint: true,
    crewHint: { chancePm: 75, stepPm: 100 },
    bondGoldPm: 300,
  },
  // F-9b (plan F-9 «Precios», option B, owner 2026-12-12): by step, a white tied to a position or
  // a distance 80, a generic white 100, a gold 160. Here and not in each skill's `cost`, because
  // six of the generic whites are also the v4's and its prices stay (seven until F-10.1 retired
  // clean-start)
  skillPrices: {
    // position and distance whites
    "closer-breath": 80,
    "closer-kick": 80,
    "lead-breath": 80,
    "lead-kick": 80,
    "long-kick": 80,
    "long-reserve": 80,
    "medium-kick": 80,
    "mile-kick": 80,
    "pack-breath": 80,
    "pack-kick": 80,
    "sprint-kick": 80,
    "stalk-break": 80,
    "stalk-breath": 80,
    "stalk-kick": 80,
    // generic whites (all but curve-breath and clean-start-v5 also sold in the v4, at their own
    // `cost` there)
    "canyon-sense": 100,
    "clean-start-v5": 100,
    "corner-carver": 100,
    "curve-breath": 100,
    "gravity-friend": 100,
    "hill-lungs": 100,
    "second-wind": 100,
    "water-skimmer": 100,
    // golds
    "clean-start-gold": 160,
    "closer-breath-gold": 160,
    "closer-kick-gold": 160,
    "curve-breath-gold": 160,
    "lead-kick-gold": 160,
    "medium-kick-gold": 160,
    "pack-breath-gold": 160,
    "stalk-break-gold": 160,
  },
  // F-9c.2 (plan F-9c «Nota», option A, owner 2026-12-13): a gold takes its white's place and
  // counts double in the season's score; a white stays at `scorePerSkill` (20)
  scorePerGold: 40,
};

/** ADR-0028 §7: the skill conditions of a ruleset. Absent = none (v1-v4). */
export type SkillKnobs = {
  /**
   * A skill's `durationTicks` hold for a course of this many metres and stretch with the length:
   * `floor(ticks × length / durationRefM)`.
   */
  readonly durationRefM: number;
  /**
   * ADR-0054: in a season with the `wideRepertoire` mark every skill past the `from`-th makes all of
   * hers `stepPm` ‰ stronger, up to `maxPm`. Absent = no such season.
   */
  readonly wide?: { readonly from: number; readonly stepPm: number; readonly maxPm: number };
};

/**
 * ADR-0028 §10 (F-10.5, owner 2026-12-18 «sin doradas, como la jugadora»): the rivals' kit. Only
 * half of what a rival drew from the whole pool could fire in her race (a skill of another position
 * or distance stays out, `skillsForRace`), and she learned golds with no hint.
 */
export const FIELD: Pick<FieldConstants, "rivalKit"> = { rivalKit: true };

/**
 * ADR-0040 (owner 2026-12-22): a landing keeps at most the speed she brought.
 * ADR-0052 (owner 2026-12-29): room for every skill that can enter one race (8 before).
 */
export const RACE: Pick<RaceConstants, "landKeepMaxPm" | "maxSkills"> = {
  landKeepMaxPm: 1000,
  maxSkills: 24,
};

/**
 * ADR-0020 (2026-12-22): the inheritance card shows what the grandparents gave at the start.
 * ADR-0044 §7 (2026-12-25): a risk flight gives more courage (1400 before) and agility (300), so a
 * season that builds courage passes about as often as the reference one.
 * ADR-0045: the optional races of docs/design/temporada-v3.md T3, with the prize and the rivals measured on v5;
 * only a season whose `start` carries the mark has them.
 * ADR-0052 (owner 2026-12-29): no limit to the skills she learns.
 * ADR-0046 (owner 2026-12-27): a third less from every training, a harder brake and rivals to match, also behind a mark.
 */
export const SEASON: Pick<
  SeasonConstants,
  | "logAncestors"
  | "noSkillLimit"
  | "optionalRaces"
  | "leanStats"
  | "companions"
  | "riskFlightCourage"
  | "riskFlightAgility"
> = {
  logAncestors: true,
  noSkillLimit: true,
  riskFlightCourage: 1800,
  riskFlightAgility: 450,
  optionalRaces: {
    fatigue: 15,
    streakFatigue: 25,
    streakMoodPm: [0, 0, 500, 1000],
    winMood: 1,
    placePm: [1000, 900, 800, 700, 600, 500, 450, 400],
    pointsByStars: [25, 30, 40],
    rivalPmByStars: [1100, 1150, 1200],
    exigenteRivalPm: 1235,
    statGain: 66, // two stats: ≈ two base weeks (44 and its secondary, 22)
    fullRuns: 8,
    afterPm: 600,
    rivalHint: { places: 3, stepPm: 100 }, // ADR-0053: only where a `start` has the mark
  },
  leanStats: {
    trainBase: [31, 36, 40, 44, 48],
    growthBands: [
      [600, 700],
      [900, 400],
    ],
    riskFlightCourage: 1300,
    riskFlightAgility: 300,
    statInheritPerStar: 14,
    optionalStatGain: 46,
    rivalPm: 720,
    // ADR-0048: the usual letters × 0.777, and the box's steps where the same share of stats reaches
    gradeThresholds: [
      ["SS", 3080],
      ["S", 2800],
      ["A", 2530],
      ["B", 1980],
      ["C", 1710],
      ["D", 1440],
      ["E", 1170],
      ["F", 890],
      ["G", 0],
    ],
    statFloor: 300,
    starsByValue: [
      [0, [1000, 0, 0]],
      [450, [700, 300, 0]],
      [600, [250, 750, 0]],
      [850, [0, 500, 500]],
    ],
  },
  // ADR-0047 (owner 2026-12-27): two companions, chosen at the start; also only where a `start` has them
  companions: { basePm: 50, syncPm: 400 },
};

/**
 * ADR-0028 §7 (owner 2026-12-09): 2000 m, so today's durations keep their scale (the Travesía,
 * 3600 m, runs a skill 1.8 times longer). Running position and distance conditions are on with it.
 */
export const SKILLS: SkillKnobs = {
  durationRefM: 2000,
  // reached with 18 skills: no single skill is worth more than 8 m (docs/BRIEF.md)
  wide: { from: 6, stepPm: 150, maxPm: 2800 },
};

/** ADR-0029: how a ruleset makes the runners keep their positions. Absent = as before (v1-v4). */
export type PositionKnobs = {
  /**
   * A goal field runs the positions in turn (lead, pack, stalk, closer, then again), the player's
   * and any fixed rival's taken out first, the rest shuffled by `${raceSeed}/positions`. Every
   * rival draws generic wings of her position's style (no PW band). Off = the PW class (21.1).
   */
  readonly mixedField: boolean;
  /** ADR-0029 §P2: a runner ahead of her window holds back until the final; absent = never. */
  readonly hold?: HoldKnobs;
  /**
   * ADR-0029 §P3: ‰ of the cruise per position code (lead, pack, stalk, closer) and phase (start,
   * middle, final), on top of the wing's `stylePace`; absent = 1000 everywhere.
   */
  readonly pacePm?: readonly (readonly [number, number, number])[];
  /** ADR-0029 §P4: technique over her mean pushes the final cruise; absent = never. */
  readonly techFinal?: TechFinalKnobs;
  /** ADR-0044: courage over her mean pushes the final cruise; absent = never. */
  readonly courageFinal?: StatPushKnobs;
  /** ADR-0044: intelligence over her mean pushes the middle cruise; absent = never. */
  readonly intelMiddle?: StatPushKnobs;
};

/**
 * ADR-0044: the cruise pace of her position gains `fl(pm[position] × clamp(stat − mean, 0,
 * overMax), 1000)` ‰ in the stat's phase, where `mean` is the mean of her five stats. A stat under
 * her mean takes nothing away. `pm` per position code (lead, pack, stalk, closer).
 */
export type StatPushKnobs = {
  readonly pm: readonly [number, number, number, number];
  readonly overMax: number;
};

/**
 * ADR-0029 §P4: in the final phase the cruise pace of her position gains
 * `fl(pm[position] × clamp(T − mean, −relMax, relMax), 1000)` ‰, where `mean` is the mean of her
 * five stats (an even build gets nothing at any level). `pm` per position code (lead, pack,
 * stalk, closer).
 */
export type TechFinalKnobs = {
  readonly pm: readonly [number, number, number, number];
  readonly relMax: number;
};

/**
 * ADR-0029 §P2: before `finalStart`, a runner whose `posFrac` is below her position's window
 * (further forward) runs her cruise at `cruisePm` ‰, wants no boost and drains `hpPm` ‰ of her
 * hp. `windowLoPm` is the window's front edge per position code (lead, pack, stalk, closer).
 */
export type HoldKnobs = {
  /** ‰ of her cruise at her window's front edge. */
  readonly cruisePm: number;
  /**
   * ADR-0029 §P5: ‰ less per 1000 of `posFrac` she runs ahead of her window, so the further ahead
   * the harder she holds: `cruisePm − fl(depthPm × (windowLo − posFrac), 1000)`. Absent = 0.
   */
  readonly depthPm?: number;
  readonly hpPm: number;
  readonly windowLoPm: readonly [number, number, number, number];
};

/**
 * F-10.P1 (posiciones v5, option C, owner 2026-12-15): two of each position in a field of 8. A
 * one-position field let the player's position win by default (Peregrina raced 7 closers).
 */
export const POSITIONS: PositionKnobs = {
  mixedField: true,
  // F-10.P2 (owner 2026-12-16, «como el prototipo»): 91,5 % and 60 %; windows of a field of 8
  // (lead 1-3, pack 2-5, stalk 4-7, closer 6-8): front edges 0, 142, 428 and 714 ‰
  // F-10.P5 (owner 2026-12-18, «contención según la ventaja»): 93,5 % at the edge, 140 ‰ less per
  // 1000 of posFrac ahead (a closer leading the field runs at ≈ 83,5 %)
  // F-10 paso 3a (owner 2026-12-20, «s3 como se midió», ADR-0029 §P6): 45 % of her hp, not 60 %
  hold: { cruisePm: 935, depthPm: 140, hpPm: 450, windowLoPm: [0, 142, 428, 714] },
  // F-10.P3 (owner 2026-12-18, «solo ritmo», the variant that left B5 closest to passing): the
  // lead goes out and fades, the closer saves at the start and goes in the final
  // F-10 paso 3a (ADR-0029 §P6): the stalk at 997 ‰ in the middle and 993 ‰ in the final (at
  // 1000/1000 she won 32-36 % of the even field)
  // F-10 paso 3b.2 (owner 2026-12-21, «pistas más ese ritmo», ADR-0032 §5): with the v5's own
  // tracks the lead fades 1-2 ‰ less and the pack 1 ‰ less (the lead was under 15 % at 300-450)
  pacePm: [
    [1000, 987, 976],
    [985, 996, 991],
    [965, 997, 993],
    [950, 1000, 1005],
  ],
  // F-10.P4 (owner 2026-12-17, «Técnica sobre su media»): for the stalk and the closer
  techFinal: { pm: [0, 0, 60, 100], relMax: 400 },
  // ADR-0044 §7 (2026-12-25): +100 is worth 13 m of courage and 9 of intelligence at 450 (agility 30)
  courageFinal: { pm: [300, 300, 300, 300], overMax: 400 },
  intelMiddle: { pm: [150, 150, 150, 150], overMax: 400 },
};
