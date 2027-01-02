import { loadContent } from "@falconess/content";
import type { RaceEvent, RaceLog } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import {
  GLOW_ROWS,
  glowingAt,
  SKILL_STOP,
  type SkillMoment,
  skillMoments,
  skillTier,
  stopBetween,
  stopFor,
} from "./flight-skill.js";

const content = loadContent();

function skillEvent(tick: number, lane: number, skillId: string, heldTicks?: number): RaceEvent {
  return {
    kind: "skill",
    tick,
    lane,
    posMm: tick * 1000,
    skillId,
    p: 500,
    u: 100,
    activation: 0,
    ...(heldTicks === undefined ? {} : { heldTicks }),
  };
}

/** Only the field `skillMoments` reads. */
function logOf(events: RaceEvent[]): RaceLog {
  return { events } as Pick<RaceLog, "events"> as RaceLog;
}

describe("skillTier (F-7d): how a skill shows, from content", () => {
  it("a unique, its inherited version, a gold and a white", () => {
    expect(skillTier(content, "stoop-strike")).toBe("unique");
    expect(skillTier(content, "stoop-strike-inherited")).toBe("inherited");
    expect(skillTier(content, "clean-start-gold")).toBe("gold");
    expect(skillTier(content, "clean-start")).toBe("white");
  });

  it("an id content does not know shows as a white", () => {
    expect(skillTier(content, "no-such-skill")).toBe("white");
  });

  it("every gold in content upgrades a white; no unique is a gold", () => {
    for (const s of content.skills.values()) {
      const tier = skillTier(content, s.id);
      if (s.upgradeOf !== undefined) expect(tier).toBe("gold");
      if (s.uniqueTo !== undefined) expect(["unique", "inherited"]).toContain(tier);
    }
  });
});

describe("skillMoments (F-7d): every activation in the log", () => {
  const tierOf = (id: string) => skillTier(content, id);

  it("reads only `skill` events, in row then lane order, with their tier", () => {
    const log = logOf([
      skillEvent(40, 3, "clean-start"),
      { kind: "skillMiss", tick: 10, lane: 0, posMm: 0, skillId: "clean-start", p: 1, u: 2 },
      skillEvent(20, 5, "stoop-strike"),
      skillEvent(20, 1, "clean-start-gold"),
    ]);
    expect(skillMoments(log, tierOf)).toEqual([
      { tick: 20, fired: 20, lane: 1, skillId: "clean-start-gold", tier: "gold" },
      { tick: 20, fired: 20, lane: 5, skillId: "stoop-strike", tier: "unique" },
      { tick: 40, fired: 40, lane: 3, skillId: "clean-start", tier: "white" },
    ]);
  });

  it("a skill held in the air shows when it is released", () => {
    const [m] = skillMoments(logOf([skillEvent(30, 0, "clean-start", 7)]), tierOf);
    expect(m).toMatchObject({ tick: 37, fired: 30 });
  });

  it("a log without events has none", () => {
    expect(skillMoments({} as RaceLog, tierOf)).toEqual([]);
  });
});

describe("the stop (F-7d)", () => {
  const m = (tick: number, lane: number, tier: SkillMoment["tier"]): SkillMoment => ({
    tick,
    fired: tick,
    lane,
    skillId: tier,
    tier,
  });

  it("normal pace: 0,6 s for white, gold and inherited, 1 s for her unique", () => {
    expect(SKILL_STOP).toEqual({ skill: 0.6, unique: 1 });
    expect(stopFor(m(0, 0, "white"), SKILL_STOP)).toBe(0.6);
    expect(stopFor(m(0, 0, "gold"), SKILL_STOP)).toBe(0.6);
    expect(stopFor(m(0, 0, "inherited"), SKILL_STOP)).toBe(0.6);
    expect(stopFor(m(0, 0, "unique"), SKILL_STOP)).toBe(1);
  });

  it("stops only on the given lane, inside (from, to]", () => {
    const ms = [m(10, 2, "white"), m(12, 0, "white"), m(20, 0, "gold")];
    expect(stopBetween(ms, 0, 0, 11, SKILL_STOP)).toBeNull();
    expect(stopBetween(ms, 0, 11, 12, SKILL_STOP)).toEqual(ms[1]);
    expect(stopBetween(ms, 0, 12, 19, SKILL_STOP)).toBeNull();
    expect(stopBetween(ms, 2, 9.5, 10, SKILL_STOP)).toEqual(ms[0]);
  });

  it("two in the same step: the longest stop, the earliest on a tie", () => {
    const ms = [m(10, 0, "white"), m(11, 0, "unique"), m(12, 0, "gold")];
    expect(stopBetween(ms, 0, 9, 12, SKILL_STOP)?.tier).toBe("unique");
    expect(stopBetween([ms[0] as SkillMoment, ms[2] as SkillMoment], 0, 9, 12, SKILL_STOP)).toEqual(
      ms[0],
    );
  });
});

describe("glowingAt (F-7d): every runner glows, the player and the rivals", () => {
  it(`a moment glows ${GLOW_ROWS} rows from its own; the latest per lane`, () => {
    const a: SkillMoment = { tick: 10, fired: 10, lane: 0, skillId: "a", tier: "white" };
    const b: SkillMoment = { tick: 14, fired: 14, lane: 0, skillId: "b", tier: "gold" };
    const c: SkillMoment = { tick: 10, fired: 10, lane: 4, skillId: "c", tier: "unique" };
    expect(glowingAt([a, b, c], 9).size).toBe(0);
    expect(glowingAt([a, b, c], 10).get(0)).toEqual(a);
    expect(glowingAt([a, b, c], 15).get(0)).toEqual(b);
    expect(glowingAt([a, b, c], 10 + GLOW_ROWS).has(4)).toBe(false);
  });
});
