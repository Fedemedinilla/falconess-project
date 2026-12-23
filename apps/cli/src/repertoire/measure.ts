/**
 * What each generic active is worth to one Falconess in her own goal races
 * (docs/design/medida-repertorio.md): the reference season, and at every goal race the same race
 * run with only her uniques and once more with one skill added. Her finish time gives the metres
 * the skill was worth (as `unique/measure.ts`, which measures a neutral runner instead). Pure: a
 * job's sums depend only on its JSON.
 */
import type {
  Difficulty,
  Falconess,
  Position,
  RaceEntry,
  RunInput,
  SeasonGoal,
  SeasonState,
} from "@falconess/schema";
import {
  advanceSeason,
  aptitudeRank,
  freezeSkill,
  getRuleset,
  goalForTurn,
  goalRaceSetup,
  goalRaceState,
  newSeason,
  PLAYER_RUNNER_ID,
  type SimContext,
  simulateRace,
  skillsForRace,
  uniqueSkillsOf,
} from "@falconess/sim";
import { seasonContext } from "../args.js";
import { courseLengthM, POS } from "../balance/field.js";
import { advanceAtOwnerLevel, ownerRaceInput } from "../balance/owner-level.js";
import { REFERENCE_HANGAR, referencePolicy } from "../policy.js";
import { type UniqueSums, variants } from "../unique/measure.js";

/** One shard of seasons of one Falconess, difficulty and seed base. */
export type RepertoireJob = {
  readonly ruleset: string;
  readonly falconess: string;
  readonly difficulty: Difficulty;
  readonly base: string;
  readonly k0: number;
  readonly k1: number;
  /**
   * ‰ on her stats in each goal race, as E1's «nivel del dueño» (`balance/owner-level.ts`); the
   * report sets it on Exigente. Absent = her real stats.
   */
  readonly statScalePm?: number;
  /** The skills measured; absent = every generic active of the ruleset (`genericActives`). */
  readonly ids?: readonly string[];
};

/**
 * Sums by key, merged by addition: `seasons`, and `<position>|T<turn>:<course>|<skill>|<stat>`.
 * Per skill: `n` goal races; `can` those the skill can fire in (her position, the distance, a
 * segment of its type on the course); `dnf` pairs left out because she did not finish one of the
 * two; `m` and `m2` the metres gained, sum and sum of squares; `act` races where it fired; `win`
 * and `pass` the change in wins and in goals passed; `stray` races where it never fired and her
 * time still moved (a skill before her unique in id order shifts the unique's activation draw).
 * Skill `_` is the race without it: `n`, `win`, `pass` and `uniq`, the races where her unique fired.
 */
export type RepertoireSums = Record<string, number>;

/** The race without the measured skill, in the keys of `RepertoireSums`. */
export const CONTROL = "_";

/** Every active of the ruleset that is no Falconess's own: the whites and their golds, by id. */
export function genericActives(ruleset: string): string[] {
  return variants(undefined, ruleset)
    .filter((v) => v.kind === "generic")
    .map((v) => v.id);
}

/** The positions where she has a B or better, or her best ones when no letter reaches a B. */
export function measuredPositions(falconess: Pick<Falconess, "positionAptitude">): Position[] {
  const rank = (p: Position) => aptitudeRank(falconess.positionAptitude[p]);
  const floor = Math.min(aptitudeRank("B"), Math.max(...POS.map(rank)));
  return POS.filter((p) => rank(p) >= floor);
}

/**
 * Season `k` of the job with the reference player (no parents, the reference hangar): each goal
 * race with the state it runs on, her stats already scaled when the job says so. The season goes on
 * as it would without the measure.
 */
export function* goalRaces(
  ctx: SimContext,
  job: RepertoireJob,
  k: number,
): Generator<{ goal: SeasonGoal; state: SeasonState }> {
  const scale = job.statScalePm;
  const start: RunInput = {
    kind: "start",
    falconessId: job.falconess,
    hangar: [...REFERENCE_HANGAR],
    parents: [],
    ...(job.difficulty === "normal" ? {} : { difficulty: job.difficulty }),
  };
  let s = newSeason(ctx, `${job.base}-${k}`, start);
  while (s.status === "active") {
    const input = referencePolicy(ctx, s);
    const goal = goalForTurn(ctx, s);
    if (goal) {
      const from = scale === undefined ? s : ownerRaceInput(ctx, s, input, scale)?.offsetState;
      const state = from && goalRaceState(ctx, from, input);
      if (state) yield { goal, state };
    }
    s =
      scale === undefined
        ? advanceSeason(ctx, s, input)
        : advanceAtOwnerLevel(ctx, s, input, scale);
  }
}

const byId = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

export function runRepertoireJob(job: RepertoireJob): RepertoireSums {
  const ctx = seasonContext(getRuleset(job.ruleset));
  const falconess = ctx.content.getFalconess(job.falconess);
  const uniques = uniqueSkillsOf(ctx, falconess);
  const positions = measuredPositions(falconess);
  const skills = (job.ids ?? genericActives(job.ruleset)).map((id) => freezeSkill(ctx.content, id));
  const acc: RepertoireSums = {};
  const add = (k: string, v: number) => {
    acc[k] = (acc[k] ?? 0) + v;
  };

  for (let k = job.k0; k < job.k1; k++) {
    add("seasons", 1);
    for (const { goal, state } of goalRaces(ctx, job, k))
      for (const position of positions) {
        const { course, raceSeed, entries } = goalRaceSetup(
          ctx,
          { ...state, learnedSkills: uniques },
          goal,
          position,
        );
        const L = courseLengthM(course);
        const segments = new Set<string>(course.segments.map((g) => g.type));
        const me = entries.find((e) => e.runnerId === PLAYER_RUNNER_ID);
        if (!me) throw new Error(`goal race ${raceSeed}: no player`);
        const finish = (es: readonly RaceEntry[]) => {
          const log = simulateRace(ctx.ruleset, es, course, raceSeed, { detail: "results" });
          const r = log.results.find((x) => x.runnerId === PLAYER_RUNNER_ID);
          if (!r) throw new Error(`goal race ${raceSeed}: no result for the player`);
          return r;
        };
        const passes = (place: number) => (place <= goal.minPlace ? 1 : 0);
        const won = (place: number) => (place === 1 ? 1 : 0);

        const r0 = finish(entries);
        const race = `${position}|T${goal.turn}:${course.id}`;
        add(`${race}|${CONTROL}|n`, 1);
        add(`${race}|${CONTROL}|win`, won(r0.place));
        add(`${race}|${CONTROL}|pass`, r0.dnf ? 0 : passes(r0.place));
        add(`${race}|${CONTROL}|uniq`, r0.ledger.skillsActivated.length > 0 ? 1 : 0);

        for (const sk of skills) {
          const key = `${race}|${sk.id}`;
          add(`${key}|n`, 1);
          const [own] = skillsForRace(ctx.ruleset, ctx.content, [sk], position, L * 1000);
          // a skill that cannot fire here is the race without it: no need to run it
          if (!own || (sk.trigger.segment !== null && !segments.has(sk.trigger.segment))) continue;
          add(`${key}|can`, 1);
          const with1 = { ...me, skills: [...me.skills, own].sort(byId) };
          const r1 = finish(entries.map((e) => (e === me ? with1 : e)));
          if (r0.finishMilli === null || r1.finishMilli === null) {
            add(`${key}|dnf`, 1);
            continue;
          }
          const m = ((r0.finishMilli - r1.finishMilli) / r0.finishMilli) * L;
          add(`${key}|m`, m);
          add(`${key}|m2`, m * m);
          if (r1.ledger.skillsActivated.includes(sk.id)) add(`${key}|act`, 1);
          else if (r1.finishMilli !== r0.finishMilli) add(`${key}|stray`, 1);
          add(`${key}|win`, won(r1.place) - won(r0.place));
          add(`${key}|pass`, passes(r1.place) - passes(r0.place));
        }
      }
  }
  return acc;
}

/**
 * The sums of one Falconess without the goal: `<stat>|<skill>|p:<position>`, the keys that
 * `metres` and `rate` of `unique/measure.ts` read.
 */
export function byPosition(sums: RepertoireSums): UniqueSums {
  const out: UniqueSums = {};
  for (const [key, v] of Object.entries(sums)) {
    const [position, goal, id, stat] = key.split("|");
    if (!goal || !id || !stat) continue;
    const k = `${stat}|${id}|p:${position}`;
    out[k] = (out[k] ?? 0) + v;
  }
  return out;
}
