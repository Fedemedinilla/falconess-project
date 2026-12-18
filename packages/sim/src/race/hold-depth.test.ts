import { loadSeasonContent } from "@falconess/content";
import { courseLength, type EntryInput, type RaceEntry, type RaceLog } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { RULESET_V5, type Ruleset } from "../rulesets/index.js";
import { simulateRace } from "./engine.js";
import { freezeEntry } from "./entry.js";

/**
 * F-10.P5 (ADR-0029 §P5): the further ahead of her window, the harder she holds back. A closer
 * much stronger than the field (the owner's level) used to lead the middle anyway at the flat
 * 91,5 % of P2.
 */
const content = loadSeasonContent("v5");
const H = RULESET_V5.positions?.hold;
if (H === undefined) throw new Error("v5 has no hold");
/** P2's flat hold: 915 ‰ wherever she is ahead. */
const FLAT: Ruleset = {
  ...RULESET_V5,
  positions: {
    ...RULESET_V5.positions,
    mixedField: true,
    hold: { cruisePm: 915, hpPm: H.hpPm, windowLoPm: H.windowLoPm },
  },
};
const COURSE = content.getCourse("sprint");
const SEEDS = Array.from({ length: 24 }, (_, i) => `depth-${i}`);
const EVEN = ["falke", "horizon", "erzherzog", "hayate", "nimbus", "sylphe", "etoile", "shiden"];
const at = (v: number) => ({ agility: v, stamina: v, technique: v, courage: v, intelligence: v });

function input(lane: number, frameId: string, strong: boolean): EntryInput {
  return {
    runnerId: `rival-${lane + 1}`,
    kind: "rival",
    falconessId: null,
    baseStats: strong ? at(600) : at(500),
    mood: 0,
    positionAptitude: { lead: "A", pack: "A", stalk: "A", closer: "A" },
    frameId,
    parts: [],
    quirks: [],
    learnedSkills: [],
    durability: null,
  };
}

/** The even field with one closer at 600 against the rest at 500; returns her lane too. */
function field(): { entries: RaceEntry[]; me: number } {
  const entries = EVEN.map((frameId, lane) =>
    freezeEntry(RULESET_V5, content, input(lane, frameId, false), COURSE, lane),
  );
  const me = entries.findIndex((e) => e.position === "closer");
  const frameId = EVEN[me] ?? "falke";
  entries[me] = freezeEntry(RULESET_V5, content, input(me, frameId, true), COURSE, me);
  return { entries, me };
}

/** Middle-phase rows (a third to two thirds of the course) where she runs first. */
function firstRows(log: RaceLog, me: number): { first: number; rows: number } {
  const F = log.frames;
  if (F === undefined) throw new Error("no frames");
  const L = courseLength(COURSE) * 1000;
  let first = 0;
  let rows = 0;
  for (let r = 1; r < F.tick.length; r++) {
    const pos = F.runners.map((x) => x.posMm[r] ?? 0);
    const p = pos[me] ?? 0;
    if (p * 3 < L || p * 3 >= 2 * L) continue;
    rows += 1;
    if (pos.every((q, j) => j === me || q < p)) first += 1;
  }
  return { first, rows };
}

describe("hold back by the lead (v5, F-10.P5)", () => {
  it("keeps a stronger closer off the front of the middle more than the flat hold", () => {
    let deep = { first: 0, rows: 0 };
    let flat = { first: 0, rows: 0 };
    for (const seed of SEEDS) {
      const { entries, me } = field();
      const a = firstRows(simulateRace(RULESET_V5, entries, COURSE, seed, { detail: "full" }), me);
      const b = firstRows(simulateRace(FLAT, entries, COURSE, seed, { detail: "full" }), me);
      deep = { first: deep.first + a.first, rows: deep.rows + a.rows };
      flat = { first: flat.first + b.first, rows: flat.rows + b.rows };
    }
    expect(flat.first).toBeGreaterThan(0);
    expect(deep.first / deep.rows).toBeLessThan((0.5 * flat.first) / flat.rows);
  });

  it("holds lighter than the flat 91,5 % at her window's edge and stays above 80 % at the front", () => {
    expect(H.cruisePm).toBeGreaterThan(915);
    expect(H.cruisePm).toBeLessThanOrEqual(1000);
    // the deepest hold: a closer leading the field (posFrac 0, her window from 714)
    const deepest = H.cruisePm - Math.floor(((H.depthPm ?? 0) * Math.max(...H.windowLoPm)) / 1000);
    expect(deepest).toBeLessThan(915);
    expect(deepest).toBeGreaterThan(800);
  });
});
