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
  withRepertoire,
} from "@falconess/sim";
import { seasonContext } from "../args.js";
import { courseLengthM, POS } from "../balance/field.js";
import { newNumbers } from "../balance/new-numbers.js";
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
 * Per skill: `can` the pairs raced, in the goal races it can fire in (her position, the distance, a
 * segment of its type on the course), and what `pairStats` says of each race. Where it cannot fire
 * the race counts in `n` as 0 metres. Skill `_` is the race without it (`soloStats`).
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
 * Season `k` of the job with the reference player (no parents, the reference hangar, her repertoire
 * if the ruleset has one, ADR-0042): each goal race with the state it runs on, her stats already
 * scaled when the job says so. The season goes on as it would without the measure.
 */
export function* goalRaces(
  ctx: SimContext,
  job: RepertoireJob,
  k: number,
): Generator<{ goal: SeasonGoal; state: SeasonState }> {
  const scale = job.statScalePm;
  const start = withRepertoire(ctx, {
    kind: "start",
    falconessId: job.falconess,
    hangar: [...REFERENCE_HANGAR],
    parents: [],
    ...(job.difficulty === "normal" ? {} : { difficulty: job.difficulty }),
  });
  let s = newSeason(ctx, `${job.base}-${k}`, newNumbers(ctx, start));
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

/** What the sums read of the player's result (`RaceResult`). */
export type Outcome = {
  readonly finishMilli: number | null;
  readonly place: number;
  readonly ledger: { readonly skillsActivated: readonly string[] };
};
type Stats = Readonly<Record<string, number>>;

const won = (r: Outcome) => (r.place === 1 ? 1 : 0);
const passed = (r: Outcome, minPlace: number) =>
  r.finishMilli !== null && r.place <= minPlace ? 1 : 0;

/** The race with only her uniques: won, goal passed, and `uniq` when one of them fired. */
export function soloStats(r: Outcome, minPlace: number): Stats {
  return {
    n: 1,
    win: won(r),
    pass: passed(r, minPlace),
    uniq: r.ledger.skillsActivated.length > 0 ? 1 : 0,
  };
}

/**
 * What the pair of `solo` and `paired`, the same race with skill `id`, adds to its sums: `n` the
 * race; `m` and `m2` the metres gained and their square; `act` when it fired; `win` and `pass` the
 * change in wins and in goals passed; `stray` when it never fired and her time still moved (a skill
 * before her unique in id order shifts the unique's activation draw). A pair where she did not
 * finish one of the two is `dnf` and nothing else, as in `unique/measure.ts`.
 */
export function pairStats(
  id: string,
  solo: Outcome,
  paired: Outcome,
  minPlace: number,
  lengthM: number,
): Stats {
  if (solo.finishMilli === null || paired.finishMilli === null) return { dnf: 1 };
  const m = ((solo.finishMilli - paired.finishMilli) / solo.finishMilli) * lengthM;
  const fired = paired.ledger.skillsActivated.includes(id);
  return {
    n: 1,
    m,
    m2: m * m,
    ...(fired ? { act: 1 } : m !== 0 ? { stray: 1 } : {}),
    win: won(paired) - won(solo),
    pass: passed(paired, minPlace) - passed(solo, minPlace),
  };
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
  const addAll = (key: string, stats: Stats) => {
    for (const [stat, v] of Object.entries(stats)) add(`${key}|${stat}`, v);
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

        const r0 = finish(entries);
        const race = `${position}|T${goal.turn}:${course.id}`;
        addAll(`${race}|${CONTROL}`, soloStats(r0, goal.minPlace));

        for (const sk of skills) {
          const key = `${race}|${sk.id}`;
          const [own] = skillsForRace(ctx.ruleset, ctx.content, [sk], position, L * 1000);
          // a skill that cannot fire here is the race without it: no need to run it
          if (!own || (sk.trigger.segment !== null && !segments.has(sk.trigger.segment))) {
            add(`${key}|${r0.finishMilli === null ? "dnf" : "n"}`, 1);
            continue;
          }
          add(`${key}|can`, 1);
          const with1 = { ...me, skills: [...me.skills, own].sort(byId) };
          const r1 = finish(entries.map((e) => (e === me ? with1 : e)));
          addAll(key, pairStats(sk.id, r0, r1, goal.minPlace, L));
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
