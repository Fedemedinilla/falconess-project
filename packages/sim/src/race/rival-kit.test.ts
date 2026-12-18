import { loadSeasonContent } from "@falconess/content";
import type { EntryInput, RaceEntry } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { RULESET_V4, RULESET_V5, type Ruleset } from "../rulesets/index.js";
import type { SimContext } from "../season/context.js";
import { generateField, PLAYER_RUNNER_ID } from "./field.js";

/**
 * F-10.5 (ADR-0028 §10, owner 2026-12-18 «sin doradas, como la jugadora»): a v5 rival draws her
 * skills only among the whites and generics that can fire for her race position and the course's
 * distance, and never a gold (a gold needs a hint, and she has none).
 */
const content5 = loadSeasonContent("v5");
const V5: SimContext = { ruleset: RULESET_V5, content: content5 };
const KIT_OFF_V5: Ruleset = {
  ...RULESET_V5,
  field: { ...RULESET_V5.field, rivalKit: false },
};
const V4: SimContext = { ruleset: RULESET_V4, content: loadSeasonContent("v4") };
const SEEDS = Array.from({ length: 30 }, (_, i) => `rival-kit-${i}`);

function player(ctx: SimContext): EntryInput {
  const f = ctx.content.getFalconess("peregrina");
  return {
    runnerId: PLAYER_RUNNER_ID,
    kind: "player",
    falconessId: f.id,
    baseStats: { agility: 500, stamina: 500, technique: 500, courage: 500, intelligence: 500 },
    mood: 0,
    positionAptitude: f.positionAptitude,
    frameId: "peregrina-signature",
    parts: [],
    quirks: [],
    learnedSkills: [],
    durability: null,
  };
}

function field(ruleset: Ruleset, ctx: SimContext, seed: string, courseId: string, turn = 46) {
  return generateField(ruleset, ctx.content, {
    course: ctx.content.getCourse(courseId),
    turn,
    raceSeed: seed,
    player: player(ctx),
  });
}

const rivals = (entries: readonly RaceEntry[]) => entries.filter((e) => e.kind === "rival");
const courses = [...content5.courses.keys()].sort();

describe("the rivals' kit (v5, F-10.5)", () => {
  it("every skill a rival draws enters her race: min(3, turn / 12) of them, and no gold", () => {
    for (const courseId of courses)
      for (const seed of SEEDS)
        for (const r of rivals(field(RULESET_V5, V5, seed, courseId))) {
          expect(r.skills, `${courseId} ${seed} ${r.runnerId}`).toHaveLength(3);
          for (const s of r.skills) expect(content5.getSkill(s.id).upgradeOf).toBeUndefined();
        }
  });

  it("scales with the week like before: none before week 12, one from 12, two from 24", () => {
    for (const [turn, count] of [
      [6, 0],
      [12, 1],
      [30, 2],
    ] as const)
      for (const r of rivals(field(RULESET_V5, V5, "weeks", courses[0] ?? "", turn)))
        expect(r.skills, `week ${turn}`).toHaveLength(count);
  });

  it("moves no other draw of the field: lanes, frames and stats as with the kit off", () => {
    const strip = (es: readonly RaceEntry[]) => es.map(({ skills: _s, ...rest }) => rest);
    for (const courseId of courses)
      for (const seed of SEEDS.slice(0, 10))
        expect(strip(field(RULESET_V5, V5, seed, courseId))).toEqual(
          strip(field(KIT_OFF_V5, V5, seed, courseId)),
        );
  });

  it("with the kit off a v5 rival still draws from the whole pool (some skills stay out)", () => {
    let dropped = 0;
    for (const courseId of courses)
      for (const seed of SEEDS)
        for (const r of rivals(field(KIT_OFF_V5, V5, seed, courseId)))
          dropped += 3 - r.skills.length;
    expect(dropped).toBeGreaterThan(0);
  });

  it("v4 has no kit knob: its field is the one it always drew", () => {
    expect(RULESET_V4.field.rivalKit).toBeUndefined();
    const course = [...V4.content.courses.keys()].sort()[0] ?? "";
    const a = field(RULESET_V4, V4, "v4", course);
    expect(a).toEqual(field(RULESET_V4, V4, "v4", course));
  });
});
