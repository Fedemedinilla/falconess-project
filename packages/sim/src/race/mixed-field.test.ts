import { loadSeasonContent } from "@falconess/content";
import {
  DEFAULT_POSITION,
  type EntryInput,
  POSITIONS,
  type Position,
  type RaceEntry,
  type SeasonGoal,
} from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { RULESET_V4, RULESET_V5 } from "../rulesets/index.js";
import type { SimContext } from "../season/context.js";
import { startSeason } from "../season/start.js";
import { generateField, goalRaceSetup, MIRROR_RUNNER_ID, PLAYER_RUNNER_ID } from "./field.js";

/** F-10.P1 (ADR-0029): a v5 goal field runs two of each position, the player included. */
const V5: SimContext = { ruleset: RULESET_V5, content: loadSeasonContent("v5") };
const V4: SimContext = { ruleset: RULESET_V4, content: loadSeasonContent("v4") };
const SEEDS = Array.from({ length: 40 }, (_, i) => `mixed-${i}`);

function player(ctx: SimContext, frameId: string, position?: Position): EntryInput {
  const f = ctx.content.getFalconess("peregrina");
  return {
    runnerId: PLAYER_RUNNER_ID,
    kind: "player",
    falconessId: f.id,
    baseStats: { agility: 500, stamina: 500, technique: 500, courage: 500, intelligence: 500 },
    mood: 0,
    positionAptitude: f.positionAptitude,
    frameId,
    parts: [],
    quirks: [],
    learnedSkills: [],
    durability: null,
    ...(position === undefined ? {} : { position }),
  };
}

function countByPosition(entries: readonly RaceEntry[]): Record<Position, number> {
  const out: Record<Position, number> = { lead: 0, pack: 0, stalk: 0, closer: 0 };
  for (const e of entries) out[e.position] += 1;
  return out;
}

function field(ctx: SimContext, seed: string, input: EntryInput, courseId = "sprint") {
  return generateField(ctx.ruleset, ctx.content, {
    course: ctx.content.getCourse(courseId),
    turn: 24,
    raceSeed: seed,
    player: input,
  });
}

describe("mixed field (v5, F-10.P1)", () => {
  it("runs two of each position in a field of 8, whatever the player's position", () => {
    for (const position of POSITIONS)
      for (const seed of SEEDS) {
        const entries = field(V5, seed, player(V5, "peregrina-signature", position));
        expect(entries).toHaveLength(8);
        expect(countByPosition(entries), `${position} ${seed}`).toEqual({
          lead: 2,
          pack: 2,
          stalk: 2,
          closer: 2,
        });
      }
  });

  it("gives every rival generic wings of the style of her position, with A there", () => {
    for (const seed of SEEDS)
      for (const e of field(V5, seed, player(V5, "caracara-signature"))) {
        if (e.kind !== "rival") continue;
        const frame = V5.content.getFrame(e.frameId);
        expect(frame.signatureOf).toBeUndefined();
        expect(DEFAULT_POSITION[frame.style]).toBe(e.position);
        expect(e.positionAptitude).toBe("A");
      }
  });

  it("shuffles the positions by seed and never moves the player's lane draw", () => {
    const orders = new Set(
      SEEDS.map((seed) =>
        field(V5, seed, player(V5, "peregrina-signature"))
          .map((e) => e.position)
          .join(","),
      ),
    );
    expect(orders.size).toBeGreaterThan(10);
    for (const seed of SEEDS) {
      const lane = (ctx: SimContext) =>
        field(ctx, seed, player(ctx, "peregrina-signature")).find((e) => e.kind === "player")
          ?.laneIndex;
      expect(lane(V5)).toBe(lane(V4));
    }
  });

  it("counts a named rival in her own position", () => {
    const s0 = startSeason(V5, "mixed-named", {
      kind: "start",
      falconessId: "peregrina",
      hangar: ["peregrina-signature"],
      parents: [],
    });
    const goal: SeasonGoal = {
      turn: 24,
      courseId: "sprint",
      minPlace: 3,
      namedRival: {
        id: "milana",
        floorPm: 1050,
        excessPm: 800,
        sharesPm: [250, 340, 130, 110, 170],
        position: "stalk",
        distanceLetter: "A",
        skills: [],
      },
    };
    for (const pos of POSITIONS) {
      const { entries } = goalRaceSetup(V5, { ...s0, turn: 24 }, goal, pos);
      expect(entries.find((e) => e.runnerId === "named-milana")?.position).toBe("stalk");
      expect(countByPosition(entries), pos).toEqual({ lead: 2, pack: 2, stalk: 2, closer: 2 });
    }
  });

  it("counts the mirror in the player's position, next to a named rival", () => {
    const s0 = startSeason(V5, "mixed-mirror", {
      kind: "start",
      falconessId: "peregrina",
      hangar: ["peregrina-signature"],
      parents: [],
    });
    const goal: SeasonGoal = {
      turn: 24,
      courseId: "sprint",
      minPlace: 3,
      mirrorRival: true,
      namedRival: {
        id: "milana",
        floorPm: 1050,
        excessPm: 800,
        sharesPm: [250, 340, 130, 110, 170],
        position: "closer",
        distanceLetter: "A",
        skills: [],
      },
    };
    for (const pos of POSITIONS) {
      const { entries } = goalRaceSetup(V5, { ...s0, turn: 24 }, goal, pos);
      expect(entries.find((e) => e.runnerId === MIRROR_RUNNER_ID)?.position).toBe(pos);
      expect(entries.find((e) => e.runnerId === "named-milana")?.position).toBe("closer");
      const c = countByPosition(entries);
      // three fixed closers (player, mirror, named): the five others share the six slots left
      if (pos === "closer") {
        expect(c.closer).toBe(3);
        expect(c.lead + c.pack + c.stalk).toBe(5);
        for (const k of [c.lead, c.pack, c.stalk]) expect([1, 2]).toContain(k);
      } else expect(c, pos).toEqual({ lead: 2, pack: 2, stalk: 2, closer: 2 });
    }
  });

  it("leaves v4 as it was: the rivals run on their PW class, in their wings' position", () => {
    let mono = 0;
    for (const seed of SEEDS) {
      const c = countByPosition(field(V4, seed, player(V4, "peregrina-signature")));
      if (c.closer >= 7) mono += 1;
    }
    expect(mono).toBe(SEEDS.length);
  });
});
