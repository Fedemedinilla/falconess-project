/**
 * ADR-0016 (owner 2026-11-13, «3 + 1»): crews like Umamusume's support cards. A crew that shows
 * up stands at ONE of its trainings, seen before choosing; below `minBond` it adds `basePm` ‰ to
 * that training, from `minBond` on («sintonía», the friendship training) `syncPm` ‰. Without
 * `crewSync` (v1, v2): every matching training, the maker's flat `trainingBonus`.
 */
import type { SeasonState } from "@falconess/schema";
import type { CrewSyncConstants } from "../rulesets/v1/constants.js";
import type { SimContext } from "./context.js";

export function crewSyncOf(ctx: SimContext): CrewSyncConstants | undefined {
  return ctx.ruleset.season.crewSync;
}

/** Whether a crew with this bond is in sintonía (always false without `crewSync`). */
export function inSync(ctx: SimContext, bond: number): boolean {
  const sync = crewSyncOf(ctx);
  return sync !== undefined && bond >= sync.minBond;
}

/** The companions of a season (or its `start`): undefined where every crew can be a friend. */
type WithCompanions = Partial<Pick<SeasonState, "companions">>;

/**
 * A crew's bonus at a training, ‰, by its bond (`crewSync`, or `companions` in a season that chose
 * them) or its maker's flat bonus.
 */
export function crewBonusPm(
  ctx: SimContext,
  manufacturer: string,
  bond: number,
  state: WithCompanions,
): number {
  const sync = crewSyncOf(ctx);
  if (!sync) return Math.round(ctx.content.getManufacturer(manufacturer).crew.trainingBonus * 1000);
  const pays = state.companions === undefined ? sync : (ctx.ruleset.season.companions ?? sync);
  return bond >= sync.minBond ? pays.syncPm : pays.basePm;
}

/** ADR-0047: whether the bond with this crew can grow: a companion's, or any without companions. */
export function canBond(state: WithCompanions, manufacturer: string): boolean {
  return state.companions === undefined || state.companions.includes(manufacturer);
}

/**
 * ADR-0047: throws on companions the ruleset has no bonuses for, or that are not two different
 * makers of the hangar in its order (the box hashes the inputs: one pair, one hash).
 */
export function checkCompanions(
  ctx: SimContext,
  start: WithCompanions,
  makers: readonly string[],
): void {
  if (start.companions === undefined) return;
  if (ctx.ruleset.season.companions === undefined || crewSyncOf(ctx) === undefined)
    throw new Error(`ruleset ${ctx.ruleset.version} has no companions (ADR-0047)`);
  const [first = "", second = ""] = start.companions;
  const at = makers.indexOf(first);
  if (at < 0 || makers.indexOf(second) <= at)
    throw new Error(
      `companions ${first}, ${second}: two different crews of the hangar, in its order (ADR-0047)`,
    );
}
