import type { NamedRival, SeasonGoal, SeasonState } from "@falconess/schema";
import type { InheritanceConstants, SeasonConstants } from "../rulesets/v1/constants.js";
import type { SimContext } from "./context.js";

/**
 * ADR-0046: the leaner stats. A season whose `start` carries `leanStats` reads what a week, a box
 * and an optional race give from `season.leanStats`, and its rivals come down with it. Without the
 * mark every reader gets the ruleset's own constants, so a season saved before replays as it was.
 */
type Marked = Partial<Pick<SeasonState, "leanStats">>;

/** The leaner table of a season (or its `start`), or undefined without the mark. */
function leanOf(ctx: SimContext, state: Marked) {
  if (state.leanStats !== true) return undefined;
  const lean = ctx.ruleset.season.leanStats;
  if (lean === undefined)
    throw new Error(`ruleset ${ctx.ruleset.version} has no leanStats (ADR-0046)`);
  return lean;
}

type StatConstants = Pick<
  SeasonConstants,
  "trainBase" | "growthBands" | "riskFlightCourage" | "riskFlightAgility" | "statInheritPerStar"
>;

/** The constants of what she gains in this season: the leaner ones, or the ruleset's. */
export function statConstants(ctx: SimContext, state: Marked): StatConstants {
  return leanOf(ctx, state) ?? ctx.ruleset.season;
}

/** The letters of this season, best first: each with the score it asks for (ADR-0048). */
export function gradeLadder(ctx: SimContext, state: Marked): SeasonConstants["gradeThresholds"] {
  return (leanOf(ctx, state) ?? ctx.ruleset.season).gradeThresholds;
}

/** How this season's box draws its stat and stars (ADR-0048); undefined on v1 and v2. */
export function boxStatRule(
  ctx: SimContext,
  state: Marked,
): Pick<InheritanceConstants, "statFloor" | "starsByValue"> | undefined {
  return leanOf(ctx, state) ?? ctx.ruleset.season.inheritance;
}

/** An optional race's prize in this season, given the ruleset's. */
export function leanStatGain(ctx: SimContext, state: Marked, statGain: number): number {
  return leanOf(ctx, state)?.optionalStatGain ?? statGain;
}

/** A rival level in ‰ (a field's mean, a mirror's floor) as this season runs it. */
export function rivalLevel(ctx: SimContext, state: Marked, pm: number): number {
  const lean = leanOf(ctx, state);
  return lean === undefined ? pm : Math.floor((pm * lean.rivalPm) / 1000);
}

/** The field's ‰ a goal race runs at: undefined stays undefined where nothing changes it. */
export function goalFieldPm(
  ctx: SimContext,
  state: Marked,
  goal: Pick<SeasonGoal, "fieldPm" | "leanFieldPm">,
): number | undefined {
  return leanOf(ctx, state) === undefined
    ? goal.fieldPm
    : rivalLevel(ctx, state, goal.leanFieldPm ?? goal.fieldPm ?? 1000);
}

/** A rival built on the player's level (the mirror, a named one), with her floor as this season runs it. */
export function atRivalLevel<R extends Pick<NamedRival, "floorPm">>(
  ctx: SimContext,
  state: Marked,
  rival: R,
): R {
  return leanOf(ctx, state) === undefined
    ? rival
    : { ...rival, floorPm: rivalLevel(ctx, state, rival.floorPm) };
}
