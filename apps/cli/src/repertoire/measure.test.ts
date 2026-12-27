import type { Position, RaceSkill, SeasonGoal, SeasonState } from "@falconess/schema";
import {
  advanceSeason,
  freezeSkill,
  getRuleset,
  goalForTurn,
  goalRaceSetup,
  goalRaceState,
  newSeason,
  PLAYER_RUNNER_ID,
  simulateRace,
  skillsForRace,
  uniqueSkillsOf,
} from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { seasonContext } from "../args.js";
import { newNumbers } from "../balance/new-numbers.js";
import {
  advanceAtOwnerLevel,
  OWNER_LEVEL_SLACK,
  ownerRaceInput,
  scaleStats,
} from "../balance/owner-level.js";
import { REFERENCE_HANGAR, referencePolicy } from "../policy.js";
import { mergeSums } from "../unique/measure.js";
import {
  byPosition,
  genericActives,
  goalRaces,
  measuredPositions,
  type Outcome,
  pairStats,
  type RepertoireJob,
  type RepertoireSums,
  runRepertoireJob,
  soloStats,
} from "./measure.js";

const v5 = seasonContext(getRuleset("v5"));

describe("the positions a Falconess is measured in", () => {
  const falconess = (id: string) => v5.content.getFalconess(id);

  it("are the ones with an A or a B", () => {
    expect(measuredPositions(falconess("peregrina"))).toEqual(["lead", "closer"]);
    expect(measuredPositions(falconess("chimanga"))).toEqual(["pack"]);
  });

  it("are her best ones when no letter reaches a B", () => {
    const positionAptitude = { lead: "D", pack: "C", stalk: "E", closer: "C" } as const;
    expect(measuredPositions({ positionAptitude })).toEqual(["pack", "closer"]);
  });
});

describe("the skills of a job", () => {
  it("are the whites and the golds, and no unique", () => {
    const ids = genericActives("v5");
    expect(ids).toEqual(expect.arrayContaining(["lead-kick", "lead-kick-gold", "corner-carver"]));
    expect(ids).not.toContain("stoop-strike");
  });
});

describe("a job of one season", () => {
  // Primilla runs Acecho only: a skill of the Punta stays out of her race, one of the Acecho enters
  const job: RepertoireJob = {
    ruleset: "v5",
    falconess: "primilla",
    difficulty: "normal",
    base: "test",
    k0: 0,
    k1: 1,
    ids: ["lead-breath", "stalk-breath"],
  };
  const sums = runRepertoireJob(job);
  const stalk = byPosition(sums);

  it("is a pure function of its JSON", () => {
    expect(runRepertoireJob(JSON.parse(JSON.stringify(job)))).toEqual(sums);
    expect(sums.seasons).toBe(1);
  });

  it("races every measured skill once per goal race", () => {
    const races = stalk["n|_|p:stalk"] ?? 0;
    expect(races).toBeGreaterThan(0);
    for (const id of job.ids ?? []) expect(stalk[`n|${id}|p:stalk`]).toBe(races);
  });

  it("gives no metre to a skill her position keeps out", () => {
    expect(stalk["can|lead-breath|p:stalk"] ?? 0).toBe(0);
    expect(stalk["act|lead-breath|p:stalk"] ?? 0).toBe(0);
    expect(stalk["m|lead-breath|p:stalk"] ?? 0).toBe(0);
  });

  it("fires a skill of her position, and it moves her finish", () => {
    expect(stalk["act|stalk-breath|p:stalk"]).toBeGreaterThan(0);
    expect(stalk["m2|stalk-breath|p:stalk"]).toBeGreaterThan(0);
  });
});

describe("what a race adds to the sums", () => {
  const outcome = (finishMilli: number | null, place: number, ...fired: string[]): Outcome => ({
    finishMilli,
    place,
    ledger: { skillsActivated: fired },
  });
  // 1000 m in 50 s, third where the goal asks for the first three
  const solo = outcome(50_000, 3, "hers");
  const pair = (r: Outcome, from = solo) => pairStats("a", from, r, 3, 1000);

  it("is metres ahead for a better time, and a win when she comes first", () => {
    const m = (500 / 50_000) * 1000;
    expect(pair(outcome(49_500, 1, "a", "hers"))).toEqual({
      n: 1,
      m,
      m2: m * m,
      act: 1,
      win: 1,
      pass: 0,
    });
    expect(pair(outcome(50_500, 4, "a"))).toMatchObject({ m: -m, m2: m * m, win: 0, pass: -1 });
    expect(pair(solo, outcome(49_500, 1))).toMatchObject({ m: -(500 / 49_500) * 1000, win: -1 });
    expect(pair(solo, outcome(51_000, 4))).toMatchObject({ pass: 1 });
  });

  it("is a stray pair when the skill never fired and her time moved", () => {
    expect(pair(outcome(49_500, 2, "hers"))).toMatchObject({ n: 1, stray: 1 });
    expect(pair(outcome(49_500, 2, "hers"))).not.toHaveProperty("act");
    expect(pair(solo)).toEqual({ n: 1, m: 0, m2: 0, win: 0, pass: 0 });
  });

  it("is out of every average when she did not finish one of the two", () => {
    const out = outcome(null, 8, "a");
    expect(pair(out)).toEqual({ dnf: 1 });
    expect(pair(solo, out)).toEqual({ dnf: 1 });
    expect(pair(out, out)).toEqual({ dnf: 1 });
  });

  it("counts for the race without the skill what she did alone", () => {
    expect(soloStats(solo, 3)).toEqual({ n: 1, win: 0, pass: 1, uniq: 1 });
    expect(soloStats(outcome(50_000, 1), 3)).toEqual({ n: 1, win: 1, pass: 1, uniq: 0 });
    expect(soloStats(solo, 2)).toMatchObject({ pass: 0 });
    // a goal of any place still asks her to finish
    expect(soloStats(outcome(null, 8), 8)).toMatchObject({ win: 0, pass: 0 });
  });
});

/** One skill in one goal race: the race with only her unique, and the same race with the skill. */
type Pair = {
  readonly race: string;
  readonly id: string;
  readonly can: boolean;
  readonly solo: Finish;
  readonly paired: Finish;
  readonly lengthM: number;
  readonly minPlace: number;
};
type Finish = { readonly ms: number; readonly place: number; readonly fired: readonly string[] };

/** The goal races of the first season of `job`, played here and not with `goalRaces`. */
function playSeason(job: RepertoireJob): { goal: SeasonGoal; state: SeasonState }[] {
  const pm = job.statScalePm;
  const out: { goal: SeasonGoal; state: SeasonState }[] = [];
  let s = newSeason(
    v5,
    `${job.base}-${job.k0}`,
    newNumbers(v5, {
      kind: "start",
      falconessId: job.falconess,
      hangar: [...REFERENCE_HANGAR],
      parents: [],
      difficulty: job.difficulty,
    }),
  );
  while (s.status === "active") {
    const input = referencePolicy(v5, s);
    const goal = goalForTurn(v5, s);
    const from = pm === undefined ? s : (ownerRaceInput(v5, s, input, pm)?.offsetState ?? s);
    const state = goalRaceState(v5, from, input);
    if (goal && state) out.push({ goal, state });
    s = pm === undefined ? advanceSeason(v5, s, input) : advanceAtOwnerLevel(v5, s, input, pm);
  }
  return out;
}

/** Every pair of the first season of `job`, raced here and not with `runRepertoireJob`. */
function racePairs(
  job: RepertoireJob,
  races: ReturnType<typeof playSeason>,
  positions: readonly Position[],
): Pair[] {
  const uniques = uniqueSkillsOf(v5, v5.content.getFalconess(job.falconess));
  return races.flatMap(({ goal, state }) =>
    positions.flatMap((position) => {
      const solo = { ...state, learnedSkills: uniques };
      const { course, raceSeed, entries } = goalRaceSetup(v5, solo, goal, position);
      const lengthM = course.segments.reduce((q, g) => q + g.length, 0);
      const run = (extra: readonly RaceSkill[]): Finish => {
        const field = entries.map((e) =>
          e.runnerId === PLAYER_RUNNER_ID
            ? { ...e, skills: [...e.skills, ...extra].sort((a, b) => (a.id < b.id ? -1 : 1)) }
            : e,
        );
        const log = simulateRace(v5.ruleset, field, course, raceSeed, { detail: "results" });
        const r = log.results.find((x) => x.runnerId === PLAYER_RUNNER_ID);
        if (!r || r.finishMilli === null) throw new Error(`${raceSeed}: she did not finish`);
        return { ms: r.finishMilli, place: r.place, fired: r.ledger.skillsActivated };
      };
      const r0 = run([]);
      return (job.ids ?? []).map((id) => {
        const skill = freezeSkill(v5.content, id);
        const { segment } = skill.trigger;
        const own = skillsForRace(v5.ruleset, v5.content, [skill], position, lengthM * 1000);
        const can =
          own.length > 0 && (segment === null || course.segments.some((g) => g.type === segment));
        return {
          race: `${position}|T${goal.turn}:${course.id}`,
          id,
          can,
          solo: r0,
          paired: can ? run(own) : r0,
          lengthM,
          minPlace: goal.minPlace,
        };
      });
    }),
  );
}

/** The sums the pairs give, 0 left out. */
function sumsOf(pairs: readonly Pair[]): RepertoireSums {
  const out: RepertoireSums = { seasons: 1 };
  for (const { race, id, can, solo, paired, lengthM, minPlace } of pairs) {
    const metres = ((solo.ms - paired.ms) / solo.ms) * lengthM;
    const won = (r: Finish) => Number(r.place === 1);
    const passed = (r: Finish) => Number(r.place <= minPlace);
    const fired = paired.fired.includes(id);
    Object.assign(out, {
      [`${race}|_|n`]: 1,
      [`${race}|_|win`]: won(solo),
      [`${race}|_|pass`]: passed(solo),
      [`${race}|_|uniq`]: Number(solo.fired.length > 0),
      [`${race}|${id}|n`]: 1,
      [`${race}|${id}|can`]: Number(can),
      [`${race}|${id}|act`]: Number(fired),
      [`${race}|${id}|stray`]: Number(!fired && paired.ms !== solo.ms),
      [`${race}|${id}|m`]: metres,
      [`${race}|${id}|m2`]: metres * metres,
      [`${race}|${id}|win`]: won(paired) - won(solo),
      [`${race}|${id}|pass`]: passed(paired) - passed(solo),
    });
  }
  return rounded(out);
}
const rounded = (sums: RepertoireSums): RepertoireSums =>
  Object.fromEntries(
    Object.entries(sums).flatMap(([k, v]) =>
      Math.abs(v) < 1e-9 ? [] : [[k, Number(v.toFixed(6))]],
    ),
  );

describe("the sums of a job, against the same races run apart", () => {
  // Peregrina runs two positions; «lead-breath» is a skill of only one of them
  const peregrina: RepertoireJob = {
    ruleset: "v5",
    falconess: "peregrina",
    difficulty: "normal",
    base: "test",
    k0: 0,
    k1: 1,
    ids: ["corner-carver", "lead-breath", "lead-kick-gold"],
  };

  it.each<[string, Partial<RepertoireJob>]>([
    ["Normal", {}],
    ["Exigente at the owner's level", { difficulty: "exigente", statScalePm: 1200 }],
  ])("are the metres, the races fired and the goals passed of each pair in %s", (_, over) => {
    const job = { ...peregrina, ...over };
    const races = playSeason(job);
    const pairs = racePairs(job, races, ["lead", "closer"]);
    // the season has what a wrong pair would mix up: a skill bought on the way, which the race
    // without the measured one leaves out, and a unique that fires where the measured one does not
    expect(races.some(({ state }) => state.learnedSkills.length > 1)).toBe(true);
    expect(
      pairs.some((p) => p.can && p.paired.fired.length > 0 && !p.paired.fired.includes(p.id)),
    ).toBe(true);
    expect(pairs.some((p) => p.solo.fired.length === 0)).toBe(true);

    const sums = runRepertoireJob(job);
    expect(rounded(sums)).toEqual(sumsOf(pairs));

    const by = byPosition(sums);
    expect(by["act|lead-breath|p:lead"]).toBeGreaterThan(0);
    expect(by["can|lead-breath|p:closer"] ?? 0).toBe(0);
    expect(by["act|lead-breath|p:closer"] ?? 0).toBe(0);
  });

  it("are those of its seasons one by one", () => {
    const job = { ...peregrina, falconess: "primilla", ids: ["stalk-breath"] };
    const [first, second] = [0, 1].map((k) => runRepertoireJob({ ...job, k0: k, k1: k + 1 }));
    const both = runRepertoireJob({ ...job, k0: 0, k1: 2 });
    expect(both.seasons).toBe(2);
    expect(second).not.toEqual(first);
    expect(both).toEqual(mergeSums({ ...first }, second ?? {}));
  });
});

describe("the goal races of a job", () => {
  /** Her stats in the first goal race of the season: the same week whatever the scale. */
  const firstRace = (over: Partial<RepertoireJob>) => {
    const job: RepertoireJob = {
      ruleset: "v5",
      falconess: "primilla",
      difficulty: "exigente",
      base: "test",
      k0: 0,
      k1: 1,
      ...over,
    };
    for (const race of goalRaces(v5, job, 0)) return race.state;
    throw new Error("a season without goal races");
  };

  it("runs Exigente with her stats scaled, and Normal with her own", () => {
    const real = firstRace({});
    const owner = firstRace({ statScalePm: 1200 });
    expect(owner.difficulty).toBe("exigente");
    expect(owner.turn).toBe(real.turn);
    const want = scaleStats(real.stats, 1200, 1200);
    for (const k of ["agility", "stamina", "technique", "courage", "intelligence"] as const) {
      expect(owner.stats[k]).toBeGreaterThan(real.stats[k]);
      expect(Math.abs(owner.stats[k] - want[k])).toBeLessThanOrEqual(OWNER_LEVEL_SLACK);
    }
    expect(firstRace({ difficulty: "normal" }).difficulty).not.toBe("exigente");
  });
});

describe("byPosition", () => {
  it("adds up the goals of a position and leaves the season count out", () => {
    const sums: RepertoireSums = {
      seasons: 3,
      "lead|T12:sprint|a|m": 1.5,
      "lead|T24:ridge|a|m": 2,
      "closer|T12:sprint|a|m": 7,
      "lead|T12:sprint|_|n": 4,
    };
    expect(byPosition(sums)).toEqual({
      "m|a|p:lead": 3.5,
      "m|a|p:closer": 7,
      "n|_|p:lead": 4,
    });
  });
});
