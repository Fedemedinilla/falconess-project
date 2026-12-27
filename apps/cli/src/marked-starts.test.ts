import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { RunInput, SeasonState } from "@falconess/schema";
import {
  advanceSeason,
  getRuleset,
  newSeason,
  seasonScore,
  skillScore,
  statTotal,
  withRepertoire,
} from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { seasonContext } from "./args.js";
import { addOutcome, type BalanceJob, e1Box, runBalanceJob } from "./balance/jobs.js";
import { newNumbers } from "./balance/new-numbers.js";
import { advanceAtOwnerLevel } from "./balance/owner-level.js";
import { buildCatalog } from "./batch/catalog.js";
import { createEngineAdapter } from "./batch/engine-adapter.js";
import { createExecContext, runJob } from "./batch/execute.js";
import { REFERENCE_HANGAR, referencePolicy } from "./policy.js";
import { goalRaces } from "./repertoire/measure.js";

/**
 * ADR-0042: every season the CLI starts goes through `withRepertoire`, so the guardrails, the
 * measures and `pnpm play` play the game's rules. It marks only where the content brings the
 * repertoires: `pnpm sim:batch` loads the content without a calendar (batch/worker.ts), so its S7
 * still plays without the mark. B8 is the exception: it replays v1 to v4 as they were recorded, and a
 * mark there would be another season. The numbers of ADR-0049 go the same way, by `newNumbers`.
 */
const SRC = fileURLToPath(new URL(".", import.meta.url));
const UNMARKED = ["balance/invariance-api.ts"];

/** Each `start` a source builds: whether it is written inside `withRepertoire(ctx, { … })`. */
function starts(source: string): boolean[] {
  // `{ kind: "start" }` with nothing else is a type, not a start: it has no Falconess
  return [...source.matchAll(/(?<!\{ )\bkind: "start"|\bkind: "start"(?! \})/g)].map((m) =>
    /\bwithRepertoire\(\s*\w+,\s*\{[^{}]*$/.test(source.slice(0, m.index)),
  );
}

describe("the seasons the CLI starts (ADR-0042)", () => {
  const files = readdirSync(SRC, { recursive: true, encoding: "utf8" })
    .map((f) => f.replaceAll("\\", "/"))
    .filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))
    .sort();
  const found = files.flatMap((file) => {
    const all = starts(readFileSync(`${SRC}/${file}`, "utf8"));
    return all.length === 0 ? [] : [{ file, all }];
  });

  it("carry the mark, all of them but B8's", () => {
    // a file that no longer shows up here moved its start where this test does not see it
    expect(found.map((f) => f.file)).toEqual([
      "balance/invariance-api.ts",
      "balance/jobs.ts",
      "batch/execute.ts",
      "play.ts",
      "race-plan-report.ts",
      "repertoire/measure.ts",
      "season-batch.ts",
      "sim.ts",
    ]);
    for (const { file, all } of found)
      expect(all, file).toEqual(all.map(() => !UNMARKED.includes(file)));
  });

  it("tells a start without the mark from one with it, and from a type", () => {
    expect(starts('newSeason(ctx, seed, { kind: "start", falconessId })')).toEqual([false]);
    expect(starts('withRepertoire(ctx, {\n  kind: "start",\n  falconessId,\n})')).toEqual([true]);
    expect(starts('type S = Extract<RunInput, { kind: "start" }>;')).toEqual([]);
    // the last key of its line
    expect(starts('newSeason(ctx, seed, { falconessId, kind: "start" })')).toEqual([false]);
    expect(starts('withRepertoire(ctx, { falconessId, kind: "start" })')).toEqual([true]);
    // the mark of another start does not cover this one
    expect(starts('withRepertoire(ctx, { ...a }); f({ falconessId, kind: "start" })')).toEqual([
      false,
    ]);
  });
});

// The text says the mark is written; these play a season by hand and ask for the same one back
describe("the seasons the measures play carry the mark (ADR-0042)", () => {
  const v5 = seasonContext(getRuleset("v5"));
  type Start = Extract<RunInput, { kind: "start" }>;
  type Step = (s: SeasonState, input: RunInput) => SeasonState;
  const falconessId = "peregrina";
  const plain: Start = {
    kind: "start",
    falconessId,
    hangar: [...REFERENCE_HANGAR],
    parents: [],
  };

  /** A season of the reference player from `start`: her end and every input. */
  const play = (seed: string, start: Start, step: Step = (s, i) => advanceSeason(v5, s, i)) => {
    const inputs: RunInput[] = [start];
    let s = newSeason(v5, seed, start);
    while (s.status === "active") {
      const input = referencePolicy(v5, s);
      inputs.push(input);
      s = step(s, input);
    }
    return { s, inputs };
  };

  type Seasons = Extract<BalanceJob, { kind: "season" | "exigente" }>;
  /** The job gives the marked seasons and their boxes, and neither would pass without the mark. */
  const expectMarked = (job: Seasons, start: Start, step?: Step) => {
    // both starts with the numbers the measures give them (ADR-0049): only the mark differs
    const marked = newNumbers(v5, withRepertoire(v5, start));
    const plainStart = newNumbers(v5, start);
    expect(marked.repertoire).toBe(true);
    const seeds = Array.from({ length: job.k1 - job.k0 }, (_, i) => `${job.base}-${job.k0 + i}`);
    /** What a job adds up over `seasons`, with `first` as the start their boxes read. */
    const sums = (seasons: readonly ReturnType<typeof play>[], first: Start) => {
      const acc: Record<string, number> = {};
      const add = (k: string, v: number) => {
        acc[k] = (acc[k] ?? 0) + v;
      };
      for (const { s, inputs } of seasons) addOutcome(v5, add, s, [first, ...inputs.slice(1)]);
      return acc;
    };
    const seasons = seeds.map((seed) => play(seed, marked, step));
    const expected = sums(seasons, marked);
    expect(sums(seasons, plainStart)).not.toEqual(expected);
    const old = seeds.map((seed) => play(seed, plainStart, step));
    expect(sums(old, plainStart)).not.toEqual(expected);
    expect(runBalanceJob(job).acc).toMatchObject(expected);
  };
  const shard = { group: "", rs: "v5", falconess: falconessId, k0: 0, k1: 2 };

  it("B4, the season and the box it leaves", () => {
    expectMarked({ kind: "season", ...shard, base: "mark" }, plain);
  });

  it("E1, the season and the box it leaves", () => {
    const parents = [
      { stat: "agility", stars: 2 },
      { stat: "stamina", stars: 2 },
    ] as const;
    expectMarked(
      {
        kind: "exigente",
        ...shard,
        base: "mark",
        difficulty: "exigente",
        statScalePm: 1200,
        parents: [...parents],
      },
      {
        ...plain,
        parents: parents.map((f, i) => e1Box(v5, falconessId, f, i)),
        difficulty: "exigente",
      },
      (s, input) => advanceAtOwnerLevel(v5, s, input, 1200),
    );
  });

  it("S7, where its content brings the repertoires", () => {
    const start: Start = { ...plain, falconessId: "cernicala" };
    const score = ({ s }: { s: SeasonState }) => ({
      stats: statTotal(s.stats),
      skills: skillScore(v5, s.learnedSkills),
      total: seasonScore(v5, s),
    });
    const marked = withRepertoire(v5, start);
    // the first seed whose score changes with the mark (Cernícala's kit is another one): which one it
    // is moves with the numbers of the v5
    const seed = Array.from({ length: 12 }, (_, i) => `mark-${i + 1}`).find(
      (x) => score(play(x, start)).total !== score(play(x, marked)).total,
    );
    if (seed === undefined) throw new Error("no seed tells the mark");
    const expected = score(play(seed, marked));
    const ctx = createExecContext(
      createEngineAdapter(),
      v5.ruleset,
      v5.content,
      buildCatalog(v5.content),
    );
    const { season } = runJob(ctx, { id: 0, scenario: "S7", falconess: "cernicala", k: 0, seed });
    expect(season?.score).toMatchObject(expected);
  });

  it("the repertoire measure, at every goal race", () => {
    for (const statScalePm of [undefined, 1200]) {
      const job = {
        ruleset: "v5",
        falconess: falconessId,
        difficulty: "normal",
        base: "mark",
        k0: 0,
        k1: 1,
        ...(statScalePm === undefined ? {} : { statScalePm }),
      } as const;
      const races = [...goalRaces(v5, job, 0)];
      expect(races.length).toBeGreaterThan(0);
      for (const { state } of races) expect(state.repertoire).toBe(true);
    }
  });
});
