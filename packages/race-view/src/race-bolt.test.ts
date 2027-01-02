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
  type Bolt,
  BURST_S,
  boltAt,
  boltOn,
  boltsOf,
  burstAt,
  type Eye,
  lightAt,
  RINGS_S,
  ringsAt,
} from "./race-bolt.js";
import { flightsOf } from "./race-camera.js";
import { isDive } from "./race-gait.js";
import { raceStage } from "./race-stage.js";
import { trackPath } from "./track-path.js";

const engine = { generateField, freezeEntry, neutralFixtureEntry, simulateRace };
const ctx = { ruleset: CURRENT_RULESET, content: loadSeasonContent(CURRENT_RULESET.version) };
const race = (seed: number) => {
  const { log, player } = demoRace(engine, ctx, "peregrina", "sprint", seed);
  const model = flightModel(log);
  if (model === null) throw new Error("no flight");
  const stage = raceStage(model, trackPath(log.geometry), player);
  const dives = model.tracks.map((t) => (t.lane === player ? "rayo" : null));
  const flights = flightsOf(model, player, stage);
  return {
    flights,
    bolts: boltsOf(stage, dives),
    others: boltsOf(
      stage,
      dives.map(() => "verde"),
    ),
  };
};
const { flights, bolts, others } = race(7100);
const [bolt] = bolts as [Bolt];
const hit = bolt.row;

/** Looked at from the side, two px a metre. */
const eye: Eye = (along, lateral, up) => [along * 2, -up * 2 - lateral, 100, 2];
type Got = { corners: readonly number[]; tone: number };
const pieces = (draw: (put: (c: readonly number[], d: number, t: number) => void) => void) => {
  const out: Got[] = [];
  draw((corners, _, tone) => out.push({ corners: [...corners], tone }));
  return out;
};
/** At the race's own rate, without the pause. */
const at = (row: number) => pieces((put) => boltAt(bolt, row, (row - hit) / 15, eye, null, put));
const ys = (all: readonly Got[]) => all.flatMap((p) => p.corners.filter((_, i) => i % 2 === 1));

describe("the bolt", () => {
  it("is there from her fold to the end of her push, and no more", () => {
    expect(bolt.from).toBe(flights.find((f) => f.land === hit)?.fall);
    expect(bolt.hit).toBe(true);
    expect(bolt.surge).toBeGreaterThan(10);
    expect(boltOn(bolt, bolt.from - 1, -1)).toBe(false);
    expect(boltOn(bolt, bolt.from + 1, -1)).toBe(true);
    expect(at(bolt.from - 1)).toEqual([]);
    expect(at(hit - 1).length).toBeGreaterThan(12);
    expect(boltOn(bolt, hit + bolt.surge, 2)).toBe(false);
    expect(at(hit + bolt.surge)).toEqual([]);
  });

  it("falls the same when her nerve fails, and ends where she touches the ground", () => {
    const scared = race(5).bolts.find((b) => !b.hit);
    if (scared === undefined) throw new Error("no failed dive");
    const { from, row } = scared;
    const count = (r: number, s: number) => pieces((put) => boltAt(scared, r, s, eye, null, put));
    expect(count(from + 1, -1).length).toBeGreaterThan(8);
    expect(lightAt(scared, from + 2, -1)).toBeCloseTo(0.86, 9);
    expect(boltOn(scared, row, 0)).toBe(false);
    expect(count(row, 0)).toEqual([]);
    expect(pieces((put) => burstAt(scared, 0.1, eye, put))).toEqual([]);
    expect(pieces((put) => ringsAt(scared, 0.1, eye, put))).toEqual([]);
    expect(lightAt(scared, row, 0)).toBe(1);
  });

  it("is only of the dives she plans, and of whoever dives like this", () => {
    expect(others).toEqual([]);
    let knocked = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const r = race(seed);
      expect(r.bolts.map((b) => b.row)).toEqual(r.flights.filter(isDive).map((f) => f.land));
      knocked += r.flights.filter((f) => !f.planned && f.surge > 0).length;
    }
    expect(knocked).toBeGreaterThan(0);
  });

  it("comes from over the place she folded her wings at, and down to her", () => {
    const all = ys(at(hit - 1));
    const her = -2 * (bolt.way.up[(hit - 1 - bolt.from) * 10] ?? 0);
    // the sky is above, toward the negative
    expect(Math.min(...all)).toBeLessThan(-2 * (bolt.way.up[0] ?? 0) - 100);
    expect(Math.max(...all)).toBeLessThan(her + bolt.lateral + 40);
  });

  it("stands in the pause and breaks after it, leaving only what she drags along the ground", () => {
    const sky = (seconds: number) =>
      pieces((put) => boltAt(bolt, hit, seconds, eye, null, put)).filter((p) =>
        ys([p]).some((y) => y < -60),
      ).length;
    expect(sky(0)).toBeGreaterThan(8);
    expect(sky(0.2)).toBe(sky(0));
    expect(sky(0.3)).toBeGreaterThan(0);
    expect(sky(0.48)).toBe(0);
    const ground = at(hit + 10);
    expect(ground.length).toBeGreaterThan(2);
    expect(Math.min(...ys(ground))).toBeGreaterThan(-40 - Math.abs(bolt.lateral));
  });

  it("is drawn from its edge to its heart, with whole numbers and the same for the same instant", () => {
    for (let row = bolt.from; row < hit + bolt.surge; row += 0.25) {
      const all = at(row);
      for (const { corners, tone } of all) {
        expect(corners).toHaveLength(8);
        expect(corners.every(Number.isFinite)).toBe(true);
        expect([0, 1, 2, 3]).toContain(tone);
      }
      expect(at(row)).toEqual(all);
    }
    const tones = at(hit - 1).map((p) => p.tone);
    expect(tones).toEqual([...tones].sort());
  });
});

describe("the star and the rings", () => {
  const star = (seconds: number) => pieces((put) => burstAt(bolt, seconds, eye, put));
  const rings = (seconds: number) => pieces((put) => ringsAt(bolt, seconds, eye, put));
  const wide = (all: readonly Got[]) => {
    const xs = all.flatMap((p) => p.corners.filter((_, i) => i % 2 === 0));
    return Math.max(...xs) - Math.min(...xs);
  };

  it("the star is whole at once, hollows out and goes", () => {
    expect(star(-0.01)).toEqual([]);
    expect(star(0)).toHaveLength(60);
    expect(star(0.05).length).toBe(60);
    expect(star(BURST_S)).toEqual([]);
    for (let s = 0; s < BURST_S; s += 0.01)
      for (const { corners } of star(s)) expect(corners.every(Number.isFinite)).toBe(true);
  });

  it("the rings only open, one after the other, and go", () => {
    expect(rings(-0.01)).toEqual([]);
    expect(rings(0.02)).toHaveLength(28);
    expect(rings(0.15)).toHaveLength(56);
    expect(rings(RINGS_S)).toEqual([]);
    let last = 0;
    for (let s = 0; s < RINGS_S - 0.01; s += 0.02) {
      const now = wide(rings(s));
      expect(now).toBeGreaterThan(last);
      last = now;
    }
  });

  it("what is behind the lens is left out", () => {
    const blind: Eye = () => null;
    expect(pieces((put) => burstAt(bolt, 0.1, blind, put))).toEqual([]);
    expect(pieces((put) => ringsAt(bolt, 0.1, blind, put))).toEqual([]);
    expect(pieces((put) => boltAt(bolt, hit - 1, -1, blind, null, put))).toEqual([]);
  });
});

describe("the light of the scene", () => {
  it("goes down as she falls, more at the impact, and is all back a third of a second later", () => {
    expect(lightAt(bolt, bolt.from - 1, -1)).toBe(1);
    expect(lightAt(bolt, hit - 1, -1)).toBeCloseTo(0.86, 9);
    expect(lightAt(bolt, hit, 0)).toBeCloseTo(0.6, 9);
    expect(lightAt(bolt, hit + 3, 0.34)).toBe(1);
    // one step down and only up from there: it never flickers
    let last = 0;
    for (let s = 0; s < 0.5; s += 0.005) {
      const now = lightAt(bolt, hit, s);
      expect(now).toBeGreaterThanOrEqual(last - 1e-9);
      last = now;
    }
  });
});
