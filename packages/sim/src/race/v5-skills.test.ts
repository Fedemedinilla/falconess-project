import { loadRawContent, loadSeasonContent } from "@falconess/content";
import {
  buildContentIndex,
  type ContentIndex,
  EventEffects,
  type Position,
  type RunInput,
  type SeasonState,
  Skill,
} from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { RULESET_V4, RULESET_V5, type Ruleset } from "../rulesets/index.js";
import { WORKSHOP } from "../rulesets/v5/constants.js";
import { advanceSeason } from "../season/advance.js";
import type { Draft, SimContext } from "../season/context.js";
import { applyEffects } from "../season/events.js";
import { startSeason } from "../season/start.js";
import { KIT_OFF, skillAvailable, WorkshopError } from "../season/workshop.js";
import { freezeEntry, freezeSkill, skillsForRace } from "./entry.js";
import { generateField, playerEntryInput } from "./field.js";

/**
 * ADR-0028 §7 (F-7b): the v5 skill conditions. A skill can ask for a running position and a
 * distance, its duration stretches with the course length, and `rulesets` keeps a skill out of the
 * rulesets it does not belong to. v1-v4 never apply any of it.
 */

/** Content with test skills added (none of them is real content). */
function withSkills(base: ContentIndex, raw: readonly unknown[]): ContentIndex {
  const skills = new Map(base.skills);
  for (const r of raw) {
    const s = Skill.parse(r);
    skills.set(s.id, s);
  }
  return {
    ...base,
    skills,
    getSkill(id: string) {
      const s = skills.get(id);
      if (s === undefined) throw new Error(`unknown skill ${id}`);
      return s;
    },
  };
}

const TEST_SKILLS = [
  {
    id: "test-lead-kick",
    version: 1,
    kind: "active",
    cost: 80,
    textKey: "skill.clean-start",
    trigger: { phase: "final", runningPosition: "lead" },
    effect: { speed: 0.6, durationTicks: 40 },
    rulesets: ["v5"],
  },
  {
    id: "test-long-kick",
    version: 1,
    kind: "active",
    cost: 70,
    textKey: "skill.clean-start",
    trigger: { phase: "final", distance: "long" },
    effect: { speed: 0.4, durationTicks: 60 },
    rulesets: ["v5"],
  },
];

const GOLD_SKILLS = [
  {
    id: "test-white",
    version: 1,
    kind: "active",
    cost: 70,
    textKey: "skill.clean-start",
    trigger: { phase: "middle", runningPosition: "closer" },
    effect: { energyRefund: 10 },
    rulesets: ["v5"],
  },
  {
    id: "test-gold",
    version: 1,
    kind: "active",
    cost: 180,
    textKey: "skill.clean-start",
    trigger: { phase: "middle", runningPosition: "closer" },
    effect: { energyRefund: 30 },
    upgradeOf: "test-white",
    rulesets: ["v5"],
  },
];

const V5: SimContext = {
  ruleset: RULESET_V5,
  content: withSkills(loadSeasonContent("v5"), [...TEST_SKILLS, ...GOLD_SKILLS]),
};
const V4: SimContext = {
  ruleset: RULESET_V4,
  content: withSkills(loadSeasonContent("v4"), TEST_SKILLS),
};
const START: Extract<RunInput, { kind: "start" }> = {
  kind: "start",
  falconessId: "peregrina",
  hangar: ["shiden", "mule", "kite", "falke"],
  parents: [],
};

/** The skill ids and durations she races with on `courseId`. */
function raced(
  ruleset: Ruleset,
  content: ContentIndex,
  learned: readonly string[],
  courseId: string,
  position: Position,
): Record<string, number> {
  const ctx = ruleset === RULESET_V5 ? V5 : V4;
  const state: SeasonState = {
    ...startSeason(ctx, "v5-skills", START),
    learnedSkills: [...learned],
  };
  const entry = freezeEntry(
    ruleset,
    content,
    playerEntryInput(state, position),
    content.getCourse(courseId),
    0,
  );
  return Object.fromEntries(entry.skills.map((s) => [s.id, s.effect.durationTicks]));
}

describe("v5 skill conditions (ADR-0028 §7)", () => {
  it("lets a running-position skill in only in that position", () => {
    const learned = ["test-lead-kick"];
    expect(Object.keys(raced(RULESET_V5, V5.content, learned, "steps", "lead"))).toEqual([
      "test-lead-kick",
    ]);
    expect(raced(RULESET_V5, V5.content, learned, "steps", "closer")).toEqual({});
  });

  it("lets a distance skill in only on a course of that distance", () => {
    const learned = ["test-long-kick"];
    // crossing is 3000 m in the v5 (Larga, ADR-0032 §5), steps 1600 m (Milla)
    expect(Object.keys(raced(RULESET_V5, V5.content, learned, "crossing", "lead"))).toEqual([
      "test-long-kick",
    ]);
    expect(raced(RULESET_V5, V5.content, learned, "steps", "lead")).toEqual({});
  });

  it("stretches durations with the course length, 2000 m keeping them", () => {
    expect(RULESET_V5.skills?.durationRefM).toBe(2000);
    // clean-start lasts 30 ticks for 2000 m: 45 on the v5's 3000 m crossing, 24 on 1600 m
    expect(raced(RULESET_V5, V5.content, ["clean-start"], "crossing", "lead")).toEqual({
      "clean-start": 45,
    });
    expect(raced(RULESET_V5, V5.content, ["clean-start"], "steps", "lead")).toEqual({
      "clean-start": 24,
    });
  });

  it("throws on a stretched duration over 600 ticks, never clamps it", () => {
    const longTide = freezeSkill(V5.content, "long-tide");
    expect(
      skillsForRace(RULESET_V5, V5.content, [longTide], "lead", 3_600_000)[0]?.effect.durationTicks,
    ).toBe(540);
    expect(() => skillsForRace(RULESET_V5, V5.content, [longTide], "lead", 4_200_000)).toThrow(
      /over 600/,
    );
  });

  it("changes nothing in v4: no conditions, no stretch", () => {
    const frozen = [
      freezeSkill(V4.content, "test-lead-kick"),
      freezeSkill(V4.content, "clean-start"),
    ];
    expect(skillsForRace(RULESET_V4, V4.content, frozen, "closer", 3_600_000)).toEqual(frozen);
    expect(raced(RULESET_V4, V4.content, ["clean-start"], "crossing", "lead")).toEqual({
      "clean-start": 30,
    });
  });

  it("keeps a skill out of the rulesets its `rulesets` leave out", () => {
    expect(skillAvailable(V5, "test-lead-kick")).toBe(true);
    expect(skillAvailable(V4, "test-lead-kick")).toBe(false);
    expect(skillAvailable(V4, "clean-start")).toBe(true);
    const learn: RunInput = {
      kind: "workshop:visit",
      ops: [{ op: "learn-skill", skillId: "test-lead-kick" }],
    };
    const v4 = { ...startSeason(V4, "v5-skills", START), skillPoints: 500 };
    expect(() => advanceSeason(V4, v4, learn)).toThrow(WorkshopError);
    const v5 = { ...startSeason(V5, "v5-skills", START), skillPoints: 500 };
    expect(advanceSeason(V5, v5, learn).learnedSkills).toContain("test-lead-kick");
  });

  it("never draws a skill of another ruleset for a rival", () => {
    const state = startSeason(V4, "v5-skills", START);
    const course = V4.content.getCourse("crossing");
    let drawn = 0;
    for (let i = 0; i < 40; i++) {
      const entries = generateField(RULESET_V4, V4.content, {
        course,
        turn: 47,
        raceSeed: `v5-skills/${i}`,
        player: playerEntryInput(state),
      });
      for (const e of entries) {
        const ids = e.skills.map((s) => s.id);
        drawn += ids.length;
        expect(ids).not.toContain("test-lead-kick");
        expect(ids).not.toContain("test-long-kick");
      }
    }
    expect(drawn).toBeGreaterThan(0);
  });
});

describe("a gold over its white (ADR-0028 §7, F-7b.2)", () => {
  const learn = (...ids: string[]): RunInput => ({
    kind: "workshop:visit",
    ops: ids.map((skillId) => ({ op: "learn-skill" as const, skillId })),
  });
  // §7 alone: the kit's hint rule (§8, on since F-8c) would lock a gold outside her kit
  const OPEN: SimContext = {
    ...V5,
    ruleset: { ...RULESET_V5, workshop: { ...WORKSHOP, kit: KIT_OFF } },
  };
  const fresh = (points: number, learned: string[] = []): SeasonState => ({
    ...startSeason(V5, "v5-gold", START),
    skillPoints: points,
    learnedSkills: learned,
  });

  it("is never learned without its white", () => {
    expect(() => advanceSeason(OPEN, fresh(500), learn("test-gold"))).toThrow(
      /learn test-white first/,
    );
  });

  it("takes its white's place: same slot, same count, its own price", () => {
    const s = advanceSeason(
      OPEN,
      fresh(500, ["stoop-strike", "test-white", "clean-start"]),
      learn("test-gold"),
    );
    expect(s.learnedSkills).toEqual(["stoop-strike", "test-gold", "clean-start"]);
    expect(s.skillPoints).toBe(500 - 180);
  });

  it("is learned over a full kit, and the white never comes back", () => {
    const full = [
      "stoop-strike",
      "test-white",
      "clean-start",
      "corner-carver",
      "hill-lungs",
      "water-skimmer",
    ];
    expect(full.length).toBe(RULESET_V5.season.maxLearnedSkills);
    const s = advanceSeason(OPEN, fresh(500, full), learn("test-gold"));
    expect(s.learnedSkills).toHaveLength(6);
    expect(() => advanceSeason(OPEN, s, learn("test-white"))).toThrow(/already upgraded/);
  });

  it("comes from an event only over its white", () => {
    const fx = EventEffects.parse({ learnSkill: "test-gold" });
    const without: Draft = JSON.parse(JSON.stringify(fresh(0)));
    applyEffects(V5, without, fx);
    expect(without.learnedSkills).not.toContain("test-gold");
    const over: Draft = JSON.parse(JSON.stringify(fresh(0, ["stoop-strike", "test-white"])));
    applyEffects(V5, over, fx);
    expect(over.learnedSkills).toEqual(["stoop-strike", "test-gold"]);
  });

  it("never gives a rival both the white and its gold, and moves no draw", () => {
    const POOL_V5 = { ...RULESET_V5, field: { ...RULESET_V5.field, rivalKit: false } };
    // a pair with no condition, so what is drawn is what races
    const pair = GOLD_SKILLS.map((k) => ({ ...k, trigger: { phase: "middle" } }));
    const withPair = withSkills(loadSeasonContent("v5"), pair);
    const whiteOnly = withSkills(loadSeasonContent("v5"), [
      pair[0],
      { ...pair[1], upgradeOf: undefined, id: "test-gold" },
    ]);
    const state = startSeason(V5, "v5-gold", START);
    const course = withPair.getCourse("crossing");
    let both = 0;
    for (let i = 0; i < 300; i++) {
      const args = { course, turn: 47, raceSeed: `v5-gold/${i}`, player: playerEntryInput(state) };
      // the whole-pool draw of §7: with the rivals' kit (§10) a rival never draws a gold
      const a = generateField(POOL_V5, withPair, args);
      const b = generateField(POOL_V5, whiteOnly, args);
      a.forEach((e, k) => {
        const ids = e.skills.map((x) => x.id);
        const plain = (b[k]?.skills ?? []).map((x) => x.id);
        expect(ids.includes("test-white") && ids.includes("test-gold")).toBe(false);
        if (plain.includes("test-white") && plain.includes("test-gold")) {
          both++;
          // same draw, the white gives its place to the gold
          expect(ids).toEqual(plain.filter((id) => id !== "test-white"));
        } else expect(ids).toEqual(plain);
        expect({ ...e, skills: [] }).toEqual({ ...b[k], skills: [] });
      });
    }
    expect(both).toBeGreaterThan(0);
  });

  it("must keep its white's trigger, in the content check", () => {
    const raw = loadRawContent();
    const bad = { ...GOLD_SKILLS[1], trigger: { phase: "final" } };
    expect(() =>
      buildContentIndex({ ...raw, skills: [...raw.skills, GOLD_SKILLS[0], bad] }),
    ).toThrow(/under another trigger/);
    expect(() =>
      buildContentIndex({ ...raw, skills: [...raw.skills, ...GOLD_SKILLS] }),
    ).not.toThrow();
  });
});
