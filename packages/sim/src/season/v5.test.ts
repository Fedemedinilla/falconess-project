import { loadSeasonContent } from "@falconess/content";
import { EventEffects, type RunInput, type SeasonState } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { goalRaceSetup, MIRROR_RUNNER_ID, mirrorOf, playerEntryInput } from "../race/field.js";
import { CURRENT_RULESET, getRuleset, RULESET_V4, RULESET_V5 } from "../rulesets/index.js";
import { advanceSeason, goalRaceState } from "./advance.js";
import type { Draft, SimContext } from "./context.js";
import { applyEffects } from "./events.js";
import { goalForTurn } from "./goals.js";
import { startSeason } from "./start.js";
import { skillAvailable, WorkshopError } from "./workshop.js";

/**
 * Ruleset v5 (ADR-0028): v4 with a workshop that only teaches skills, no quirks and the heat and
 * durability skills retired. v4 keeps all of it.
 */
const V5: SimContext = { ruleset: RULESET_V5, content: loadSeasonContent("v5") };
const V4: SimContext = { ruleset: RULESET_V4, content: loadSeasonContent("v4") };
// mule and kite are Boneyard frames with two quirk slots
const START: Extract<RunInput, { kind: "start" }> = {
  kind: "start",
  falconessId: "peregrina",
  hangar: ["shiden", "mule", "kite", "falke"],
  parents: [],
};

/**
 * The one field of all of her Exigente goals before T48: 14 % stronger with courage and intelligence
 * pushing, or E1 goes over 85 % (ADR-0044 §7).
 */
const BEFORE_FINAL: Record<string, number> = {
  peregrina: 969,
  cernicala: 1254,
  caracara: 1197,
  lanaria: 969,
  primilla: 1140,
  chimanga: 1140,
  alcotana: 969,
  azora: 1140,
  eleonora: 1140,
  mixta: 1140,
};

/** A fresh season with `points` skill points set by hand. */
function withPoints(ctx: SimContext, points: number): SeasonState {
  return { ...startSeason(ctx, "v5-points", START), skillPoints: points };
}

/** A mutable copy of a state, as the season's own steps make it. */
function structuredCopy(s: SeasonState): Draft {
  const copy: Draft = JSON.parse(JSON.stringify(s));
  return copy;
}

describe("ruleset v5 (ADR-0028)", () => {
  it("is registered and is the ruleset new runs start on (ADR-0033 §3)", () => {
    expect(getRuleset("v5")).toBe(RULESET_V5);
    expect(CURRENT_RULESET).toBe(RULESET_V5);
    // ADR-0040: a landing never speeds her up; ADR-0052: room for more skills in a race
    expect(RULESET_V5.race).toEqual({ ...RULESET_V4.race, landKeepMaxPm: 1000, maxSkills: 24 });
    // the v4's season, what the start writes in the log, no limit to her skills (ADR-0052), the risk flight of ADR-0044 §7
    // and what only a marked start has: the optional races (ADR-0045), the leaner stats (ADR-0046) and
    // the bonuses of two companions (ADR-0047)
    expect(RULESET_V5.season).toEqual({
      ...RULESET_V4.season,
      logAncestors: true,
      noSkillLimit: true,
      riskFlightCourage: 1800,
      riskFlightAgility: 450,
      optionalRaces: RULESET_V5.season.optionalRaces,
      leanStats: RULESET_V5.season.leanStats,
      companions: { basePm: 50, syncPm: 400 },
    });
    expect(RULESET_V4.workshop).toBeUndefined();
  });

  it("every Exigente goal before T48 runs the field of ADR-0044 §7", () => {
    for (const [id, fieldPm] of Object.entries(BEFORE_FINAL)) {
      const before = V5.content.getFalconess(id).exigenteGoals?.filter((g) => g.turn !== 48) ?? [];
      expect(before.length, id).toBeGreaterThan(3);
      expect(new Set(before.map((g) => g.fieldPm)), id).toEqual(new Set([fieldPm]));
    }
    expect(Object.keys(BEFORE_FINAL)).toHaveLength(10);
  });

  it("rolls no quirks at the start; v4 still does", () => {
    expect(startSeason(V5, "q", START).frameQuirks).toEqual({});
    const v4 = startSeason(V4, "q", START).frameQuirks;
    expect(Object.keys(v4).sort()).toEqual(["kite", "mule"]);
  });

  it("rejects every workshop op but learning a skill, in a week and in a visit", () => {
    const s = withPoints(V5, 500);
    const ops: RunInput[] = [
      { kind: "workshop", ops: [{ op: "equip-frame", frameId: "falke" }] },
      { kind: "workshop", ops: [{ op: "reroll-quirks", frameId: "mule" }] },
      { kind: "workshop", ops: [{ op: "repair" }] },
      { kind: "workshop:visit", ops: [{ op: "equip-frame", frameId: "falke" }] },
    ];
    for (const input of ops)
      expect(() => advanceSeason(V5, s, input), input.kind).toThrow(/only teaches skills/);
    const learned = advanceSeason(V5, s, {
      kind: "workshop:visit",
      ops: [{ op: "learn-skill", skillId: "clean-start-v5" }],
    });
    expect(learned.learnedSkills).toContain("clean-start-v5");
    // v4 still swaps wings
    const v4 = advanceSeason(V4, withPoints(V4, 0), {
      kind: "workshop:visit",
      ops: [{ op: "equip-frame", frameId: "falke" }],
    });
    expect(v4.equippedFrame).toBe("falke");
  });

  it("never teaches a retired skill; v4 still does", () => {
    for (const skillId of RULESET_V5.workshop?.retiredSkills ?? []) {
      expect(skillAvailable(V5, skillId)).toBe(false);
      expect(skillAvailable(V4, skillId)).toBe(true);
      // F-8b.2: a retired unique is its owner's (kit.test.ts); Peregrina learns the generics
      if (V4.content.getSkill(skillId).uniqueTo !== undefined) continue;
      const learn: RunInput = { kind: "workshop:visit", ops: [{ op: "learn-skill", skillId }] };
      expect(() => advanceSeason(V5, withPoints(V5, 500), learn)).toThrow(WorkshopError);
      expect(advanceSeason(V4, withPoints(V4, 500), learn).learnedSkills).toContain(skillId);
    }
    expect(RULESET_V5.workshop?.retiredSkills).toEqual([
      "cool-head",
      "iron-wings",
      "last-gasp",
      "lead-guard",
      "pack-shadow",
      "scavenger-stride",
      "scavenger-stride-inherited",
      "wind-hover",
      "wind-hover-inherited",
      "clean-start",
    ]);
  });

  it("never gets a retired skill from an event; v4 still does", () => {
    const fx = EventEffects.parse({ learnSkill: "cool-head" });
    const d5 = structuredCopy(withPoints(V5, 0));
    applyEffects(V5, d5, fx);
    expect(d5.learnedSkills).not.toContain("cool-head");
    const d4 = structuredCopy(withPoints(V4, 0));
    applyEffects(V4, d4, fx);
    expect(d4.learnedSkills).toContain("cool-head");
  });

  it("gives no rival a retired skill", () => {
    const retired = RULESET_V5.workshop?.retiredSkills ?? [];
    let rivalsWithSkills = 0;
    for (let i = 0; i < 12; i++) {
      let s = startSeason(V5, `v5-field-${i}`, START);
      while (s.status === "active") {
        const input: RunInput = s.turn % 4 === 3 ? { kind: "rest" } : { kind: "train:agility" };
        const at = goalRaceState(V5, s, input);
        const goal = at && goalForTurn(V5, at);
        if (at && goal) {
          const { entries } = goalRaceSetup(V5, at, goal);
          for (const e of entries) {
            if (e.runnerId === playerEntryInput(at).runnerId) continue;
            const ids = e.skills.map((k) => k.id);
            if (ids.length > 0) rivalsWithSkills++;
            for (const id of retired) expect(ids).not.toContain(id);
          }
        }
        s = advanceSeason(V5, s, input);
      }
    }
    expect(rivalsWithSkills).toBeGreaterThan(30);
  });

  it("has no Némesis: no goal of either difficulty brings the mirror rival (F-5)", () => {
    let goals = 0;
    for (const f of V5.content.falconess.values()) {
      for (const g of [...f.seasonGoals, ...(f.exigenteGoals ?? [])]) {
        goals++;
        expect(mirrorOf(V5, g), `${f.id} T${g.turn}`).toBeUndefined();
      }
    }
    expect(goals).toBeGreaterThan(40);
    // v4 keeps her
    const v4 = [...V4.content.falconess.values()].flatMap((f) => f.exigenteGoals ?? []);
    expect(v4.some((g) => mirrorOf(V4, g) !== undefined)).toBe(true);
  });

  it("runs an Exigente final without the mirror rival", () => {
    const start: RunInput = { ...START, difficulty: "exigente" };
    let s = startSeason(V5, "v5-final", start);
    let finals = 0;
    while (s.status === "active") {
      const input: RunInput = s.turn % 3 === 2 ? { kind: "rest" } : { kind: "train:agility" };
      const at = goalRaceState(V5, s, input);
      const goal = at && goalForTurn(V5, at);
      if (at && goal) {
        finals++;
        const ids = goalRaceSetup(V5, at, goal).entries.map((e) => e.runnerId);
        expect(ids).not.toContain(MIRROR_RUNNER_ID);
      }
      s = advanceSeason(V5, s, input);
    }
    expect(finals).toBeGreaterThan(0);
  });
});
