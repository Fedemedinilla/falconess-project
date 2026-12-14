import { loadSeasonContent } from "@falconess/content";
import type { RunInput, Skill } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { RULESET_V4, RULESET_V5 } from "../rulesets/index.js";
import { WORKSHOP } from "../rulesets/v5/constants.js";
import { draft, type SimContext } from "./context.js";
import { seasonScore, skillScore } from "./grade.js";
import { startSeason } from "./start.js";
import { skillAvailable, skillCost } from "./workshop.js";

/**
 * F-9b (owner 2026-12-12, plan F-9 «Precios», option B): the v5 prices its skills by step, in its
 * own table, so the seven whites the v4 also sells keep their v4 price there. A white tied to a
 * position or a distance costs 80, a generic white 100 and a gold 160; a hint knocks its ‰ off
 * the table's price.
 */

const V5: SimContext = { ruleset: RULESET_V5, content: loadSeasonContent("v5") };
const V4: SimContext = { ruleset: RULESET_V4, content: loadSeasonContent("v4") };
const START = { falconessId: "peregrina", skillHints: {} };

/** What the v5 workshop teaches: its actives that are nobody's unique, nor inherited versions. */
function taught(ctx: SimContext): Skill[] {
  return [...ctx.content.skills.values()].filter(
    (s) =>
      s.kind === "active" &&
      s.uniqueTo === undefined &&
      s.inheritOf === undefined &&
      skillAvailable(ctx, s.id),
  );
}

/** The step the plan gives a skill. */
function step(s: Skill): number {
  if (s.upgradeOf !== undefined) return 160;
  const t = s.kind === "active" ? s.trigger : undefined;
  return t?.runningPosition !== undefined || t?.distance !== undefined ? 80 : 100;
}

describe("F-9b: the v5 skill prices", () => {
  it("prices every skill the v5 workshop teaches, and nothing else", () => {
    const ids = taught(V5).map((s) => s.id);
    expect(ids).toHaveLength(30);
    expect(Object.keys(WORKSHOP.skillPrices ?? {}).sort()).toEqual([...ids].sort());
  });

  it("80 for a position or distance white, 100 for a generic white, 160 for a gold", () => {
    for (const s of taught(V5)) expect([s.id, skillCost(V5, START, s.id)]).toEqual([s.id, step(s)]);
    const byStep = taught(V5).map(step);
    expect(byStep.filter((p) => p === 80)).toHaveLength(14);
    expect(byStep.filter((p) => p === 100)).toHaveLength(8);
    expect(byStep.filter((p) => p === 160)).toHaveLength(8);
  });

  it("a hint takes its ‰ off the table's price", () => {
    const state = { falconessId: "peregrina", skillHints: { "corner-carver": 300 } };
    expect(skillCost(V5, state, "corner-carver")).toBe(70);
    expect(
      skillCost(V5, { ...state, skillHints: { "closer-kick-gold": 500 } }, "closer-kick-gold"),
    ).toBe(80);
  });

  it("leaves the v4 prices alone, the seven shared whites included", () => {
    expect(RULESET_V4.workshop).toBeUndefined();
    for (const s of V4.content.skills.values()) {
      if (s.uniqueTo !== undefined) continue;
      expect([s.id, skillCost(V4, START, s.id)]).toEqual([s.id, s.cost]);
    }
    const shared = {
      "canyon-sense": 80,
      "clean-start": 60,
      "corner-carver": 100,
      "gravity-friend": 90,
      "hill-lungs": 100,
      "second-wind": 90,
      "water-skimmer": 80,
    };
    for (const [id, cost] of Object.entries(shared)) expect(skillCost(V4, START, id)).toBe(cost);
  });

  it("leaves another Falconess's unique at its learn cost", () => {
    const other = [...V5.content.skills.values()].find(
      (s) =>
        s.uniqueTo !== undefined &&
        s.uniqueTo !== "peregrina" &&
        s.inheritOf === undefined &&
        skillAvailable(V5, s.id),
    );
    expect(other).toBeDefined();
    const luck = V5.ruleset.season.inheritance?.luck;
    expect(skillCost(V5, START, other?.id ?? "")).toBe(luck?.uniqueLearnCost ?? other?.cost);
  });
});

/**
 * F-9b.2 (plan F-9 «Rareza de las doradas», option B, owner 2026-12-12): a gold is SR, so a box
 * keeps it with the SR's chance (`skillKeepPm`, twice the R's); its white stays R.
 */
describe("F-9b.2: the v5 golds are SR", () => {
  it("every gold the v5 teaches is SR and every white R", () => {
    for (const s of taught(V5))
      expect([s.id, s.rarity]).toEqual([s.id, s.upgradeOf !== undefined ? "SR" : "R"]);
  });

  it("a box keeps an SR skill more often than an R one", () => {
    const keep = V5.ruleset.season.inheritance?.luck?.skillKeepPm;
    expect(keep?.SR ?? 0).toBeGreaterThan(keep?.R ?? 0);
  });
});

/**
 * F-9c.2 (plan F-9c «Nota», option A, owner 2026-12-13): in the v5 a learned gold counts
 * `scorePerGold` 40 in the season's score and a white 20, as before; v1-v4 count every skill 20.
 */
describe("F-9c.2: a gold counts 40 in the v5 season score", () => {
  const start: Extract<RunInput, { kind: "start" }> = {
    kind: "start",
    falconessId: "peregrina",
    hangar: ["shiden", "mule", "kite", "falke"],
    parents: [],
  };
  const withSkills = (ctx: SimContext, learned: string[]) => {
    const d = draft(startSeason(ctx, "score-gold", start));
    return { ...d, learnedSkills: learned };
  };

  it("counts a gold 40 and a white 20 in the v5", () => {
    expect(WORKSHOP.scorePerGold).toBe(40);
    expect(skillScore(V5, ["closer-kick-gold", "clean-start"])).toBe(60);
    const white = withSkills(V5, ["closer-kick", "clean-start"]);
    const gold = withSkills(V5, ["closer-kick-gold", "clean-start"]);
    expect(seasonScore(V5, gold) - seasonScore(V5, white)).toBe(20);
  });

  it("leaves the v4 at 20 for every skill", () => {
    expect(skillScore(V4, ["clean-start", "corner-carver"])).toBe(40);
    // a gold id, were one ever learned there, still counts 20
    expect(skillScore(V4, ["closer-kick-gold"])).toBe(20);
    const a = withSkills(V4, ["clean-start", "corner-carver"]);
    expect(seasonScore(V4, a) - seasonScore(V4, withSkills(V4, []))).toBe(40);
  });
});
