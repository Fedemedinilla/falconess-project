import { loadSeasonContent } from "@falconess/content";
import { Rng } from "@falconess/rng";
import type { Position, RaceEntry } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { RULESET_V5, type Ruleset } from "../rulesets/index.js";
import { neutralFixtureEntry } from "./fixtures.js";
import { buildCourseGeometry } from "./geometry.js";
import { buildTables, createRaceArena, drawRaceBlock, ibps } from "./state.js";

/**
 * F-10.P3 (ADR-0029 §P3): in v5 the cruise of each phase carries her position's pace, and before
 * the final it reads the reference agility instead of her own.
 */
const content = loadSeasonContent("v5");
const COURSE = content.getCourse("sprint");
const P2_ONLY: Ruleset = {
  ...RULESET_V5,
  positions: {
    mixedField: true,
    ...(RULESET_V5.positions?.hold ? { hold: RULESET_V5.positions.hold } : {}),
  },
};
const stats = (agility: number) => ({
  agility,
  stamina: 600,
  technique: 600,
  courage: 600,
  intelligence: 600,
});

/** The cruise table of each entry, every runner on the same pre-drawn block. */
function cruise(ruleset: Ruleset, entries: RaceEntry[]) {
  const G = buildCourseGeometry(ruleset, COURSE);
  const A = createRaceArena().reset(entries.length, G);
  drawRaceBlock(ruleset, entries, new Rng("same"), A);
  const block = ruleset.race.rngBlock;
  for (let i = 1; i < entries.length; i++)
    for (let k = 0; k < block; k++) A.U[i * block + k] = A.U[k] ?? 0;
  buildTables(ruleset, entries, G, A);
  return (i: number, ph: number) => A.tables.vC[ibps(i, 0, ph, 0)] ?? 0;
}

const entry = (lane: number, position: Position, agility: number) =>
  neutralFixtureEntry({
    runnerId: `r${lane}`,
    laneIndex: lane,
    style: "glide",
    position,
    stats: stats(agility),
  });

describe("pace by phase and reference agility (v5, F-10.P3)", () => {
  it("runs the start and the middle on the reference agility, the final on her own", () => {
    const entries = [entry(0, "pack", 400), entry(1, "pack", 800)];
    const on = cruise(RULESET_V5, entries);
    const off = cruise(P2_ONLY, entries);
    for (const ph of [0, 1]) {
      expect(on(0, ph), `phase ${ph}`).toBe(on(1, ph));
      expect(off(0, ph)).toBeLessThan(off(1, ph));
    }
    expect(on(0, 2)).toBeLessThan(on(1, 2));
  });

  it("gives each position its pace per phase: the closer saves at the start and goes in the final", () => {
    const positions: Position[] = ["lead", "pack", "stalk", "closer"];
    const entries = positions.map((p, lane) => entry(lane, p, 600));
    const on = cruise(RULESET_V5, entries);
    const ratio = (i: number, ph: number) => (1000 * on(i, ph)) / (on(0, 0) || 1);
    // the start: the lead fastest, the closer slowest
    expect(ratio(0, 0)).toBeGreaterThan(ratio(3, 0));
    expect(ratio(1, 0)).toBeGreaterThan(ratio(2, 0));
    expect(ratio(2, 0)).toBeGreaterThan(ratio(3, 0));
    // the final: the closer fastest, the lead slowest
    expect(on(3, 2)).toBeGreaterThan(on(0, 2));
  });
});
