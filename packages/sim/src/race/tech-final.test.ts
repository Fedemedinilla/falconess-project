import { loadSeasonContent } from "@falconess/content";
import { Rng } from "@falconess/rng";
import type { Position, RaceEntry } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { RULESET_V5, type Ruleset } from "../rulesets/index.js";
import { neutralFixtureEntry } from "./fixtures.js";
import { buildCourseGeometry } from "./geometry.js";
import { buildTables, createRaceArena, drawRaceBlock, ibps } from "./state.js";

/**
 * F-10.P4 (ADR-0029 §P4): in v5 the final cruise of a stalk or a closer carries her technique over
 * the mean of her five stats; the lead and the pack, and every phase before the final, stay as
 * they were.
 */
const content = loadSeasonContent("v5");
const COURSE = content.getCourse("sprint");
const P = RULESET_V5.positions;
const NO_TECH: Ruleset = {
  ...RULESET_V5,
  positions: {
    mixedField: true,
    ...(P?.hold ? { hold: P.hold } : {}),
    ...(P?.pacePm ? { pacePm: P.pacePm } : {}),
  },
};

/** The cruise table of each entry, every runner on the same pre-drawn block. */
function cruise(ruleset: Ruleset, entries: RaceEntry[]) {
  const G = buildCourseGeometry(ruleset, COURSE);
  const A = createRaceArena().reset(entries.length, G);
  drawRaceBlock(ruleset, entries, new Rng("same"), A);
  const block = ruleset.race.rngBlock;
  for (let i = 1; i < entries.length; i++)
    for (let k = 0; k < block; k++) A.U[i * block + k] = A.U[k] ?? 0;
  buildTables(ruleset, entries, G, A);
  const at = (i: number, ph: number, s = 0) => A.tables.vC[ibps(i, 0, ph, s)] ?? 0;
  return Object.assign(at, {
    air: (i: number, ph: number, s = 0) => A.tables.vCAir[ibps(i, 0, ph, s)] ?? 0,
  });
}

const entry = (lane: number, position: Position, level: number, technique: number) =>
  neutralFixtureEntry({
    runnerId: `r${lane}`,
    laneIndex: lane,
    style: "glide",
    position,
    stats: { agility: level, stamina: level, technique, courage: level, intelligence: level },
  });

const POSITIONS: Position[] = ["lead", "pack", "stalk", "closer"];

describe("technique in the final (v5, F-10.P4)", () => {
  it("speeds up a stalk and a closer with technique over her mean, only in the final", () => {
    const entries = POSITIONS.map((p, lane) => entry(lane, p, 600, 800));
    const on = cruise(RULESET_V5, entries);
    const off = cruise(NO_TECH, entries);
    for (let i = 0; i < 4; i++)
      for (const ph of [0, 1]) expect(on(i, ph), `${POSITIONS[i]} phase ${ph}`).toBe(off(i, ph));
    expect(on(0, 2)).toBe(off(0, 2));
    expect(on(1, 2)).toBe(off(1, 2));
    expect(on(2, 2)).toBeGreaterThan(off(2, 2));
    // the closer, whose race is the final, gets more of it than the stalk
    expect(on(3, 2) - off(3, 2)).toBeGreaterThan(on(2, 2) - off(2, 2));
  });

  it("carries the term to her air cruise too", () => {
    const entries = [entry(0, "closer", 600, 800)];
    const on = cruise(RULESET_V5, entries);
    const off = cruise(NO_TECH, entries);
    expect(on.air(0, 1)).toBe(off.air(0, 1));
    expect(on.air(0, 2)).toBeGreaterThan(off.air(0, 2));
  });

  it("stops growing at relMax", () => {
    const gain = (technique: number) => {
      const e = [entry(0, "closer", 300, technique)];
      return cruise(RULESET_V5, e)(0, 2) - cruise(NO_TECH, e)(0, 2);
    };
    // over her mean by 600 and by 960: both past the clamp of 400
    expect(gain(1050)).toBe(gain(1500));
    expect(gain(1050)).toBeGreaterThan(gain(600));
  });

  it("slows a closer whose technique is under her mean", () => {
    const entries = [entry(0, "closer", 600, 400)];
    expect(cruise(RULESET_V5, entries)(0, 2)).toBeLessThan(cruise(NO_TECH, entries)(0, 2));
  });

  it("leaves an even build alike at every level", () => {
    for (const level of [300, 450, 750]) {
      const entries = POSITIONS.map((p, lane) => entry(lane, p, level, level));
      const on = cruise(RULESET_V5, entries);
      const off = cruise(NO_TECH, entries);
      for (let i = 0; i < 4; i++) expect(on(i, 2), `${level} ${POSITIONS[i]}`).toBe(off(i, 2));
    }
  });
});
