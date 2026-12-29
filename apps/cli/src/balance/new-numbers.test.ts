import type { RunInput, SeasonState } from "@falconess/schema";
import {
  advanceSeason,
  getRuleset,
  hangarManufacturers,
  newSeason,
  withRepertoire,
} from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { seasonContext } from "../args.js";
import { REFERENCE_HANGAR, referencePolicy } from "../policy.js";
import { playPlan } from "../race-plan-report.js";
import { goalRaces } from "../repertoire/measure.js";
import { runSeasonBatch } from "../season-batch.js";
import { addOutcome, type BalanceJob, runBalanceJob } from "./jobs.js";
import { newNumbers, REFERENCE_PAIR } from "./new-numbers.js";
import { advanceAtOwnerLevel } from "./owner-level.js";

/** The seasons of the CLI start as the game's: the leaner stats and two companions (ADR-0049). */
const ctx = seasonContext(getRuleset("v5"));
type Start = Extract<RunInput, { kind: "start" }>;
const falconessId = "peregrina";
const marked = (over: Partial<Start> = {}): Start =>
  withRepertoire(ctx, {
    kind: "start",
    falconessId,
    hangar: [...REFERENCE_HANGAR],
    parents: [],
    ...over,
  });

describe("the start with the new numbers", () => {
  it("every Falconess starts with it", () => {
    for (const id of ctx.content.falconess.keys()) {
      const s = newSeason(ctx, "pair", newNumbers(ctx, marked({ falconessId: id })));
      expect(s.leanStats, id).toBe(true);
      expect(s.companions, id).toEqual(REFERENCE_PAIR);
      for (const m of REFERENCE_PAIR) expect(hangarManufacturers(ctx, s)).toContain(m);
    }
  });

  it("is the same start where the ruleset has none", () => {
    const start = marked();
    expect(newNumbers(seasonContext(getRuleset("v4")), start)).toBe(start);
  });

  it("takes the pair it is given, and the first two crews of a hangar without the reference one", () => {
    const pair = (hangar: string[], asked?: readonly [string, string]) => {
      const start = newNumbers(ctx, marked({ hangar }), asked);
      expect(newSeason(ctx, "pair", start).leanStats).toBe(true);
      return start.companions;
    };
    expect(pair([...REFERENCE_HANGAR], ["boneyard", "steinhaus"])).toEqual([
      "boneyard",
      "steinhaus",
    ]);
    expect(pair(["mule", "falke", "nimbus"])).toEqual(["boneyard", "steinhaus"]);
    expect(pair(["mule"])).toBeUndefined();
  });

  it("puts its marks last, in the schema's order: the box hashes them", () => {
    expect(Object.keys(newNumbers(ctx, marked())).slice(-5)).toEqual([
      "leanStats",
      "companions",
      "shortEvents",
      "rivalHints",
      "wideRepertoire",
    ]);
  });

  it("leaves the rivals' techniques out of a start without optional races", () => {
    const start = newNumbers(ctx, {
      kind: "start",
      falconessId,
      hangar: [...REFERENCE_HANGAR],
      parents: [],
    });
    expect(start).not.toHaveProperty("rivalHints");
    expect(newSeason(ctx, "plain", start).wideRepertoire).toBe(true);
  });
});

describe("the measures start so", () => {
  it("B4 and E1", () => {
    type Seasons = Extract<BalanceJob, { kind: "season" | "exigente" }>;
    const shard = { group: "", falconess: falconessId, base: "new", k0: 0, k1: 1, rs: "v5" };
    const jobs: Seasons[] = [
      { kind: "season", ...shard },
      { kind: "exigente", ...shard, difficulty: "exigente", statScalePm: 1200, parents: [] },
    ];
    /** The same seasons by hand. */
    const byHand = (job: Seasons, of: (start: Start) => Start) => {
      const acc: Record<string, number> = {};
      const add = (k: string, v: number) => {
        acc[k] = (acc[k] ?? 0) + v;
      };
      const own = job.kind === "exigente" ? { difficulty: job.difficulty } : {};
      for (let k = job.k0; k < job.k1; k++) {
        const start = of(marked(own));
        const inputs: RunInput[] = [start];
        let s: SeasonState = newSeason(ctx, `${job.base}-${k}`, start);
        while (s.status === "active") {
          const input = referencePolicy(ctx, s);
          inputs.push(input);
          s =
            job.kind === "exigente"
              ? advanceAtOwnerLevel(ctx, s, input, job.statScalePm)
              : advanceSeason(ctx, s, input);
        }
        addOutcome(ctx, add, s, inputs);
      }
      return acc;
    };
    for (const job of jobs) {
      const fresh = byHand(job, (start) => newNumbers(ctx, start));
      expect(fresh, job.kind).not.toEqual(byHand(job, (start) => start));
      expect(runBalanceJob(job).acc, job.kind).toMatchObject(fresh);
    }
  });

  it("the season batch, the race plans and the repertoire measure", () => {
    let s = newSeason(ctx, "new-0", newNumbers(ctx, marked()));
    while (s.status === "active") s = advanceSeason(ctx, s, referencePolicy(ctx, s));
    expect(runSeasonBatch(ctx, falconessId, 1, undefined, undefined, "new").statSums).toEqual(
      s.stats,
    );
    const states = [playPlan(ctx, "new", falconessId, "never", false)];
    const job = {
      ruleset: "v5",
      falconess: falconessId,
      difficulty: "normal",
      base: "new",
    } as const;
    for (const { state } of goalRaces(ctx, { ...job, k0: 0, k1: 1 }, 0)) states.push(state);
    expect(states.length).toBeGreaterThan(1);
    for (const x of states) {
      expect(x.leanStats).toBe(true);
      expect(x.companions).toEqual(REFERENCE_PAIR);
    }
  });
});
