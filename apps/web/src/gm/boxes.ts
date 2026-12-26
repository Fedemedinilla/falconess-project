import type { Aptitude, BlackBox, Grade, Position, StatName } from "@falconess/schema";
import { DISTANCES } from "@falconess/schema";
import { type SimContext, uniqueSkillsOf } from "@falconess/sim";

/** What the game-master panel asks for to make a box. */
export type GmBoxOrder = {
  readonly falconessId: string;
  readonly grade: Grade;
  readonly stat: StatName;
  readonly stars: 1 | 2 | 3;
  /** Up to three skills with their stars (ADR-0020). */
  readonly skills: readonly { readonly id: string; readonly stars: 1 | 2 | 3 }[];
  /** Her unique skill, at `uniqueStars` (the stat's stars unless given). */
  readonly unique: boolean;
  readonly uniqueStars?: 1 | 2 | 3;
  /** How many parents the box keeps (0-2): copies of itself without them, for the grandparents. */
  readonly grandparents: 0 | 1 | 2;
  readonly charges: 0 | 1 | 2;
  /** Makes the id unique (the panel passes the time). */
  readonly tag: string;
};

const RANK = "GFEDCBAS";

/**
 * A black box made to order for the game-master build (testing items and inheritance without
 * playing seasons): the ruleset's version, her best position letter and her best distance, the
 * factors asked for. Never in a normal build.
 */
export function gmBox(ctx: SimContext, o: GmBoxOrder): BlackBox {
  const f = ctx.content.getFalconess(o.falconessId);
  const own = uniqueSkillsOf(ctx, f)[0];
  const letters = Object.entries(f.positionAptitude) as [Position, Aptitude][];
  const [key, letter] = letters.reduce((a, b) => (RANK.indexOf(b[1]) > RANK.indexOf(a[1]) ? b : a));
  const d = f.distanceAptitude;
  const best =
    d === undefined
      ? undefined
      : DISTANCES.reduce((a, b) => (RANK.indexOf(d[b]) > RANK.indexOf(d[a]) ? b : a));
  const factors: BlackBox["factors"] = {
    stat: { stat: o.stat, stars: o.stars },
    aptitude: {
      kind: "position",
      key,
      letter,
      stars: o.stars,
    },
    ...(d !== undefined && best !== undefined ? { distance: { key: best, letter: d[best] } } : {}),
    skills: o.skills.slice(0, 3).map((s) => s.id),
    skillStars: o.skills.slice(0, 3).map((s) => s.stars),
    ...(o.unique && own !== undefined
      ? { unique: { skill: own, stars: o.uniqueStars ?? o.stars } }
      : {}),
    // her sponsor: the crew a box of hers favours
    frameAffinity: f.sponsor,
  };
  return {
    id: `gm-${o.falconessId}-${o.tag}`,
    rulesetVersion: ctx.ruleset.version,
    falconessId: o.falconessId,
    grade: o.grade,
    factors,
    ancestors: Array.from({ length: o.grandparents }, () => ({
      falconessId: o.falconessId,
      factors,
    })),
    charges: o.charges,
    seed: `gm-${o.tag}`,
    inputsHash: "gm",
  };
}
