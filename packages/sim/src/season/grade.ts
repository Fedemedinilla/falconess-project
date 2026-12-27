import { fnv1a32, Rng } from "@falconess/rng";
import type {
  Aptitude,
  BlackBox,
  BoxFactors,
  Distance,
  Grade,
  Position,
  RunInput,
  StatName,
} from "@falconess/schema";
import { DISTANCES } from "@falconess/schema";
import type { BoxLuckConstants } from "../rulesets/v1/constants.js";
import { aptitudeRank, highestStat, statTotal } from "../stats.js";
import type { Draft, SimContext } from "./context.js";
import { statCap } from "./difficulty.js";
import { rollBoxStat } from "./inheritance.js";
import { gradeLadder } from "./lean.js";
import { boxDistanceFactor } from "./start.js";
import { uniqueSkillsOf } from "./workshop.js";

/**
 * What her learned skills add to the season's score: `scorePerSkill` each, and a gold
 * `workshop.scorePerGold` where the ruleset has one (v5, F-9c.2).
 */
export function skillScore(ctx: SimContext, learned: readonly string[]): number {
  const per = ctx.ruleset.season.scorePerSkill;
  const gold = ctx.ruleset.workshop?.scorePerGold;
  let score = 0;
  for (const id of learned)
    score += gold !== undefined && ctx.content.skills.get(id)?.upgradeOf !== undefined ? gold : per;
  return score;
}

export function seasonScore(ctx: SimContext, d: Draft): number {
  const S = ctx.ruleset.season;
  let score = statTotal(d.stats) + skillScore(ctx, d.learnedSkills);
  for (const r of d.raceResults) {
    if (r.place === 1) score += S.scoreWinBonus;
    else if (r.place <= 3) score += S.scorePodiumBonus;
  }
  return score;
}

export function gradeFor(ctx: SimContext, d: Draft): Grade {
  const score = seasonScore(ctx, d);
  let grade: Grade = "G";
  for (const [g, min] of gradeLadder(ctx, d)) {
    if (score >= min) {
      grade = g;
      break;
    }
  }
  if (d.endReason === "goal-failed") {
    const order: Grade[] = ["G", "F", "E", "D", "C", "B", "A", "S", "SS"];
    const cap = order.indexOf(ctx.ruleset.season.gradeCapOnGoalFailure);
    if (order.indexOf(grade) > cap) grade = order[cap] ?? "C";
  }
  return grade;
}

/**
 * The id of a season's box, and part of its draws. It hashes the JSON as it comes, so the order of
 * the keys counts: inputs that were stored (a `jsonb` column sorts them its own way) go through
 * `RunInput.parse`, which puts them back in the schema's order, before a replay or this hash.
 */
export function stableInputsHash(inputs: readonly RunInput[]): string {
  return fnv1a32(JSON.stringify(inputs)).toString(16).padStart(8, "0");
}

/**
 * The order the box reads her letters in, so a tie goes to the first: the wing-style order it used
 * before the letters moved to the positions (dive, hover, glide, ground; ADR-0008).
 */
const BOX_TIE_ORDER: readonly Position[] = ["closer", "stalk", "lead", "pack"];

/** Inheritance record (BRIEF §8, caja negra). Produced once at season end. */
export function createBlackBox(ctx: SimContext, d: Draft, inputs: readonly RunInput[]): BlackBox {
  // ADR-0013 (v3): the stat and its stars are drawn; v1 and v2 keep the best stat by thresholds
  const rolled = rollBoxStat(ctx, d.stats, d.seed, stableInputsHash(inputs), d);
  const stat = rolled?.stat ?? highestStat(d.stats);
  const v = d.stats[stat];
  const stars = rolled?.stars ?? (v >= 1000 ? 3 : v >= 800 ? 2 : 1);

  let best: BlackBox["factors"]["aptitude"] | undefined;
  const consider = (key: Position, letter: Aptitude) => {
    const s = letter === "S" ? 3 : letter === "A" ? 2 : 1;
    if (!best || aptitudeRank(letter) > aptitudeRank(best.letter))
      best = { kind: "position", key, letter, stars: s };
  };
  for (const k of BOX_TIE_ORDER) consider(k, d.positionAptitude[k]);

  const wins = new Map<string, number>();
  for (const r of d.raceResults) {
    if (r.place === 1) wins.set(r.frameId, (wins.get(r.frameId) ?? 0) + 1);
  }
  let affinityFrame = d.equippedFrame;
  let max = 0;
  for (const [f, n] of wins) {
    if (n > max) {
      max = n;
      affinityFrame = f;
    }
  }
  const grade = d.grade ?? gradeFor(ctx, d);
  const luck = ctx.ruleset.season.inheritance?.luck;
  if (luck !== undefined) return luckyBox(ctx, d, inputs, grade, { stat, stars }, luck);
  return {
    id: `${d.seed}:${stableInputsHash(inputs)}`,
    rulesetVersion: d.rulesetVersion,
    falconessId: d.falconessId,
    grade,
    factors: {
      stat: { stat, stars },
      aptitude: best ?? {
        kind: "position",
        key: ctx.content.getFalconess(d.falconessId).preferredPosition,
        letter: "B",
        stars: 1,
      },
      ...(d.distanceAptitude !== undefined
        ? (() => {
            const f = boxDistanceFactor(ctx.content.getFalconess(d.falconessId));
            return f === undefined ? {} : { distance: f };
          })()
        : {}),
      skills: d.learnedSkills
        .filter((s) => ctx.content.getSkill(s).uniqueTo === undefined)
        .slice(0, 3),
      frameAffinity: ctx.content.getFrame(affinityFrame).manufacturer,
    },
    seed: d.seed,
    inputsHash: stableInputsHash(inputs),
  };
}

type Stars = 1 | 2 | 3;

/**
 * ADR-0020 (the farming season, docs/design/temporada-de-farmeo.md §4.3): a box with luck and merit
 * in every factor. The stat factor is ADR-0013's draw, untouched; the rest draws from its own
 * `Rng(`${seed}/box-luck/${inputsHash}`)`, so the same season always leaves the same box:
 * - position: one of her best letters, drawn; its stars by the grade;
 * - distance: one of her birth A distances, drawn (her best one when she has no A);
 * - skills: each learned skill (not a unique one, nor one her boxes opened, ADR-0042) stays by
 *   chance by its rarity, with stars by the grade, at most three;
 * - unique: her unique skill stays by chance from grade A;
 * - ancestors: the start's parents with their own factors (a child's grandparents);
 * - charges: `luck.charges`.
 * No factor carries more stars than the season's cap allows (900: 2★).
 */
function luckyBox(
  ctx: SimContext,
  d: Draft,
  inputs: readonly RunInput[],
  grade: Grade,
  stat: { stat: StatName; stars: Stars },
  luck: BoxLuckConstants,
): BlackBox {
  const hash = stableInputsHash(inputs);
  const rng = new Rng(`${d.seed}/box-luck/${hash}`);
  const falconess = ctx.content.getFalconess(d.falconessId);
  const cap = statCap(ctx.ruleset, d);
  let maxStars = 3;
  for (const [upTo, most] of luck.maxStarsByCap)
    if (cap <= upTo) {
      maxStars = most;
      break;
    }
  const row = luck.starsByGrade[grade === "SS" || grade === "S" || grade === "A" ? grade : "low"];
  const drawStars = (): Stars => Math.min(maxStars, rng.pickWeighted("training", row) + 1) as Stars;

  // position: one of her best letters
  const letters = BOX_TIE_ORDER.map((k) => [k, d.positionAptitude[k] as Aptitude] as const);
  const best = Math.max(...letters.map(([, l]) => aptitudeRank(l)));
  const top = letters.filter(([, l]) => aptitudeRank(l) === best);
  const [key, letter] = top[rng.nextInt("training", top.length)] ?? letters[0] ?? ["lead", "B"];
  const aptitude: BoxFactors["aptitude"] = { kind: "position", key, letter, stars: drawStars() };

  // distance: one of her birth A distances
  let distance: BoxFactors["distance"];
  const birth = falconess.distanceAptitude;
  if (d.distanceAptitude !== undefined && birth !== undefined) {
    const as = DISTANCES.filter((k) => birth[k] === "A");
    if (as.length === 0) distance = boxDistanceFactor(falconess);
    else {
      const k: Distance = as[rng.nextInt("training", as.length)] ?? as[0] ?? "sprint";
      distance = { key: k, letter: birth[k] };
    }
  }

  // skills: each by chance, by its rarity
  const skills: string[] = [];
  const skillStars: Stars[] = [];
  for (const id of d.learnedSkills) {
    const sk = ctx.content.getSkill(id);
    // ADR-0042: a skill a box opened was hers for this season only, like another's unique
    if (sk.uniqueTo !== undefined || d.inheritedSkills?.includes(id) === true) continue;
    const keep = rng.chancePermille("training", luck.skillKeepPm[sk.rarity]);
    const st = drawStars();
    if (keep && skills.length < 3) {
      skills.push(id);
      skillStars.push(st);
    }
  }

  // unique: from grade A, by chance
  let unique: BoxFactors["unique"];
  const own = uniqueSkillsOf(ctx, falconess)[0];
  const uniquePm = grade === "A" || grade === "S" || grade === "SS" ? luck.uniqueKeepPm[grade] : 0;
  if (own !== undefined && uniquePm !== undefined && uniquePm > 0) {
    const keep = rng.chancePermille("training", uniquePm);
    const st = drawStars();
    if (keep) unique = { skill: own, stars: st };
  }

  const wins = new Map<string, number>();
  for (const r of d.raceResults)
    if (r.place === 1) wins.set(r.frameId, (wins.get(r.frameId) ?? 0) + 1);
  let affinityFrame = d.equippedFrame;
  let max = 0;
  for (const [f, n] of wins)
    if (n > max) {
      max = n;
      affinityFrame = f;
    }

  const start = inputs[0];
  const parents = start?.kind === "start" ? start.parents : [];
  return {
    id: `${d.seed}:${hash}`,
    rulesetVersion: d.rulesetVersion,
    falconessId: d.falconessId,
    grade,
    factors: {
      stat: { stat: stat.stat, stars: Math.min(maxStars, stat.stars) as Stars },
      aptitude,
      ...(distance === undefined ? {} : { distance }),
      skills,
      skillStars,
      ...(unique === undefined ? {} : { unique }),
      frameAffinity: ctx.content.getFrame(affinityFrame).manufacturer,
    },
    ancestors: parents.map((p) => ({ falconessId: p.falconessId, factors: p.factors })),
    charges: luck.charges,
    seed: d.seed,
    inputsHash: hash,
  };
}
