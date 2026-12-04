import { loadSeasonContent } from "@falconess/content";
import type { BlackBox, Grade, RunInput, SeasonState } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { RULESET_V3 } from "../rulesets/index.js";
import { advanceSeason } from "./advance.js";
import type { Draft, SimContext } from "./context.js";
import { createBlackBox } from "./grade.js";
import { startSeason } from "./start.js";
import { skillCost } from "./workshop.js";

/**
 * The farming season's black boxes (docs/design/temporada-de-farmeo.md §4, ADR-0020): luck and
 * merit in every factor, grandparents worth less, two charges, and what the boxes' skills do.
 */
const ctx: SimContext = { ruleset: RULESET_V3, content: loadSeasonContent("v3") };
const START = (
  falconessId: string,
  parents: BlackBox[] = [],
  difficulty: "normal" | "exigente" = "normal",
): Extract<RunInput, { kind: "start" }> => ({
  kind: "start",
  falconessId,
  hangar: ["shiden", "mule", "nimbus", "falke"],
  parents,
  difficulty,
});

/** A season of hers ended with this grade, these skills learned and these stats. */
function ended(
  seed: string,
  falconessId: string,
  grade: Grade,
  learned: readonly string[],
  parents: BlackBox[] = [],
  difficulty: "normal" | "exigente" = "normal",
): { state: Draft; inputs: RunInput[] } {
  const start = START(falconessId, parents, difficulty);
  const s = startSeason(ctx, seed, start);
  const state = {
    ...s,
    status: "ended",
    endReason: "completed",
    grade,
    turn: 48,
    stats: { agility: 880, stamina: 700, technique: 650, courage: 500, intelligence: 600 },
    learnedSkills: [...s.learnedSkills, ...learned],
  } as Draft;
  return { state, inputs: [start, { kind: "rest" }] };
}

const box = (seed: string, falconessId: string, grade: Grade, learned: readonly string[] = []) => {
  const e = ended(seed, falconessId, grade, learned);
  return createBlackBox(ctx, e.state, e.inputs);
};

describe("a box's factors: luck and merit (§4.3)", () => {
  const seeds = Array.from({ length: 80 }, (_, i) => `box-${i}`);

  it("comes with two charges", () => {
    expect(box("box-0", "peregrina", "B").charges).toBe(2);
  });

  it("passes one of her A distances, drawn: Peregrina's Sprint or Milla, never her B or C", () => {
    const keys = new Set(seeds.map((s) => box(s, "peregrina", "B").factors.distance?.key));
    expect([...keys].sort()).toEqual(["mile", "sprint"]);
  });

  it("passes one of her best position letters, drawn among them", () => {
    const f = ctx.content.getFalconess("peregrina");
    const best = Math.max(...Object.values(f.positionAptitude).map((l) => "GFEDCBAS".indexOf(l)));
    for (const s of seeds) {
      const apt = box(s, "peregrina", "B").factors.aptitude;
      expect("GFEDCBAS".indexOf(apt.letter)).toBe(best);
      expect(f.positionAptitude[apt.key]).toBe(apt.letter);
    }
  });

  it("keeps each learned skill by chance, with its stars; never her unique one as a skill", () => {
    const learned = ["clean-start", "cool-head", "last-gasp"];
    const boxes = seeds.map((s) => box(s, "peregrina", "A", learned));
    const kept = boxes.map((b) => b.factors.skills.length);
    // some boxes keep none, some keep more than one: chance, not a rule
    expect(Math.min(...kept)).toBe(0);
    expect(Math.max(...kept)).toBeGreaterThan(1);
    for (const b of boxes) {
      for (const id of b.factors.skills) expect(learned).toContain(id);
      expect(b.factors.skillStars).toHaveLength(b.factors.skills.length);
      expect(b.factors.skills).not.toContain("stoop-strike");
    }
    // the rarer skill (SR) is kept more often than the common ones (R)
    const rate = (id: string) => boxes.filter((b) => b.factors.skills.includes(id)).length;
    expect(rate("last-gasp")).toBeGreaterThan(rate("clean-start"));
  });

  it("passes her unique skill only from grade A, and then by chance", () => {
    expect(seeds.some((s) => box(s, "peregrina", "B").factors.unique !== undefined)).toBe(false);
    const a = seeds.map((s) => box(s, "peregrina", "A").factors.unique);
    expect(a.some((u) => u === undefined)).toBe(true);
    expect(a.some((u) => u?.skill === "stoop-strike")).toBe(true);
    const ss = seeds.filter((s) => box(s, "peregrina", "SS").factors.unique).length;
    expect(ss).toBeGreaterThan(a.filter((u) => u).length);
  });

  it("never gives more than 2 stars on a rank-900 (Normal) season", () => {
    for (const s of seeds) {
      const b = box(s, "peregrina", "SS", ["clean-start", "last-gasp"]);
      for (const st of b.factors.skillStars ?? []) expect(st).toBeLessThanOrEqual(2);
      expect(b.factors.unique?.stars ?? 1).toBeLessThanOrEqual(2);
      expect(b.factors.aptitude.stars).toBeLessThanOrEqual(2);
    }
  });

  it("keeps its parents' own factors as its ancestors, and no further back", () => {
    const p1 = box("p1", "caracara", "A", ["hill-lungs"]);
    const p2 = box("p2", "cernicala", "B");
    const child = ended("child", "peregrina", "B", [], [p1, p2]);
    const b = createBlackBox(ctx, child.state, child.inputs);
    expect(b.ancestors?.map((a) => a.falconessId)).toEqual(["caracara", "cernicala"]);
    expect(b.ancestors?.[0]?.factors.stat).toEqual(p1.factors.stat);
    // a grandchild keeps only its parents: the chain stops at two generations
    const grand = ended("grand", "cernicala", "B", [], [b]);
    const gb = createBlackBox(ctx, grand.state, grand.inputs);
    expect(gb.ancestors?.map((a) => a.falconessId)).toEqual(["peregrina"]);
    expect(JSON.stringify(gb.ancestors)).not.toContain("caracara");
  });

  it("is the same box for the same season, every time", () => {
    expect(box("again", "cernicala", "S", ["cool-head"])).toEqual(
      box("again", "cernicala", "S", ["cool-head"]),
    );
  });
});

describe("what a box gives the season that inherits it (§4.3, §4.4)", () => {
  const parent = (over: Partial<BlackBox["factors"]> = {}, ancestors?: BlackBox["ancestors"]) =>
    ({
      ...box("par", "caracara", "A"),
      factors: {
        ...box("par", "caracara", "A").factors,
        stat: { stat: "stamina", stars: 2 },
        skills: [],
        skillStars: [],
        ...over,
      },
      ...(ancestors ? { ancestors } : { ancestors: [] }),
    }) as BlackBox;

  it("a parent's skill costs 10 % less per star to learn; a grandparent's, half that", () => {
    const base = ctx.content.getSkill("hill-lungs").cost;
    const bare = startSeason(ctx, "cost", START("peregrina"));
    expect(skillCost(ctx, bare, "hill-lungs")).toBe(base);
    const s = startSeason(
      ctx,
      "cost",
      START("peregrina", [parent({ skills: ["hill-lungs"], skillStars: [2] })]),
    );
    expect(skillCost(ctx, s, "hill-lungs")).toBe(Math.floor((base * 800) / 1000));
    const g = startSeason(
      ctx,
      "cost",
      START("peregrina", [
        parent({}, [
          {
            falconessId: "cernicala",
            factors: { ...parent().factors, skills: ["hill-lungs"], skillStars: [2] },
          },
        ]),
      ]),
    );
    expect(skillCost(ctx, g, "hill-lungs")).toBe(Math.floor((base * 900) / 1000));
  });

  it("a parent's unique skill can be learned in the workshop, at a price; without it, never", () => {
    const bare = startSeason(ctx, "uni", START("peregrina"));
    const visit: RunInput = {
      kind: "workshop:visit",
      ops: [{ op: "learn-skill", skillId: "wind-hover" }],
    };
    expect(() => advanceSeason(ctx, { ...bare, skillPoints: 999 }, visit)).toThrow(/unique/);
    const s = startSeason(
      ctx,
      "uni",
      START("peregrina", [parent({ unique: { skill: "wind-hover", stars: 1 } })]),
    );
    const cost = skillCost(ctx, s, "wind-hover");
    expect(cost).toBeGreaterThan(ctx.content.getSkill("last-gasp").cost);
    const after = advanceSeason(ctx, { ...s, skillPoints: cost }, visit);
    // she learns it as its inherited version (ADR-0020 §4, owner 2026-12-04)
    expect(after.learnedSkills).toContain("wind-hover-inherited");
    expect(after.skillPoints).toBe(0);
  });

  it("a grandparent's stat gives half a parent's at the start", () => {
    const one = startSeason(ctx, "gp", START("peregrina", [parent()]));
    const gp = startSeason(
      ctx,
      "gp",
      START("peregrina", [
        parent({}, [
          {
            falconessId: "cernicala",
            factors: { ...parent().factors, stat: { stat: "stamina", stars: 2 } },
          },
        ]),
      ]),
    );
    const per = RULESET_V3.season.statInheritPerStar;
    expect(gp.stats.stamina - one.stats.stamina).toBe((2 * per) / 2);
  });

  it("keeps the grandparents for the inspirations, after the parents", () => {
    const gp = startSeason(
      ctx,
      "insp",
      START("peregrina", [
        parent({}, [
          {
            falconessId: "cernicala",
            factors: { ...parent().factors, stat: { stat: "agility", stars: 1 } },
          },
        ]),
      ]),
    );
    expect(gp.inheritance).toEqual([
      { stat: "stamina", stars: 2 },
      { stat: "agility", stars: 1, ancestor: true },
    ]);
  });

  it("an old box (no charges, no ancestors, no skill stars) still starts a season", () => {
    const old = { ...parent(), charges: undefined, ancestors: undefined } as BlackBox;
    delete (old as { charges?: number }).charges;
    delete (old as { ancestors?: unknown }).ancestors;
    const s: SeasonState = startSeason(ctx, "old", START("peregrina", [old]));
    expect(s.status).toBe("active");
  });
});
