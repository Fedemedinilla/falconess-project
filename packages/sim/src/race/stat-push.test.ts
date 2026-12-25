import { loadSeasonContent } from "@falconess/content";
import { Rng } from "@falconess/rng";
import type { Position, RaceEntry, RaceEvent, RaceStats } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { getRuleset, type PositionKnobs, RULESET_V5, type Ruleset } from "../rulesets/index.js";
import { simulateRace } from "./engine.js";
import { neutralFixtureEntry } from "./fixtures.js";
import { buildCourseGeometry } from "./geometry.js";
import { buildTables, createRaceArena, drawRaceBlock, ibps } from "./state.js";

/**
 * ADR-0044: courage over her mean pushes the final cruise and intelligence over her mean the
 * middle one; under her mean neither takes anything away. v1-v4 do not have the knobs.
 */
const content = loadSeasonContent("v5");
const COURSE = content.getCourse("sprint");
const V5 = RULESET_V5.positions;
if (V5 === undefined) throw new Error("v5 has position knobs");
/** The v5 without either push, whatever numbers it has. */
const { courageFinal: _c, intelMiddle: _i, ...P } = V5;
const OFF: Ruleset = { ...RULESET_V5, positions: P };
const withPush = (knobs: Partial<PositionKnobs>): Ruleset => ({
  ...RULESET_V5,
  positions: { ...P, ...knobs },
});
const COURAGE = { courageFinal: { pm: [300, 300, 300, 300], overMax: 400 } } as const;
const INTEL = { intelMiddle: { pm: [150, 150, 150, 150], overMax: 400 } } as const;
const BOTH = withPush({ ...COURAGE, ...INTEL });

/** The cruise tables of the entries, every runner on the same pre-drawn block. */
function cruise(ruleset: Ruleset, entries: RaceEntry[]) {
  const G = buildCourseGeometry(ruleset, COURSE);
  const A = createRaceArena().reset(entries.length, G);
  drawRaceBlock(ruleset, entries, new Rng("same"), A);
  const block = ruleset.race.rngBlock;
  for (let i = 1; i < entries.length; i++)
    for (let k = 0; k < block; k++) A.U[i * block + k] = A.U[k] ?? 0;
  buildTables(ruleset, entries, G, A);
  const at = (table: Int32Array) => (i: number, ph: number) => table[ibps(i, 0, ph, 0)] ?? 0;
  return { ground: at(A.tables.vC), air: at(A.tables.vCAir), spent: at(A.tables.vMin) };
}

const POSITIONS: Position[] = ["lead", "pack", "stalk", "closer"];
const entry = (lane: number, position: Position, level: number, own: Partial<RaceStats> = {}) =>
  neutralFixtureEntry({
    runnerId: `r${lane}`,
    laneIndex: lane,
    style: "glide",
    position,
    stats: {
      agility: level,
      stamina: level,
      technique: level,
      courage: level,
      intelligence: level,
      ...own,
    },
  });
const field = (level: number, own: Partial<RaceStats> = {}) =>
  POSITIONS.map((p, lane) => entry(lane, p, level, own));

describe("courage and intelligence push over her mean (ADR-0044)", () => {
  it("courage speeds up every position in the final only, on the ground and in the air", () => {
    const on = cruise(withPush(COURAGE), field(450, { courage: 650 }));
    const off = cruise(OFF, field(450, { courage: 650 }));
    for (let i = 0; i < 4; i++) {
      for (const ph of [0, 1]) {
        expect(on.ground(i, ph)).toBe(off.ground(i, ph));
        expect(on.air(i, ph)).toBe(off.air(i, ph));
      }
      expect(on.ground(i, 2)).toBeGreaterThan(off.ground(i, 2));
      expect(on.air(i, 2)).toBeGreaterThan(off.air(i, 2));
      // spent, she runs her exhausted speed: the push does not reach it
      expect(on.spent(i, 2)).toBe(off.spent(i, 2));
    }
  });

  it("intelligence speeds up every position in the middle only", () => {
    const on = cruise(withPush(INTEL), field(450, { intelligence: 650 }));
    const off = cruise(OFF, field(450, { intelligence: 650 }));
    for (let i = 0; i < 4; i++) {
      for (const ph of [0, 2]) expect(on.ground(i, ph)).toBe(off.ground(i, ph));
      expect(on.ground(i, 1)).toBeGreaterThan(off.ground(i, 1));
      expect(on.air(i, 1)).toBeGreaterThan(off.air(i, 1));
    }
  });

  it("a low or an even stat takes nothing away", () => {
    for (const own of [{}, { courage: 250 }, { intelligence: 250 }]) {
      const on = cruise(BOTH, field(450, own));
      const off = cruise(OFF, field(450, own));
      const low = own as Partial<RaceStats>;
      for (let i = 0; i < 4; i++)
        for (const ph of [0, 1, 2]) {
          // the other of the two sits over her mean when one is low, so only it may move
          const other = low.courage !== undefined ? 1 : low.intelligence !== undefined ? 2 : -1;
          if (ph === other) expect(on.ground(i, ph)).toBeGreaterThanOrEqual(off.ground(i, ph));
          else {
            expect(on.ground(i, ph)).toBe(off.ground(i, ph));
            expect(on.air(i, ph)).toBe(off.air(i, ph));
          }
        }
    }
  });

  it("stops growing at overMax", () => {
    const gain = (courage: number) => {
      const e = [entry(0, "pack", 300, { courage })];
      return cruise(withPush(COURAGE), e).ground(0, 2) - cruise(OFF, e).ground(0, 2);
    };
    // over her mean by 400 (the cap), 600 and 200
    expect(gain(1050)).toBe(gain(800));
    expect(gain(800)).toBeGreaterThan(gain(550));
  });

  it("adds to the technique of a closer's final instead of replacing it", () => {
    const e = [entry(0, "closer", 300, { technique: 500, courage: 500 })];
    const { techFinal: _t, ...bare } = P;
    const v = (positions: PositionKnobs) => cruise({ ...RULESET_V5, positions }, e).ground(0, 2);
    expect(v({ ...P, ...COURAGE })).toBeGreaterThan(v(P));
    expect(v({ ...P, ...COURAGE })).toBeGreaterThan(v({ ...bare, ...COURAGE }));
  });
});

type StatPush = Extract<RaceEvent, { kind: "statPush" }>;
const pushes = (events: readonly RaceEvent[] | undefined): StatPush[] =>
  (events ?? []).filter((e): e is StatPush => e.kind === "statPush");

describe("statPush: the log of the push", () => {
  const entries = [
    entry(0, "lead", 450, { courage: 650 }),
    entry(1, "pack", 450, { intelligence: 650 }),
    entry(2, "stalk", 450),
    entry(3, "closer", 450, { courage: 650, intelligence: 650 }),
  ];

  it("logs one per runner and stat that pushes, when her phase starts, with its ‰", () => {
    const log = simulateRace(BOTH, entries, COURSE, "push/1");
    const got = pushes(log.events).map((e) => [e.lane, e.stat, e.pushPm]);
    // over their means: 160, 160 and 120 each
    expect(got.sort()).toEqual([
      [0, "courage", 48],
      [1, "intelligence", 24],
      [3, "courage", 36],
      [3, "intelligence", 18],
    ]);
    for (const e of pushes(log.events)) {
      const start = e.stat === "courage" ? log.geometry.finalStartMm : log.geometry.startEndMm;
      expect(e.posMm).toBeGreaterThanOrEqual(start);
      // the first tick past the mark: under two metres at any speed of the game
      expect(e.posMm - start).toBeLessThan(2_000);
    }
  });

  it("knobs at zero run the race without them byte for byte", () => {
    const zero = { pm: [0, 0, 0, 0], overMax: 400 } as const;
    const off = simulateRace(OFF, entries, COURSE, "push/1");
    const on = simulateRace(
      withPush({ courageFinal: zero, intelMiddle: zero }),
      entries,
      COURSE,
      "push/1",
    );
    expect(JSON.stringify(on)).toBe(JSON.stringify(off));
  });

  it("v1-v4 have no knobs, and without them no race logs it", () => {
    for (const v of ["v1", "v2", "v3", "v4"]) expect(getRuleset(v).positions, v).toBeUndefined();
    expect(pushes(simulateRace(OFF, entries, COURSE, "push/1").events)).toEqual([]);
  });
});
