import { loadSeasonContent } from "@falconess/content";
import { type BlackBox, SeasonState, type StatName } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { getRuleset } from "../rulesets/index.js";
import { advanceSeason } from "./advance.js";
import type { SimContext } from "./context.js";
import { newSeason } from "./kin.js";
import { mixedPolicy } from "./testing/mixed-policy.js";
import { WorkshopError } from "./workshop.js";

const context = (version: string): SimContext => ({
  ruleset: getRuleset(version),
  content: loadSeasonContent(version),
});
const factors = (stat: StatName, stars: 1 | 2 | 3): BlackBox["factors"] => ({
  stat: { stat, stars },
  aptitude: { kind: "position", key: "lead", letter: "A", stars: 3 },
  skills: [],
  frameAffinity: "koryu",
});
/** A box of `falconessId` with two parents of its own: the child's grandparents. */
const box = (
  falconessId: string,
  stat: StatName,
  grandparents: readonly (readonly [string, StatName, 1 | 2 | 3])[],
): BlackBox => ({
  id: `b/${falconessId}`,
  rulesetVersion: "v3",
  falconessId,
  grade: "B",
  factors: factors(stat, 2),
  ancestors: grandparents.map(([id, s, stars]) => ({
    falconessId: id,
    factors: factors(s, stars),
  })),
  seed: "b",
  inputsHash: "0",
});
const parents = [
  box("caracara", "agility", [
    ["azora", "stamina", 3],
    ["mixta", "technique", 1],
  ]),
  box("cernicala", "courage", [
    ["alcotana", "stamina", 2],
    ["eleonora", "intelligence", 1],
  ]),
];
/** From v3 on wings never wear and the v5's workshop only teaches skills: those weeks she rests. */
function advance(ctx: SimContext, s: SeasonState): SeasonState {
  try {
    return advanceSeason(ctx, s, mixedPolicy(ctx.content, s));
  } catch (e) {
    if (e instanceof WorkshopError) return advanceSeason(ctx, s, { kind: "rest" });
    throw e;
  }
}
const start = {
  kind: "start" as const,
  falconessId: "peregrina",
  hangar: ["shiden", "nimbus"],
  parents,
};

describe.each(["v1", "v2", "v3", "v4", "v5"])("%s: a season with grandparents", (version) => {
  const ctx = context(version);

  it("every state it goes through is a valid SeasonState (M2)", () => {
    for (const seed of ["states-1", "states-2", "states-3"]) {
      let s = newSeason(ctx, seed, start);
      for (let i = 0; s.status === "active" && i < 200; i++) {
        const issues = SeasonState.safeParse(s).error?.issues ?? [];
        expect(issues, `${seed}, turn ${s.turn}`).toEqual([]);
        s = advance(ctx, s);
      }
      expect(s.status, seed).toBe("ended");
      expect(SeasonState.safeParse(s).error?.issues ?? [], `${seed}, end`).toEqual([]);
      // it did go through a week that logs all six boxes, where the schema fell short
      const boxes = s.log.flatMap((e) => e.inspirations ?? []).map((r) => r.parent);
      if (ctx.ruleset.season.inheritance) expect(Math.max(...boxes), seed).toBe(5);
    }
  });
});

describe("what the grandparents give at the start is in the log (M16)", () => {
  const start5 = (seed: string) => newSeason(context("v5"), seed, start);
  const born = context("v5").content.getFalconess("peregrina");

  it("v5: the first entry explains every stat point and every letter", () => {
    const lifted = new Set<number>();
    for (let i = 0; i < 40; i++) {
      const s = start5(`start-${i}`);
      const records = s.log[0]?.inspirations ?? [];
      // the parents, then each one's own parents, as the inspiration weeks count them
      expect(records.map((r) => r.parent)).toEqual([0, 1, 2, 3, 4, 5]);
      expect(records.map((r) => r.stars)).toEqual([2, 2, 3, 1, 2, 1]);
      const stats = { ...born.baseStats };
      let lead = born.positionAptitude.lead;
      for (const r of records) {
        stats[r.stat] += r.gain;
        if (!r.letter) continue;
        lifted.add(r.parent);
        expect(r.letter).toMatchObject({ position: "lead", from: lead });
        lead = r.letter.to;
      }
      expect(stats).toEqual(s.stats);
      expect(lead).toBe(s.positionAptitude.lead);
    }
    // a grandparent lifts a letter too, not only a parent
    expect(Math.max(...lifted)).toBeGreaterThan(1);
  });

  it("v3 and v4 log only the parents, as their saved seasons did", () => {
    for (const version of ["v3", "v4"]) {
      const s = newSeason(context(version), "start-0", start);
      expect(s.log[0]?.inspirations?.map((r) => r.parent)).toEqual([0, 1]);
    }
  });

  it("the record changes nothing else: the same stats and letters as in the v4", () => {
    for (let i = 0; i < 40; i++) {
      const v4 = newSeason(context("v4"), `start-${i}`, start);
      const v5 = start5(`start-${i}`);
      expect(v5.stats).toEqual(v4.stats);
      expect(v5.positionAptitude).toEqual(v4.positionAptitude);
      expect(v5.inheritance).toEqual(v4.inheritance);
    }
  });
});
