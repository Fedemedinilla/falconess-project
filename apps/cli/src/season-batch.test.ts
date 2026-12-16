import { loadContent, loadSeasonContent } from "@falconess/content";
import { RULESET_V1, RULESET_V2, RULESET_V4, RULESET_V5, type SimContext } from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { goalFlagged, goalPassRate } from "./goal-rate.js";
import {
  addSpecialization,
  GRADE_ORDER,
  renderSeasonBatch,
  runSeasonBatch,
  type SeasonBatchSummary,
} from "./season-batch.js";

const ctx: SimContext = { ruleset: RULESET_V1, content: loadContent() };

describe("pnpm sim:season-batch", () => {
  // v2 plays the careful reference policy, v1 the lowest-stat one (referencePolicy)
  it.each([RULESET_V2, RULESET_V1])(
    "counts grades, completions and goal passes consistently, deterministically ($version)",
    (ruleset) => {
      const ctx: SimContext = { ruleset, content: loadContent() };
      const runs = 4;
      const m = runSeasonBatch(ctx, "cernicala", runs);
      expect(runSeasonBatch(ctx, "cernicala", runs)).toEqual(m);
      expect(GRADE_ORDER.reduce((n, g) => n + (m.grades[g] ?? 0), 0)).toBe(runs);
      const failed = Object.values(m.failTurns).reduce((n, k) => n + k, 0);
      expect(m.completed + failed).toBe(runs);
      expect(m.goals.map((g) => g.goal.turn)).toEqual([12, 24, 36, 46]);
      expect(m.goals[0]?.reached).toBe(runs); // every season runs its first goal race
      for (const g of m.goals) expect(g.passed).toBeLessThanOrEqual(g.reached);
      // a completed season passed every goal
      expect(m.goals.at(-1)?.passed).toBe(m.completed);
      expect(m.races).toBe(m.goals.reduce((n, g) => n + g.reached, 0));
      // every goal race has a place; the first slot is the wins
      expect(m.places.reduce((n, k) => n + k, 0)).toBe(m.races);
      expect(m.places[0]).toBe(m.wins);
      expect(m.goals.reduce((n, g) => n + g.won, 0)).toBe(m.wins);
      for (const g of m.goals) expect(g.won).toBeLessThanOrEqual(g.passed);
      expect(m.allWon).toBeLessThanOrEqual(m.completed);
      expect(m.specialization.seasons).toBe(m.completed);

      const text = renderSeasonBatch(m).join("\n");
      expect(text).toContain("cernicala  runs 4");
      expect(text).toContain("T46 canyon ≤ 3: passed");
      expect(text).toMatch(/mean seasonScore \d+ = stats \d+ \+ skills \d+ \+ races \d+/);
      expect(text).toMatch(
        /goal races: [\d.]+ per season {2}won \d+% {2}podium \d+% {2}places 1st…8th ([\d.]+ \/ ){7}[\d.]+ % {2}seasons that won every goal race \d+%/,
      );
      expect(text).toMatch(/T12 sprint ≤ \d: .* won\/reached \d+%/);
    },
  );

  it("flags a goal under 80 % of the seasons that reached it, not of all seasons (21.1)", () => {
    const goals = ctx.content.getFalconess("peregrina").seasonGoals;
    const m: SeasonBatchSummary = {
      ...runSeasonBatch(ctx, "peregrina", 0),
      runs: 100,
      // T12 46 of 100; T24 42 of the 46 that ran it; T36 none ran it
      goals: [
        { goal: goals[0], reached: 100, passed: 46, won: 20 },
        { goal: goals[1], reached: 46, passed: 42, won: 23 },
        { goal: goals[2], reached: 0, passed: 0, won: 0 },
      ].flatMap((g) => (g.goal ? [{ ...g, goal: g.goal }] : [])),
    };
    const lines = renderSeasonBatch(m).filter((l) => l.trim().startsWith("T"));
    expect(lines[0]).toMatch(
      /passed 46% {2}reached 100% {2}passed\/reached 46% {2}won\/reached 20% {2}< 80%$/,
    );
    expect(lines[1]).toMatch(
      /passed 42% {2}reached 46% {2}passed\/reached 91% {2}won\/reached 50%$/,
    );
    expect(lines[2]).toMatch(/passed 0% {2}reached 0% {2}passed\/reached — {2}won\/reached —$/);
  });

  it("specialization counts the stats at 800 and 1000 and the 2nd − 3rd gap", () => {
    const sp = { seasons: 0, atLeast800: 0, atLeast1000: 0, gap2nd3rd: 0 };
    addSpecialization(sp, {
      agility: 1003,
      stamina: 658,
      technique: 581,
      courage: 389,
      intelligence: 700,
    });
    addSpecialization(sp, {
      agility: 1200,
      stamina: 678,
      technique: 1064,
      courage: 564,
      intelligence: 730,
    });
    expect(sp).toEqual({ seasons: 2, atLeast800: 3, atLeast1000: 3, gap2nd3rd: 42 + 334 });
    const text = renderSeasonBatch({ ...runSeasonBatch(ctx, "peregrina", 0), specialization: sp });
    expect(text.join("\n")).toContain("stats ≥ 800 1.50  ≥ 1000 1.50  2nd − 3rd stat 188");
  });

  it("goal-rate: the rate and the flag use the seasons that reached the goal", () => {
    expect(goalPassRate(4, 5)).toBe(0.8);
    expect(goalPassRate(0, 0)).toBeNull();
    expect(goalFlagged(4, 5)).toBe(false);
    expect(goalFlagged(3, 4)).toBe(true);
    expect(goalFlagged(27, 28)).toBe(false); // 27 % of all seasons, 96 % of those that ran it
    expect(goalFlagged(0, 0)).toBe(false);
  });

  // F-9a (plan of F-9, owner 2026-12-12): what the season does with skill points and hints
  describe("the skill economy (v5 kit, F-9a)", () => {
    const v5: SimContext = { ruleset: RULESET_V5, content: loadSeasonContent("v5") };
    const v4: SimContext = { ruleset: RULESET_V4, content: loadSeasonContent("v4") };
    // 8: with F-10.P3 (ADR-0029) none of Cernícala's first 4 v5 seasons reaches her last goal week
    const runs = 8;

    it("counts points earned and spent, the last goal week, golds, kit and hints by source", () => {
      const m = runSeasonBatch(v5, "cernicala", runs);
      expect(runSeasonBatch(v5, "cernicala", runs)).toEqual(m);
      const e = m.economy;
      expect(e).toBeDefined();
      if (!e) return;
      // what she earned less what she spent is what she has left
      expect(e.earned - e.spent).toBe(m.ptsLeft);
      expect(e.earnedLast).toBeGreaterThan(0);
      expect(e.earnedLast).toBeLessThanOrEqual(e.earned);
      // her kit's two whites and two golds start with a hint; no parents in the batch
      expect(e.hints.start).toBe(4 * runs);
      expect(e.hints.crew).toBeGreaterThan(0);
      expect(e.golds).toBeLessThanOrEqual(e.kitLearned + e.hints.crew + e.hints.bond);
      expect(e.kitLearned).toBeGreaterThan(0);
      const text = renderSeasonBatch(m).join("\n");
      expect(text).toMatch(
        /skill economy \(report only\): points earned \d+ {2}spent \d+ {2}earned in the last goal week or after \d+ {2}golds [\d.]+ {2}from her kit [\d.]+ {2}hints: start [\d.]+ {2}crew [\d.]+ {2}bond [\d.]+ per season/,
      );
    });

    it("is not measured nor printed without the kit rules (v4)", () => {
      const m = runSeasonBatch(v4, "cernicala", 2);
      expect(m.economy).toBeUndefined();
      expect(renderSeasonBatch(m).join("\n")).not.toContain("skill economy");
    });
  });
});
