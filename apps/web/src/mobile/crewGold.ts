/**
 * The crews' bond golds (F-10.7b, ADR-0028 §8), pure and text-free: `weekFx` (mobile/flow's beats)
 * and the Cuadrillas panel read it.
 */
import type { SeasonState } from "@falconess/schema";
import {
  bondGoldFor,
  canBond,
  kitOf,
  type SimContext,
  skillAvailable,
  upgradeAllows,
} from "@falconess/sim";

/**
 * Where she stands with a crew's bond gold, `toGo` points from `bondMax`: `bond`, on the way to
 * `gold`; `taught` once the bond reached the top (the gold is unlocked, at least `bondGoldPm` ‰
 * off); `learned` once she bought it. With her repertoire (ADR-0042) also `waits`, taught but not in
 * the workshop until she learns its white; `hers`, on the way to one of her golds that the crew
 * cannot name yet; and `none`, it taught nothing or has nothing left to teach: in those last two
 * `gold` is the crew's own, which is not what she gets.
 */
export type CrewGold = {
  readonly gold: string;
  readonly status: "bond" | "hers" | "waits" | "taught" | "learned" | "none";
  readonly toGo: number;
};

/**
 * What a crew's bond teaches (F-10.7b, ADR-0028 §8, a Pal's friendship): its gold, `crew.bondGold`.
 * With her repertoire it teaches a gold of hers that still gains her something (`bondGoldFor`): at
 * the top, the one the log names; before it, the crew's own only while it is the one she would get.
 * Undefined on a ruleset without the crews' golds (v1-v4), for a crew that has none, or for one that
 * is not her companion (ADR-0047): their bond never grows.
 */
export function crewGold(
  ctx: SimContext,
  state: SeasonState,
  manufacturerId: string,
): CrewGold | undefined {
  if (!canBond(state, manufacturerId)) return undefined;
  const pm = kitOf(ctx).bondGoldPm;
  const own = ctx.content.getManufacturer(manufacturerId).crew.bondGold;
  if (pm <= 0 || own === undefined || !skillAvailable(ctx, own)) return undefined;
  const toGo = Math.max(0, ctx.ruleset.season.bondMax - (state.bond[manufacturerId] ?? 0));
  if (state.repertoire === true) {
    // a gold she learned or whose hint is at its cap never gains again: none now is none for good
    const gold = toGo === 0 ? bondHint(state, manufacturerId) : bondGoldFor(ctx, state, own, pm);
    if (gold === undefined) return { gold: own, status: "none", toGo };
    if (toGo > 0) return { gold: own, status: gold === own ? "bond" : "hers", toGo };
    if (state.learnedSkills.includes(gold)) return { gold, status: "learned", toGo };
    // the workshop does not list a gold until she has its white (ADR-0028 §7)
    const listed = upgradeAllows(ctx, state.learnedSkills, gold);
    return { gold, status: listed ? "taught" : "waits", toGo };
  }
  const status = state.learnedSkills.includes(own) ? "learned" : toGo === 0 ? "taught" : "bond";
  return { gold: own, status, toGo };
}

/** The gold the season's log says the crew's bond taught her (once a season: a bond never drops). */
function bondHint(state: SeasonState, manufacturerId: string): string | undefined {
  return state.log
    .flatMap((e) => e.hints ?? [])
    .find((h) => h.source === "bond" && h.crew === manufacturerId)?.skill;
}
