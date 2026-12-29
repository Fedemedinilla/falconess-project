import { Rng } from "@falconess/rng";
import {
  type OptionalOffer,
  type Position,
  type RaceLog,
  type RaceOutcome,
  type RunInput,
  type SeasonState,
  STAT_NAMES,
} from "@falconess/schema";
import { type GoalRaceSetup, generateField, playerEntryInput } from "../race/field.js";
import { distanceOfLength, flightOf } from "../race/flight.js";
import type { OptionalRaceConstants } from "../rulesets/index.js";
import { aptitudeRank } from "../stats.js";
import { changeFatigue, changeMood, type Draft, note, type SimContext } from "./context.js";
import { difficultyOf, seasonGoalsOf } from "./difficulty.js";
import { recordRace } from "./goals.js";
import { leanStatGain, rivalLevel } from "./lean.js";
import { teachRivalHint } from "./rival-hint.js";
import { raceLossCostsMood } from "./rules.js";
import { applyStat, softenedGain } from "./training.js";

/**
 * ADR-0045: the optional races of a season (docs/design/temporada-v3.md T3). A week the calendar
 * offers them, she may race one of its tracks instead of training. Only a season whose `start`
 * carries `optionalRaces` has them; without the mark nothing here runs and no draw moves.
 */
type OptionalInput = Extract<RunInput, { kind: "race:optional" }>;
type Marked = Pick<
  SeasonState,
  "seed" | "falconessId" | "difficulty" | "optionalRaces" | "distanceAptitude" | "leanStats"
>;

const MONTH_WEEKS = 4;
/** Most weeks of a month with races to choose (the owner's «2 o 3 semanas por mes»). */
const MAX_WEEKS_PER_MONTH = 3;

/** The rules of the optional races, or undefined for a season (or its `start`) without them. */
export function optionalRacesOf(
  ctx: SimContext,
  state: Pick<SeasonState, "optionalRaces"> & Partial<Pick<SeasonState, "leanStats">>,
): OptionalRaceConstants | undefined {
  if (state.optionalRaces !== true) return undefined;
  const K = ctx.ruleset.season.optionalRaces;
  if (K === undefined || ctx.content.raceOffers === undefined)
    throw new Error(`ruleset ${ctx.ruleset.version} has no optional races`);
  if (state.leanStats !== true) return K;
  // ADR-0046: the leaner prize, and rivals to match
  const [one, two, three] = K.rivalPmByStars;
  const level = (pm: number) => rivalLevel(ctx, state, pm);
  return {
    ...K,
    statGain: leanStatGain(ctx, state, K.statGain),
    rivalPmByStars: [level(one), level(two), level(three)],
  };
}

/**
 * The weeks with races to choose: never week 1, a goal race's week or the one before it. A week of
 * each month first and then a second and a third, in an order of months drawn each time, until the
 * calendar's `offerWeeks`; fewer when the goals leave no room.
 */
function offerWeeks(ctx: SimContext, state: Marked, count: number, rng: Rng): number[] {
  const goals = new Set(seasonGoalsOf(ctx, state).map((g) => g.turn));
  const months: number[][] = [];
  for (let first = 1; first <= ctx.ruleset.season.turns; first += MONTH_WEEKS) {
    const free: number[] = [];
    for (let t = first; t < first + MONTH_WEEKS && t <= ctx.ruleset.season.turns; t++)
      if (t > 1 && !goals.has(t) && !goals.has(t + 1)) free.push(t);
    months.push(rng.shuffle("race", free));
  }
  const out: number[] = [];
  for (let round = 0; round < MAX_WEEKS_PER_MONTH; round++)
    for (const m of rng.shuffle("race", months)) {
      const week = m[round];
      if (week !== undefined && out.length < count) out.push(week);
    }
  return out.sort((a, b) => a - b);
}

/**
 * Every offer of the season by week, known from the start (nothing she does moves it): its own
 * `Rng(`${seed}/offers`)`. The month's track takes a place on `monthTrackWeeks` of its weeks; the
 * rest go round the catalogue, shuffled anew each time it runs out. A week shows at most one
 * track of her best distances (letter A or better) while there is another to show. The worse her
 * letter, the fewer stars: A or better ★★★, B ★★, C or worse ★.
 */
export function seasonOffers(
  ctx: SimContext,
  state: Marked,
): ReadonlyMap<number, readonly OptionalOffer[]> {
  const out = new Map<number, readonly OptionalOffer[]>();
  if (optionalRacesOf(ctx, state) === undefined) return out;
  const C = ctx.content.raceOffers;
  if (C === undefined) return out;
  const rng = new Rng(`${state.seed}/offers`);
  const F = flightOf(ctx.ruleset);
  const starsOf = (courseId: string): OptionalOffer["stars"] => {
    if (F === null || state.distanceAptitude === undefined) return 2;
    const length = ctx.content.getCourse(courseId).segments.reduce((a, s) => a + s.length, 0);
    const rank = aptitudeRank(state.distanceAptitude[distanceOfLength(F, length * 1000)]);
    return rank >= aptitudeRank("A") ? 3 : rank === aptitudeRank("B") ? 2 : 1;
  };
  const stars = new Map(C.catalogue.map((id) => [id, starsOf(id)]));
  const queue: string[] = [];
  const ofMonth = new Map<number, number>();
  for (const week of offerWeeks(ctx, state, C.offerWeeks, rng)) {
    const month = Math.floor((week - 1) / MONTH_WEEKS);
    const shown = ofMonth.get(month) ?? 0;
    ofMonth.set(month, shown + 1);
    const picks: string[] = [];
    const star = C.monthTrack[month];
    if (star !== undefined && shown < C.monthTrackWeeks) picks.push(star);
    while (picks.length < Math.min(C.offersPerWeek, C.catalogue.length)) {
      const best = picks.some((id) => stars.get(id) === 3);
      const next = () =>
        queue.findIndex((id) => !picks.includes(id) && !(best && stars.get(id) === 3));
      let i = next();
      if (i < 0) {
        queue.push(...rng.shuffle("race", C.catalogue));
        i = next();
      }
      if (i < 0) i = queue.findIndex((id) => !picks.includes(id));
      const [id] = queue.splice(i, 1);
      if (id === undefined) throw new Error("optional races: no track left to offer");
      picks.push(id);
    }
    out.set(
      week,
      picks.map((courseId) => ({ courseId, stars: stars.get(courseId) ?? 2 })),
    );
  }
  return out;
}

/** The races she may choose this week; empty without the mark or in a week with none. */
export function optionalOffers(
  ctx: SimContext,
  state: Marked & Pick<SeasonState, "turn">,
): readonly OptionalOffer[] {
  return seasonOffers(ctx, state).get(state.turn) ?? [];
}

/** The offer an input takes, or undefined when this week does not have it. */
export function offerOf(
  ctx: SimContext,
  state: Marked & Pick<SeasonState, "turn">,
  input: OptionalInput,
): OptionalOffer | undefined {
  return optionalOffers(ctx, state).find((o) => o.courseId === input.courseId);
}

/** How many weeks in a row she would have raced with this one, goal races included. */
export function raceStreak(state: Pick<SeasonState, "turn" | "raceResults">): number {
  let n = 1;
  for (let i = state.raceResults.length - 1; i >= 0; i--) {
    if (state.raceResults[i]?.turn !== state.turn - n) break;
    n += 1;
  }
  return n;
}

/** What racing this week costs, known before she chooses: her vigor and the chance (‰) of −1 mood. */
export function optionalRaceCost(
  K: OptionalRaceConstants,
  state: Pick<SeasonState, "turn" | "raceResults">,
): { readonly fatigue: number; readonly moodPm: number } {
  const streak = raceStreak(state);
  return {
    fatigue: streak >= 3 ? K.streakFatigue : K.fatigue,
    moodPm: K.streakMoodPm[Math.min(streak, K.streakMoodPm.length) - 1] ?? 0,
  };
}

/**
 * What each of the two stats of the next optional race gets when she wins it, before her
 * diminishing returns: the season's first `fullRuns` pay whole and the rest `afterPm` ‰.
 */
export function optionalStatGain(
  K: OptionalRaceConstants,
  state: Pick<SeasonState, "raceResults">,
): number {
  const runs = state.raceResults.filter((r) => r.optional !== undefined).length;
  return Math.floor((K.statGain * (runs < K.fullRuns ? 1000 : K.afterPm)) / 1000);
}

/** The mean of its rivals, ‰ of a goal field's that week: by its stars and her difficulty. */
export function optionalRivalPm(
  K: OptionalRaceConstants,
  state: Pick<SeasonState, "difficulty">,
  stars: OptionalOffer["stars"],
): number {
  const pm = K.rivalPmByStars[stars - 1] ?? 1000;
  return difficultyOf(state) === "exigente" ? Math.floor((pm * K.exigenteRivalPm) / 1000) : pm;
}

/**
 * Everything an optional race runs on, like `goalRaceSetup`: the seed is the week's, and the field
 * is a goal race's with the rivals' mean × the ‰ of its stars (`rivalPmByStars`, ADR-0014's lever).
 */
export function optionalRaceSetup(
  ctx: SimContext,
  state: SeasonState,
  offer: OptionalOffer,
  position?: Position,
): GoalRaceSetup {
  const K = optionalRacesOf(ctx, state);
  if (K === undefined) throw new Error("the season has no optional races");
  const course = ctx.content.getCourse(offer.courseId);
  const raceSeed = `${state.seed}/race/${state.turn}`;
  const entries = generateField(ctx.ruleset, ctx.content, {
    course,
    turn: state.turn,
    raceSeed,
    player: playerEntryInput(state, position),
    fieldPm: optionalRivalPm(K, state, offer.stars),
  });
  return { course, raceSeed, entries };
}

/**
 * The week's optional race. She runs as she is; then it pays by her place (‰ of the best prize):
 * skill points by the stars, and two stats of the five, drawn, after their diminishing returns. A
 * place among the first teaches a rival's technique where the season has them (ADR-0053). A win lifts her mood and a bad place costs it, as in a goal race; then comes the cost of the week.
 * Losing it never ends the season. Draws only on the input's own `rng`, stream `training`.
 */
export function runOptionalRace(
  ctx: SimContext,
  d: Draft,
  input: OptionalInput,
  rng: Rng,
  onLog?: (log: RaceLog) => void,
): RaceOutcome {
  const K = optionalRacesOf(ctx, d);
  const offer = offerOf(ctx, d, input);
  if (K === undefined || offer === undefined) throw new Error(`no optional race ${input.courseId}`);
  const cost = optionalRaceCost(K, d);
  const raw = optionalStatGain(K, d);
  const setup = optionalRaceSetup(ctx, d, offer, input.position);
  const { log, entry } = recordRace(ctx, d, setup, onLog !== undefined);
  const placePm = K.placePm[entry.place - 1] ?? 0;
  const points = Math.floor(((K.pointsByStars[offer.stars - 1] ?? 0) * placePm) / 1000);
  entry.optional = { stars: offer.stars, points };
  const hint = teachRivalHint(ctx, d, entry, setup.course);
  if (hint !== undefined) entry.optional.hint = hint;
  d.skillPoints += points;
  note(d, "log.race.optional");

  for (const stat of rng.shuffle("training", STAT_NAMES).slice(0, 2)) {
    const gain = Math.floor((raw * placePm) / 1000);
    if (gain > 0) applyStat(ctx, d, stat, softenedGain(ctx, d.stats[stat], gain, d));
  }

  const outcome: RaceOutcome = entry.place === 1 ? "win" : entry.place <= 3 ? "podium" : "lose";
  d.lastRace = { turn: d.turn, outcome };
  if (entry.place === 1) changeMood(d, K.winMood, "race-win");
  else if (raceLossCostsMood(ctx.ruleset, entry.place)) changeMood(d, -1, "race-loss");
  changeFatigue(ctx, d, cost.fatigue);
  if (cost.moodPm > 0 && rng.chancePermille("training", cost.moodPm))
    changeMood(d, -1, "race-streak");
  onLog?.(log);
  return outcome;
}
