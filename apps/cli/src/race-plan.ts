import {
  courseLength,
  type OptionalOffer,
  type RunInput,
  type SeasonState,
} from "@falconess/schema";
import {
  advanceSeason,
  bestLetterPosition,
  optionalOffers,
  optionalRacesOf,
  optionalRivalPm,
  raceStreak,
  type SimContext,
  STAT_ORDER,
  statCap,
  statTotal,
} from "@falconess/sim";
import { advanceAtOwnerLevel, scaleStats } from "./balance/owner-level.js";
import { attentivePolicy } from "./policy.js";

/**
 * ADR-0045: how many of the season's optional races a player runs. `never` is the attentive player
 * of ADR-0010; `monthly` and `twice` race once or twice a month; `winner` races only what she
 * expects to win; `always`, every week that offers one.
 */
export const RACE_PLANS = ["never", "monthly", "twice", "winner", "always"] as const;
export type RacePlan = (typeof RACE_PLANS)[number];

const WEEKS_PER_MONTH = 4;
/** `winner` races when her stats are at least this ‰ of the field's mean. */
export const WINNER_FROM_PM = 1150;

/** Her stat total next to the mean total of that race's rivals, ‰. */
export function levelPm(ctx: SimContext, state: SeasonState, offer: OptionalOffer): number {
  const F = ctx.ruleset.field;
  const K = optionalRacesOf(ctx, state);
  const pm = K ? optionalRivalPm(K, state, offer.stars) : 1000;
  const mean = Math.max(1, Math.floor(((F.rivalBase + F.rivalPerTurn * state.turn) * pm) / 1000));
  return Math.floor((statTotal(state.stats) * 1000) / (5 * mean));
}

/**
 * The optional race `plan` runs this week, or undefined when she trains. `ownerPm` is the ‰ her
 * stats race at (`advanceRacingAtOwnerLevel`), for the plan that weighs her chances.
 */
export function planRace(
  ctx: SimContext,
  state: SeasonState,
  plan: RacePlan,
  ownerPm = 1000,
): Extract<RunInput, { kind: "race:optional" }> | undefined {
  if (plan === "never" || state.pendingEvent || state.injuryTurns > 0) return undefined;
  const offers = [...optionalOffers(ctx, state)].sort(
    (a, b) =>
      b.stars - a.stars ||
      courseLength(ctx.content.getCourse(a.courseId)) -
        courseLength(ctx.content.getCourse(b.courseId)) ||
      (a.courseId < b.courseId ? -1 : 1),
  );
  const month = (turn: number) => Math.floor((turn - 1) / WEEKS_PER_MONTH);
  const run = state.raceResults.filter(
    (r) => r.optional !== undefined && month(r.turn) === month(state.turn),
  ).length;
  if (plan === "monthly" && run >= 1) return undefined;
  if (plan === "twice" && run >= 2) return undefined;
  // a third race in a row costs more vigor and her mood
  if (plan !== "always" && raceStreak(state) >= 3) return undefined;
  const offer =
    plan === "winner"
      ? offers.find((o) => levelPm(ctx, state, o) * ownerPm >= WINNER_FROM_PM * 1000)
      : offers[0];
  if (offer === undefined) return undefined;
  return {
    kind: "race:optional",
    courseId: offer.courseId,
    position: bestLetterPosition(ctx, state),
  };
}

/** The attentive player with a plan for the optional races; a workshop visit still comes first. */
export function racingPolicy(
  ctx: SimContext,
  state: SeasonState,
  plan: RacePlan,
  ownerPm = 1000,
): RunInput {
  const input = attentivePolicy(ctx, state);
  if (input.kind === "workshop:visit") return input;
  return planRace(ctx, state, plan, ownerPm) ?? input;
}

/**
 * `advanceAtOwnerLevel` for a season with optional races: those too run with her stats × `pm` ‰,
 * and what she won is added to her real stats. The prize's diminishing returns see the scaled
 * stats, so it pays a little less than it would to her.
 */
export function advanceRacingAtOwnerLevel(
  ctx: SimContext,
  state: SeasonState,
  input: RunInput,
  pm: number,
): SeasonState {
  if (input.kind !== "race:optional") return advanceAtOwnerLevel(ctx, state, input, pm);
  const scaled = scaleStats(state.stats, pm, statCap(ctx.ruleset, state));
  const raced = advanceSeason(ctx, { ...state, stats: scaled }, input);
  const stats = { ...raced.stats };
  for (const k of STAT_ORDER) stats[k] += state.stats[k] - scaled[k];
  return { ...raced, stats };
}
