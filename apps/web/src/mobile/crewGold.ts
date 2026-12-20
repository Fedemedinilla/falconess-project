/**
 * The crews' bond golds (F-10.7b, ADR-0028 §8), pure and text-free: `weekFx` (mobile/flow's beats)
 * and the Cuadrillas panel read it.
 */
import type { SeasonState } from "@falconess/schema";
import { kitOf, type SimContext, skillAvailable } from "@falconess/sim";

/**
 * What a crew's bond teaches (F-10.7b, ADR-0028 §8, a Pal's friendship): its gold (`crew.bondGold`)
 * and where she stands, `bond` with `toGo` points to `bondMax`, `taught` once the bond reached it
 * (the gold is unlocked, at least `bondGoldPm` ‰ off), `learned` once she bought it. Undefined on a
 * ruleset without the crews' golds (v1-v4) or for a crew that has none.
 */
export function crewGold(
  ctx: SimContext,
  state: Pick<SeasonState, "bond" | "learnedSkills">,
  manufacturerId: string,
):
  | { readonly gold: string; readonly status: "bond" | "taught" | "learned"; readonly toGo: number }
  | undefined {
  const gold = ctx.content.getManufacturer(manufacturerId).crew.bondGold;
  if (kitOf(ctx).bondGoldPm <= 0 || gold === undefined || !skillAvailable(ctx, gold))
    return undefined;
  const toGo = Math.max(0, ctx.ruleset.season.bondMax - (state.bond[manufacturerId] ?? 0));
  const status = state.learnedSkills.includes(gold) ? "learned" : toGo === 0 ? "taught" : "bond";
  return { gold, status, toGo };
}
