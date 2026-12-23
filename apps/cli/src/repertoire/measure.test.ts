import { getRuleset } from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { seasonContext } from "../args.js";
import { OWNER_LEVEL_SLACK, scaleStats } from "../balance/owner-level.js";
import {
  byPosition,
  goalRaces,
  measuredPositions,
  type RepertoireJob,
  type RepertoireSums,
  runRepertoireJob,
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
