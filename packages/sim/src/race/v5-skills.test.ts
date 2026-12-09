import { loadSeasonContent } from "@falconess/content";
import {
  type ContentIndex,
  type Position,
  type RunInput,
  type SeasonState,
  Skill,
} from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { RULESET_V4, RULESET_V5, type Ruleset } from "../rulesets/index.js";
import { advanceSeason } from "../season/advance.js";
import type { SimContext } from "../season/context.js";
import { startSeason } from "../season/start.js";
import { skillAvailable, WorkshopError } from "../season/workshop.js";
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

const V5: SimContext = {
  ruleset: RULESET_V5,
  content: withSkills(loadSeasonContent("v5"), TEST_SKILLS),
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
    // crossing is 3600 m (Larga), steps 1600 m (Milla)
    expect(Object.keys(raced(RULESET_V5, V5.content, learned, "crossing", "lead"))).toEqual([
      "test-long-kick",
    ]);
    expect(raced(RULESET_V5, V5.content, learned, "steps", "lead")).toEqual({});
  });

  it("stretches durations with the course length, 2000 m keeping them", () => {
    expect(RULESET_V5.skills?.durationRefM).toBe(2000);
    // clean-start lasts 30 ticks for 2000 m: 54 on 3600 m, 24 on 1600 m
    expect(raced(RULESET_V5, V5.content, ["clean-start"], "crossing", "lead")).toEqual({
      "clean-start": 54,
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
