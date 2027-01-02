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
  sceneLight,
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
    // whole, each stretch starts where the last one ends; broken, there is a gap
    const gaps = (seconds: number) => {
      const all = pieces((put) => boltAt(bolt, hit, seconds, eye, null, put));
      const edge = all.filter((p) => p.tone === 0);
      return edge.slice(1).map(({ corners: [x = 0, y = 0] }, i) => {
        const [, , px = 0, py = 0] = edge[i]?.corners ?? [];
        return Math.hypot(x - px, y - py);
      });
    };
    expect(Math.max(...gaps(0.2))).toBeLessThan(1e-6);
    expect(Math.min(...gaps(0.35))).toBeGreaterThan(1);
    expect(sky(0.3)).toBeGreaterThan(0);
    expect(sky(0.48)).toBe(0);
    const ground = at(hit + 10);
    expect(ground.length).toBeGreaterThan(2);
    expect(Math.min(...ys(ground))).toBeGreaterThan(-40 - Math.abs(bolt.lateral));
  });

  it("zigzags to both sides of her way, and no bend jumps from one instant to the next", () => {
    // its middle line, from one knot to the next
    const line = (row: number, seconds = -1) =>
      pieces((put) => boltAt(bolt, row, seconds, eye, null, put))
        .filter((p) => p.tone === 3)
        .map(
          ({ corners: [ax = 0, ay = 0, bx = 0, by = 0, cx = 0, cy = 0, dx = 0, dy = 0] }) =>
            [
              [(ax + dx) / 2, (ay + dy) / 2] as const,
              [(bx + cx) / 2, (by + cy) / 2] as const,
            ] as const,
        );
    const away = ([x = 0, y = 0]: readonly number[], to: ReturnType<typeof line>) =>
      Math.min(
        ...to.map(([[ax, ay], [bx, by]]) => {
          const [vx, vy] = [bx - ax, by - ay];
          const q = ((x - ax) * vx + (y - ay) * vy) / Math.max(1e-9, vx * vx + vy * vy);
          const k = Math.min(1, Math.max(0, q));
          return Math.hypot(x - ax - vx * k, y - ay - vy * k);
        }),
      );
    let most = 0;
    let before = line(bolt.from + 0.4);
    for (let row = bolt.from + 0.402; row < hit; row += 0.002) {
      const now = line(row);
      for (const [a, b] of now) most = Math.max(most, away(a, before), away(b, before));
      for (const [a, b] of before) most = Math.max(most, away(a, now), away(b, now));
      before = now;
    }
    // two px a metre, and she goes some 10 m a row
    expect(most).toBeLessThan(1);
    // turns: the sine of the corner between each stretch and the next
    const knots = line(hit - 1);
    const turns = knots.slice(1).map(([[bx, by], [cx, cy]], i) => {
      const [ax = 0, ay = 0] = knots[i]?.[0] ?? [];
      const long = Math.hypot(bx - ax, by - ay) * Math.hypot(cx - bx, cy - by);
      return ((bx - ax) * (cy - by) - (by - ay) * (cx - bx)) / long;
    });
    expect(turns.filter((n) => n > 0.5).length).toBeGreaterThan(3);
    expect(turns.filter((n) => n < -0.5).length).toBeGreaterThan(3);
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
    const [x = 0, y = 0] = eye(bolt.along, bolt.lateral, 4.4) ?? [];
    const inside = (seconds: number) =>
      Math.min(
        ...star(seconds).flatMap(({ corners: c }) =>
          [0, 2, 4, 6].map((i) => Math.hypot((c[i] ?? 0) - x, (c[i + 1] ?? 0) - y)),
        ),
      );
    expect(inside(0.05)).toBeLessThan(0.01);
    expect(inside(0.35)).toBeGreaterThan(8);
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
  it("only the dive of the followed one takes it, and never with reduced motion", () => {
    const on = new Map([[bolt.lane, [bolt, 0] as const]]);
    expect(sceneLight(on, hit, bolt.lane, false)).toBeCloseTo(0.6, 9);
    expect(sceneLight(on, hit, bolt.lane + 1, false)).toBe(1);
    expect(sceneLight(on, hit, bolt.lane, true)).toBe(1);
    expect(sceneLight(new Map(), hit, bolt.lane, false)).toBe(1);
  });

  it("goes down as she falls, more at the impact, and is all back a third of a second later", () => {
    expect(lightAt(bolt, bolt.from - 1, -1)).toBe(1);
    expect(lightAt(bolt, hit - 1, -1)).toBeCloseTo(0.86, 9);
    expect(lightAt(bolt, hit, 0)).toBeCloseTo(0.6, 9);
    expect(lightAt(bolt, hit + 2, 0.17)).toBeCloseTo(0.86, 9);
    expect(lightAt(bolt, hit + 2, 0.25)).toBeLessThan(1);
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
