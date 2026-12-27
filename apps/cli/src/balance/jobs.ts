/**
 * The measurement jobs of `pnpm balance:barandas` (ADR-0010), ported from the prototype's
 * harness (`.work/design7/harness/job.ts`) with the same seeds: a job is a pure function of its
 * JSON, so its result can be cached by the hash of the job and the engine.
 */
import { loadSeasonContent } from "@falconess/content";
import type {
  BlackBox,
  Difficulty,
  Position,
  RunInput,
  SeasonState,
  StatName,
} from "@falconess/schema";
import {
  advanceSeason,
  aptitudeRank,
  blackBoxFor,
  flightOf,
  getRuleset,
  newSeason,
  type Ruleset,
  type SimContext,
  withRepertoire,
} from "@falconess/sim";
import { REFERENCE_HANGAR, referencePolicy } from "../policy.js";
import { balanceRuleset, courseFor, draftContent, draftNewNumbers } from "./drafts.js";
import {
  courseLengthM,
  courseOf,
  defaultRoles,
  entriesOf,
  equalRoles,
  type Role,
  race,
  roleIdx,
  winShares,
} from "./field.js";
import { newNumbers } from "./new-numbers.js";
import { advanceAtOwnerLevel } from "./owner-level.js";

export type BalanceJob =
  | {
      kind: "field";
      group: string;
      rs: string;
      track: string;
      stat: number;
      base: string;
      k0: number;
      k1: number;
    }
  | {
      kind: "statValue";
      group: string;
      rs: string;
      track: string;
      stat: number;
      bump: number;
      base: string;
      k0: number;
      k1: number;
    }
  | {
      kind: "sigma";
      group: string;
      rs: string;
      track: string;
      base: string;
      k0: number;
      k1: number;
    }
  | {
      kind: "season";
      group: string;
      rs: string;
      falconess: string;
      base: string;
      k0: number;
      k1: number;
    }
  | {
      kind: "exigente";
      group: string;
      rs: string;
      falconess: string;
      base: string;
      k0: number;
      k1: number;
      difficulty: Difficulty;
      statScalePm: number;
      /** E1's boxes (ADR-0012 note of 2026-11-28): only their stat factor is chosen. */
      parents: { stat: StatName; stars: 1 | 2 | 3 }[];
    }
  | {
      kind: "bench";
      group: string;
      rs: string;
      /** B7's reference ruleset, alternated with `rs` (ADR-0035: the v4). */
      ref: string;
      track: string;
      detail: "results" | "full";
      k1: number;
    };

/** A job's sums (merged by addition over shards) and, for `sigma`, raw finish times per runner. */
export type JobResult = { acc: Record<string, number>; t?: number[][] };

const STATS = ["agility", "stamina", "technique", "courage", "intelligence"] as const;

/**
 * What a finished season leaves, for a season report (it served `balance:sr`, ADR-0026 removed it):
 * final stats, grade and its black box's stars. Extra sums; the guardrails read none of them.
 */
export function addOutcome(
  ctx: SimContext,
  add: (k: string, v: number) => void,
  s: SeasonState,
  inputs: readonly RunInput[],
): void {
  for (const st of STATS) add(`stat:${st}`, s.stats[st]);
  add(`grade:${s.grade ?? "G"}`, 1);
  if (s.status !== "ended") return;
  const box = blackBoxFor(ctx, s, inputs);
  const f = box.factors;
  add("box:n", 1);
  add("box:statStars", f.stat.stars);
  if (f.stat.stars === 3) add("box:stat3", 1);
  add("box:aptStars", f.aptitude.stars);
  add("box:skills", f.skills.length);
  add(
    "box:skillStars",
    (f.skillStars ?? f.skills.map(() => 1)).reduce((a, b) => a + b, 0),
  );
  if (f.unique) add("box:unique", 1);
  add(
    "box:stars",
    f.stat.stars +
      f.aptitude.stars +
      (f.skillStars ?? f.skills.map(() => 1)).reduce((a, b) => a + b, 0) +
      (f.unique?.stars ?? 0),
  );
}

/** The field's letter: B with the distance letters on (rivals are B everywhere), else none. */
const letterOf = (R: Ruleset) => (flightOf(R)?.distanceLetters ? "B" : undefined);

export function runBalanceJob(job: BalanceJob): JobResult {
  const R = balanceRuleset(job.rs);
  const letter = letterOf(R);
  const acc: Record<string, number> = {};
  const add = (k: string, v: number) => {
    acc[k] = (acc[k] ?? 0) + v;
  };
  const finish = (
    log: { results: { runnerId: string; finishMilli: number | null }[] },
    id: string,
  ) => log.results.find((x) => x.runnerId === id)?.finishMilli ?? 0;
  switch (job.kind) {
    case "field": {
      // B1-B3: the equal field, win share per position
      const course = courseFor(job.rs, job.track);
      for (let k = job.k0; k < job.k1; k++) {
        const roles = equalRoles(k);
        const log = race(
          R,
          course,
          entriesOf(roles, job.stat, k, letter),
          `${job.base}/equal/${job.track}/${job.stat}/${k}`,
        );
        const w = winShares(log);
        add("races", 1);
        log.results.forEach((res, q) => {
          const ro = roles[roleIdx(res.runnerId)];
          if (ro) add(`pos.${ro.p}`, w[q] ?? 0);
          if (res.dnf) add("dnf", 1);
        });
      }
      return { acc };
    }
    case "statValue": {
      // B5: metres of +bump of each stat for one runner of the default field
      const course = courseFor(job.rs, job.track);
      const L = courseLengthM(course);
      for (let k = job.k0; k < job.k1; k++) {
        const roles = defaultRoles();
        const pj = k % roles.length;
        const seed = `${job.base}/statValue/${job.track}/${job.stat}/${k}`;
        const me = `r${pj}`;
        const t0 = finish(race(R, course, entriesOf(roles, job.stat, k, letter), seed), me);
        const m: Record<string, number> = {};
        for (const st of STATS) {
          const alt: Role[] = roles.map((r, j) =>
            j === pj ? { ...r, over: { [st]: job.stat + job.bump } } : r,
          );
          const t1 = finish(race(R, course, entriesOf(alt, job.stat, k, letter), seed), me);
          const v = ((t0 - t1) / t0) * L;
          m[st] = v;
          add(`m.${st}`, v);
          add(`mq.${st}`, v * v);
        }
        for (const st of STATS) {
          if (st === "agility") continue;
          const d = (m.agility ?? 0) - (m[st] ?? 0);
          add(`d.${st}`, d);
          add(`dq.${st}`, d * d);
        }
        add("n", 1);
      }
      return { acc };
    }
    case "sigma": {
      // B6: finish times of the same builds over seeds, default field at 600
      const course = courseFor(job.rs, job.track);
      const roles = defaultRoles();
      const t: number[][] = roles.map(() => []);
      for (let k = job.k0; k < job.k1; k++) {
        const log = race(
          R,
          course,
          entriesOf(roles, 600, 0, letter),
          `${job.base}/sig/${job.track}/${k}`,
        );
        for (const x of log.results) t[roleIdx(x.runnerId)]?.push(x.finishMilli ?? 0);
      }
      return { acc: { L: courseLengthM(course) }, t };
    }
    case "season": {
      // B4: metric 7, seasons with the reference policy
      const ctx: SimContext = {
        ruleset: R,
        content: draftContent(job.rs, loadSeasonContent(R.version)),
      };
      for (let i = job.k0; i < job.k1; i++) {
        const marked = withRepertoire(ctx, {
          kind: "start",
          falconessId: job.falconess,
          hangar: [...REFERENCE_HANGAR],
          parents: [],
        });
        const start = newNumbers(ctx, marked, draftNewNumbers(job.rs));
        const inputs: RunInput[] = [start];
        let s = newSeason(ctx, `${job.base}-${i}`, start);
        while (s.status === "active") {
          const input = referencePolicy(ctx, s);
          inputs.push(input);
          s = advanceSeason(ctx, s, input);
        }
        addOutcome(ctx, add, s, inputs);
        add("runs", 1);
        if (["SS", "S", "A", "B"].includes(s.grade ?? "G")) add("bOrBetter", 1);
        if (s.endReason === "completed") add("completed", 1);
      }
      return { acc };
    }
    case "exigente": {
      // E1: Exigente seasons, attentive player, goal races at the owner's level
      const ctx: SimContext = {
        ruleset: R,
        content: draftContent(job.rs, loadSeasonContent(R.version)),
      };
      const parents = job.parents.map((f, i) => e1Box(ctx, job.falconess, f, i));
      for (let i = job.k0; i < job.k1; i++) {
        const marked = withRepertoire(ctx, {
          kind: "start",
          falconessId: job.falconess,
          hangar: [...REFERENCE_HANGAR],
          parents,
          difficulty: job.difficulty,
        });
        const start = newNumbers(ctx, marked, draftNewNumbers(job.rs));
        const inputs: RunInput[] = [start];
        let s = newSeason(ctx, `${job.base}-${i}`, start);
        while (s.status === "active") {
          const input = referencePolicy(ctx, s);
          inputs.push(input);
          s = advanceAtOwnerLevel(ctx, s, input, job.statScalePm);
        }
        addOutcome(ctx, add, s, inputs);
        add("runs", 1);
        if (s.endReason === "completed") add("completed", 1);
      }
      return { acc };
    }
    case "bench": {
      // B7: p50 and p95 of an 8-runner race on the job's track, the reference (`v2` in the sums,
      // the v4 since ADR-0035) alternated with this ruleset, same entries (ADR-0030 gates the p50
      // ratio; the p95 ms are reported)
      const course = courseOf(job.track);
      const RB = getRuleset(job.ref);
      const entries = entriesOf(equalRoles(7), 600, 0, letter);
      const times: Record<"v2" | "v3", number[]> = { v2: [], v3: [] };
      for (let k = 0; k < job.k1; k++)
        for (const [name, rs] of [
          ["v2", RB],
          ["v3", R],
        ] as const) {
          const t0 = performance.now();
          race(rs, course, entries, `bench/${k % 50}`, job.detail);
          times[name].push(performance.now() - t0);
        }
      const at = (a: number[], q: number) => {
        const s = a.slice(50).sort((x, y) => x - y);
        return s[Math.floor(s.length * q)] ?? Number.NaN;
      };
      return {
        acc: {
          p95v2: at(times.v2, 0.95),
          p95v3: at(times.v3, 0.95),
          p50v2: at(times.v2, 0.5),
          p50v3: at(times.v3, 0.5),
        },
      };
    }
  }
}

/**
 * One of E1's boxes: a v3 box with the chosen stat factor. Its position factor is her worst letter
 * at 1 star, so a lifted letter never changes where she runs; no distance, no skills. The box is of
 * another Falconess, a different one for each parent (ADR-0022 §5, kin rule): whose box it is
 * moves nothing in the season, only who may carry it. `season-batch -- --loaded-boxes` adds skills to
 * the same boxes.
 */
export function e1Box(
  ctx: SimContext,
  falconessId: string,
  factor: { stat: StatName; stars: 1 | 2 | 3 },
  i: number,
): BlackBox {
  const f = ctx.content.getFalconess(falconessId);
  const letters = Object.entries(f.positionAptitude) as [
    Position,
    BlackBox["factors"]["aptitude"]["letter"],
  ][];
  const [key, letter] = letters.reduce((a, b) => (aptitudeRank(b[1]) < aptitudeRank(a[1]) ? b : a));
  const others = [...ctx.content.falconess.keys()].filter((id) => id !== falconessId).sort();
  const owner = others[i % others.length];
  if (owner === undefined) throw new Error("E1 needs another Falconess to own its boxes");
  return {
    id: `e1-box-${i}`,
    rulesetVersion: ctx.ruleset.version,
    falconessId: owner,
    grade: "A",
    factors: {
      stat: { ...factor },
      aptitude: { kind: "position", key, letter, stars: 1 },
      skills: [],
      frameAffinity: REFERENCE_HANGAR[0] ?? "shiden",
    },
    seed: `e1-box-${i}`,
    inputsHash: "e1",
  };
}
