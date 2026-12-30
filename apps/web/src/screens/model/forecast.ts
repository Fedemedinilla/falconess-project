/**
 * The forecast of a race (owner 2026-12-30: «para que no se mande y pierda carreras a ciegas»): a
 * mark for each of her stats against what the race asks, one for her distance letter, and how hard
 * it is to reach what she runs for. It reads her stats, letters, mood and position next to the mean
 * of the rivals who will run; never her skills (nor the rivals'), and it runs no race.
 * docs/formulas.md «El pronóstico de una carrera» has the numbers, how they were measured and what to
 * measure again when the balance moves.
 */
import {
  type Aptitude,
  type Distance,
  type FalconessStats,
  type OptionalOffer,
  type Position,
  type RaceEntry,
  type SeasonState,
  STAT_NAMES,
  type StatName,
} from "@falconess/schema";
import {
  goalForTurn,
  goalRaceSetup,
  optionalRaceSetup,
  PLAYER_RUNNER_ID,
  type SimContext,
} from "@falconess/sim";
import { raceDistance } from "./position";

/** Owner 2026-12-30: O is fine, − is just enough, X falls short. */
export type ForecastMark = "good" | "tight" | "short";
export type Difficulty = "easy" | "even" | "hard" | "very-hard";

export type Forecast = {
  readonly stats: Readonly<Record<StatName, ForecastMark>>;
  readonly distance: {
    readonly name: Distance;
    readonly letter: Aptitude;
    readonly mark: ForecastMark;
  };
  /** How hard it is to reach the place she runs for: the first in an optional race, or the goal's. */
  readonly difficulty: Difficulty;
  /** She ends in this place or better about three times in four. */
  readonly usualPlace: number;
};

/** The numbers were measured on the v5: an older season shows no forecast. */
const MEASURED_RULESET = "v5";

type ByDistance = Readonly<Record<Distance, number>>;
const each = (n: number): ByDistance => ({ sprint: n, mile: n, medium: n, long: n });

/** What a race asks of each stat, as a multiple of its rivals' mean in it. */
const ASKED: Readonly<Record<StatName, ByDistance>> = {
  agility: each(1.3),
  stamina: { sprint: 0.7, mile: 0.7, medium: 1, long: 1.15 },
  technique: each(1.1),
  courage: each(0.8),
  intelligence: each(0.8),
};
/** From this share of what is asked, a stat is just enough. */
const TIGHT_FROM = 0.85;

/** Log-odds per unit of ln(her stat / the rivals' mean). */
const WEIGHT: Readonly<Record<StatName, ByDistance>> = {
  agility: each(5.8),
  stamina: { sprint: 0.1, mile: 0.1, medium: 2.4, long: 3.1 },
  technique: each(2.9),
  courage: each(0),
  intelligence: each(0.9),
};
const MOOD_WEIGHT = 0.22;
/** Log-odds of her distance letter: A or better, B, C or worse. */
const DISTANCE_WEIGHT: Readonly<Record<ForecastMark, number>> = { good: 1, tight: 0, short: -1.8 };
/** Log-odds of her race position. */
const POSITION_WEIGHT: Readonly<Record<Position, number>> = {
  lead: 0,
  pack: 0,
  stalk: -0.9,
  closer: -1,
};
/** Log-odds of ending in the first 1, 2 … 7 places when everything above adds up to 0. */
const PLACE_CUTS = [-2.05, -1.03, -0.29, 0.38, 1.09, 1.93, 3.11] as const;

const EASY_FROM = 0.75;
const EVEN_FROM = 0.5;
const HARD_FROM = 0.25;
const USUAL_FROM = 0.75;

export function difficultyFor(chance: number): Difficulty {
  if (chance >= EASY_FROM) return "easy";
  if (chance >= EVEN_FROM) return "even";
  return chance >= HARD_FROM ? "hard" : "very-hard";
}

/** The mark of a stat at `share` of what the race asks. */
export function statMark(share: number): ForecastMark {
  if (share >= 1) return "good";
  return share >= TIGHT_FROM ? "tight" : "short";
}

/** A letter A or better is fine, a B (the rivals') is just enough, a C or worse falls short. */
export function distanceMark(letter: Aptitude): ForecastMark {
  if (letter === "S" || letter === "A") return "good";
  return letter === "B" ? "tight" : "short";
}

/** The mean of the rivals in each stat. */
function rivalMeans(entries: readonly RaceEntry[]): FalconessStats {
  const rivals = entries.filter((e) => e.runnerId !== PLAYER_RUNNER_ID);
  const mean = { agility: 1, stamina: 1, technique: 1, courage: 1, intelligence: 1 };
  for (const stat of STAT_NAMES)
    mean[stat] = Math.max(
      1,
      rivals.reduce((sum, e) => sum + e.stats[stat], 0) / Math.max(1, rivals.length),
    );
  return mean;
}

/** The chance (0 … 1) of ending in the first `place` places. */
function chanceOf(score: number, place: number): number {
  const cut = PLACE_CUTS[place - 1];
  return cut === undefined ? 1 : 1 / (1 + Math.exp(-(score + cut)));
}

function forecast(
  ctx: SimContext,
  state: SeasonState,
  courseId: string,
  entries: readonly RaceEntry[],
  position: Position,
  place: number,
): Forecast | undefined {
  const d = raceDistance(ctx, state, courseId);
  if (d === undefined) return undefined;
  const rivals = rivalMeans(entries);
  const stats = {} as Record<StatName, ForecastMark>;
  const mark = distanceMark(d.letter);
  let score = DISTANCE_WEIGHT[mark] + POSITION_WEIGHT[position] + MOOD_WEIGHT * state.mood;
  for (const stat of STAT_NAMES) {
    const level = state.stats[stat] / rivals[stat];
    stats[stat] = statMark(level / ASKED[stat][d.distance]);
    score += WEIGHT[stat][d.distance] * Math.log(Math.max(level, 0.01));
  }
  let usualPlace = 1;
  while (chanceOf(score, usualPlace) < USUAL_FROM) usualPlace += 1;
  return {
    stats,
    distance: { name: d.distance, letter: d.letter, mark },
    difficulty: difficultyFor(chanceOf(score, place)),
    usualPlace,
  };
}

/** The forecast of an optional race run in `position`: how hard it is to win it. */
export function offerForecast(
  ctx: SimContext,
  state: SeasonState,
  offer: OptionalOffer,
  position: Position,
): Forecast | undefined {
  if (ctx.ruleset.version !== MEASURED_RULESET) return undefined;
  const { entries } = optionalRaceSetup(ctx, state, offer, position);
  return forecast(ctx, state, offer.courseId, entries, position, 1);
}

/** The forecast of this week's goal race run in `position`: how hard it is to reach its goal. */
export function goalForecast(
  ctx: SimContext,
  state: SeasonState,
  position: Position,
): Forecast | undefined {
  const goal = goalForTurn(ctx, state);
  if (ctx.ruleset.version !== MEASURED_RULESET || goal === undefined) return undefined;
  const { entries } = goalRaceSetup(ctx, state, goal, position);
  return forecast(ctx, state, goal.courseId, entries, position, goal.minPlace);
}
