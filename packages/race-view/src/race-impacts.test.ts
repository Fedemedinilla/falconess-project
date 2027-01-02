import { loadSeasonContent } from "@falconess/content";
import {
  CURRENT_RULESET,
  freezeEntry,
  generateField,
  neutralFixtureEntry,
  simulateRace,
} from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { demoRace } from "./field.js";
import { flightModel } from "./flight-view.js";
import {
  CRATER,
  type Impact,
  impactPausesOf,
  impactsOf,
  MARK_BOX,
  markAt,
  SPRAY_MOST,
  SPRAY_S,
  type Spray,
  sprayAt,
} from "./race-impacts.js";
import { shotCamera, shotPlan } from "./race-shots.js";
import { drawnHeight, drawnMetres, raceStage } from "./race-stage.js";
import { trackPath } from "./track-path.js";

const engine = { generateField, freezeEntry, neutralFixtureEntry, simulateRace };
const ctx = {
  ruleset: CURRENT_RULESET,
  content: loadSeasonContent(CURRENT_RULESET.version),
};
const { log, player } = demoRace(engine, ctx, "peregrina", "sprint", 7100);
const model = flightModel(log);
if (model === null) throw new Error("no flight");
const stage = raceStage(model, trackPath(log.geometry), player);
const dives = model.tracks.map((t) => (t.lane === player ? "rayo" : null));
const [impact] = impactsOf(stage, dives) as [Impact];

const at = (seconds: number, still = false, one = impact): Spray[] => {
  const out: Spray[] = [];
  out.length = sprayAt(one, seconds, still, out);
  return out;
};
const times = Array.from({ length: 300 }, (_, i) => i * 0.005);

describe("where an impact is", () => {
  it("on the ground, under her, at the row she is first drawn on it", () => {
    expect(impactsOf(stage, dives)).toHaveLength(1);
    expect(drawnHeight(stage, player, impact.row)).toBe(0);
    expect(drawnHeight(stage, player, impact.row - 1)).toBeGreaterThan(5);
    expect(impact.along).toBe(drawnMetres(stage, player, impact.row));
  });

  it("only for a dive that has one of its own", () => {
    for (const dive of [null, "recta", "omega", "toString"])
      expect(
        impactsOf(
          stage,
          model.tracks.map(() => dive),
        ),
      ).toEqual([]);
  });

  it("Peregrina stops the race longest; the rest, the usual", () => {
    const pauses = impactPausesOf(log);
    expect(pauses).toHaveLength(log.entries.length);
    log.entries.forEach((e, lane) => {
      expect(pauses[lane]).toBe(e.falconessId === "peregrina" ? 0.2 : undefined);
    });
    expect(pauses[player]).toBe(0.2);
  });

  it("the picture shakes in her whole pause, not only at its end", () => {
    const plan = shotPlan(stage, "follow");
    const size = { width: 234, height: 507, top: 44 };
    const at = { row: impact.row, slow: false, skill: null, impact: true, shakeAmp: 10 };
    // she starts from 0,27 s: 0,2 of pause and a little more
    const beats = [0.27, 0.23, 0.2, 0.17].map(
      (shake) => shotCamera(plan, { ...at, shake }, size, false).shake,
    );
    for (const beat of beats) expect(beat).not.toEqual([0, 0]);
    expect(new Set(beats.map(String)).size).toBeGreaterThan(2);
  });
});

describe("the mark on the turf", () => {
  it("is not there before, opens in a moment and stays to the end of the race", () => {
    expect(markAt(stage, impact, -1, impact.row - 1)).toBeNull();
    const first = markAt(stage, impact, 0, impact.row);
    expect(first?.open).toBeLessThan(0.5);
    expect(first?.furrow).toBe(0);
    for (const row of [impact.row + 30, model.rows])
      expect(markAt(stage, impact, 20, row)).toEqual({ open: 1, furrow: CRATER.furrow });
  });

  it("the furrow never gets ahead of her feet", () => {
    for (let row = impact.row; row < impact.row + 12; row += 0.25) {
      const mark = markAt(stage, impact, 1, row);
      const gone = drawnMetres(stage, player, row) - impact.along;
      expect(mark?.furrow).toBeLessThanOrEqual(gone);
    }
  });

  it("fits in its quad with its clods", () => {
    expect(MARK_BOX.front).toBeGreaterThan(CRATER.furrow);
    // the clods reach 1,9 times the crater
    expect(MARK_BOX.back).toBeGreaterThanOrEqual(CRATER.along * 1.9);
    expect(MARK_BOX.side).toBeGreaterThanOrEqual(CRATER.across * 1.9);
  });
});

describe("what it throws", () => {
  it("nothing before it, a lot at once, and nothing left when it ends", () => {
    expect(at(-0.01)).toEqual([]);
    expect(at(0.05).length).toBeGreaterThan(30);
    expect(at(SPRAY_S)).toEqual([]);
    // it thins out first: nothing pops away
    for (const s of at(SPRAY_S - 0.02)) expect(s.solid).toBeLessThan(0.15);
  });

  it("never more than its list holds, never under the ground", () => {
    for (const t of times) {
      const all = at(t);
      expect(all.length).toBeLessThanOrEqual(SPRAY_MOST);
      for (const s of all) expect(s.up).toBeGreaterThanOrEqual(0);
    }
  });

  it("the same instant gives the same picture, in any order and on a used list", () => {
    const played = times.map((t) => at(t));
    const used: Spray[] = [];
    for (const i of [...times.keys()].reverse()) {
      const n = sprayAt(impact, times[i] ?? 0, false, used);
      expect(used.slice(0, n)).toEqual(played[i]);
    }
  });

  it("a clod is the same one in every frame, also when others are gone", () => {
    const kinds = new Map<number, string>();
    for (const t of times)
      for (const { piece, kind } of at(t)) {
        expect(kinds.get(piece) ?? kind).toBe(kind);
        kinds.set(piece, kind);
      }
    expect(kinds.size).toBe(SPRAY_MOST);
  });

  it("two impacts do not throw the same", () => {
    expect(at(0.3, false, { ...impact, seed: impact.seed + 1 })).not.toEqual(at(0.3));
  });

  it("with reduced motion, dust and no clods", () => {
    for (const t of times) for (const s of at(t, true)) expect(s.kind).toBe("dust");
    expect(at(0.2, true).length).toBeGreaterThan(10);
  });
});
