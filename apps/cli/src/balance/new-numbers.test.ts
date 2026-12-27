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
import { runLoadedBoxes, runSeasonBatch } from "../season-batch.js";
import { balanceRuleset, draftNewNumbers } from "./drafts.js";
import { addOutcome, type BalanceJob, runBalanceJob } from "./jobs.js";
import { newNumbers, REFERENCE_PAIR } from "./new-numbers.js";
import { advanceAtOwnerLevel } from "./owner-level.js";

/** The measures with the leaner stats and two companions (ADR-0046, ADR-0047), asked for by hand. */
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
      const s = newSeason(ctx, "pair", newNumbers(ctx, marked({ falconessId: id }), true));
      expect(s.leanStats, id).toBe(true);
      expect(s.companions, id).toEqual(REFERENCE_PAIR);
      for (const m of REFERENCE_PAIR) expect(hangarManufacturers(ctx, s)).toContain(m);
    }
  });

  it("is the same start when nobody asks, and an error where the ruleset has none", () => {
    const start = marked();
    expect(newNumbers(ctx, start, false)).toBe(start);
    expect(() => newNumbers(seasonContext(getRuleset("v4")), start, true)).toThrow("new numbers");
  });

  it("puts its marks last, in the schema's order: the box hashes them", () => {
    expect(Object.keys(newNumbers(ctx, marked(), true)).slice(-2)).toEqual([
      "leanStats",
      "companions",
    ]);
  });
});

describe("the measures that ask for them", () => {
  it("only the draft does, and it changes no race", () => {
    expect(draftNewNumbers("v5")).toBe(false);
    expect(draftNewNumbers("v5+numeros-nuevos")).toBe(true);
    expect(balanceRuleset("v5+numeros-nuevos")).toEqual(getRuleset("v5"));
  });

  it("B4 and E1 play the draft's seasons, and the ruleset's own without it", () => {
    type Seasons = Extract<BalanceJob, { kind: "season" | "exigente" }>;
    const shard = { group: "", falconess: falconessId, base: "new", k0: 0, k1: 1 };
    const jobs = (rs: string): Seasons[] => [
      { kind: "season", ...shard, rs },
      {
        kind: "exigente",
        ...shard,
        rs,
        difficulty: "exigente",
        statScalePm: 1200,
        parents: [],
      },
    ];
    /** The same seasons by hand. */
    const byHand = (job: Seasons, on: boolean) => {
      const acc: Record<string, number> = {};
      const add = (k: string, v: number) => {
        acc[k] = (acc[k] ?? 0) + v;
      };
      const own = job.kind === "exigente" ? { difficulty: job.difficulty } : {};
      for (let k = job.k0; k < job.k1; k++) {
        const start = newNumbers(ctx, marked(own), on);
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
    jobs("v5").forEach((job, i) => {
      const draft = jobs("v5+numeros-nuevos")[i];
      if (draft === undefined) throw new Error("no job");
      const today = byHand(job, false);
      const fresh = byHand(draft, true);
      expect(fresh, job.kind).not.toEqual(today);
      expect(runBalanceJob(job).acc, job.kind).toMatchObject(today);
      expect(runBalanceJob(draft).acc, job.kind).toMatchObject(fresh);
    });
  });

  it("the season batch and the race plans, by their flag", () => {
    const batch = (fresh?: boolean) =>
      runSeasonBatch(ctx, falconessId, 2, undefined, undefined, "new", [], fresh);
    expect(batch(false)).toEqual(batch());
    expect(batch(true)).not.toEqual(batch());
    const boxes = (fresh?: boolean) => runLoadedBoxes(ctx, falconessId, 1, undefined, "new", fresh);
    expect(boxes(true).bare).not.toEqual(boxes().bare);
    const plan = (fresh?: boolean) => playPlan(ctx, "new", falconessId, "never", false, fresh);
    expect(plan()).not.toHaveProperty("leanStats");
    expect(plan(true).leanStats).toBe(true);
    expect(plan(true).companions).toEqual(REFERENCE_PAIR);
  });
});
