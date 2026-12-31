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
import { type FlightModel, flightModel, lineAt, orderAt, positionAt } from "./flight-view.js";
import {
  type ClockState,
  clockStateAt,
  type PresentationClock,
  presentationClock,
  SHAKE_S,
  timeAtRow,
} from "./presentation-clock.js";
import {
  type CameraPlan,
  cameraAt,
  cameraPlan,
  ELEVATION_MAX_DEG,
  project,
  type RaceCamera,
} from "./race-camera.js";
import {
  drawnHeight,
  drawnLateral,
  drawnMetres,
  type RaceStage,
  raceStage,
  runnerPoint,
} from "./race-stage.js";
import { POST_STRIDE, POSTS, trackMesh, visibleStretches } from "./track-mesh.js";
import { headingAt, TRACK_FAR, TRACK_NEAR, trackPath, trackPoint } from "./track-path.js";

const content = loadSeasonContent(CURRENT_RULESET.version);
const engine = { generateField, freezeEntry, neutralFixtureEntry, simulateRace };
const SIZE = { width: 234, height: 507 };
const DEG = 180 / Math.PI;
/** She is about 44 px tall. Measured: 74 at most in 2160 films, all nine courses. */
const TALLEST = 90;

/** A race with the recipe of the two of the Demo (carrera-grafica.md §9), set on its course. */
function race(falconessId: string, courseId: string, n: number) {
  const ctx = { ruleset: CURRENT_RULESET, content };
  const { name, log, player } = demoRace(engine, ctx, falconessId, courseId, n);
  const model = flightModel(log);
  if (model === null) throw new Error(name);
  const path = trackPath(log.geometry);
  const stage = raceStage(model, path, player);
  return { name, lane: player, model, stage, mesh: trackMesh(log.geometry, path) };
}
type Race = ReturnType<typeof race>;
/** Races where someone who flew on the near side once came up to the lens. */
const lens: readonly (readonly [string, string, number])[] = [
  ["caracara", "ridge", 201],
  ["caracara", "ridge", 311],
  ["peregrina", "sprint", 315],
  ["eleonora", "breakaway", 319],
];

const demo = [race("peregrina", "sprint", 7100), race("peregrina", "sprint", 19028)];
const races = [
  ...demo,
  race("caracara", "open-sky", 1),
  race("cernicala", "ridge", 2),
  race("alcotana", "steps", 3),
  race("eleonora", "canyon", 4),
  race("peregrina", "circuit", 7),
  race("peregrina", "breakaway", 1),
  race("caracara", "overlook", 1),
  race("cernicala", "crossing", 1),
];

function clockOf(r: Race, lane = r.lane, reduced = false): PresentationClock {
  return presentationClock(r.model, {
    lane,
    playerLane: r.lane,
    skills: [],
    pace: "normal",
    speed: 1,
    slow: true,
    reduced,
  });
}

type Shot = { row: number; cam: RaceCamera; x: number; y: number; depth: number };

/** Height (px) of a body of 6 drawn metres, 0 when it is out of the picture. */
function heightInPicture(stage: RaceStage, cam: RaceCamera, lane: number, row: number): number {
  const p = runnerPoint(stage, lane, row);
  const [x, y, depth] = project(cam, p.x, p.y, p.z);
  const h = (6 * cam.focal) / depth;
  const seen = depth > 1 && x + h / 4 > 0 && x - h / 4 < SIZE.width && y > 44 && y - h < 507;
  return seen ? h : 0;
}

/** Every frame of a race at `fps` per second and ×1. */
function film(r: Race, plan: CameraPlan, clock: PresentationClock, fps = 60): Shot[] {
  return Array.from({ length: Math.ceil(clock.duration * fps) }, (_, i) => {
    const state = clockStateAt(clock, i / fps);
    const cam = cameraAt(plan, state, SIZE);
    const p = runnerPoint(r.stage, plan.lane, state.row);
    const [x, y, depth] = project(cam, p.x, p.y, p.z);
    return { row: state.row, cam, x, y, depth };
  });
}
const finishOf = (model: FlightModel, lane: number) => model.tracks[lane]?.finishRow ?? model.rows;
const filmOf = new Map(
  races.map((r) => {
    const plan = cameraPlan(r.stage, { reduced: false, lag: 30 });
    return [r, { plan, shots: film(r, plan, clockOf(r)) }] as const;
  }),
);
const filmed = (r: Race) => {
  const f = filmOf.get(r);
  if (f === undefined) throw new Error(r.name);
  return f;
};
/** Two frames in a row with a cut between them. */
const cutBetween = (plan: CameraPlan, a: Shot, b: Shot) =>
  plan.cuts.some((c) => a.row < c && b.row >= c);

describe("the runners on the course", () => {
  it("stand along the track in the order of orderAt at every instant", () => {
    for (const { name, model, stage } of races)
      for (let row = 0; row <= model.rows; row += 0.25) {
        const metres = orderAt(model, row).map((lane) => drawnMetres(stage, lane, row));
        const wrong = metres.some((m, i) => m > (metres[i - 1] ?? m));
        if (wrong) expect.fail(`${name} row ${row}: ${metres}`);
      }
  });

  it("run the metres of the log, by three, until they finish", () => {
    const free = (stage: RaceStage, lane: number, row: number) =>
      drawnMetres(stage, lane, row) * 1000;
    for (const { model, stage } of demo) {
      const first = Math.min(...model.tracks.map((t) => t.finishRow));
      for (const t of model.tracks)
        for (let row = 0; row < first; row += 3.3)
          expect(free(stage, t.lane, row)).toBeCloseTo(positionAt(t, row) * 3, 3);
    }
  });

  it("stay on the 80 metres of the track, and never jump sideways", () => {
    for (const { model, stage } of races)
      for (const { lane } of model.tracks) {
        const places = Array.from({ length: model.rows * 4 }, (_, i) =>
          drawnLateral(stage, lane, i / 4),
        );
        expect(Math.min(...places)).toBeGreaterThan(TRACK_NEAR);
        expect(Math.max(...places)).toBeLessThan(TRACK_FAR + 1);
        const steps = places.map((v, i) => Math.abs(v - (places[i - 1] ?? v)));
        expect(Math.max(...steps)).toBeLessThan(0.5);
      }
  });

  it("touch the ground when the log says so", () => {
    for (const { model, stage } of races)
      for (const t of model.tracks)
        for (const e of t.events)
          if (e.kind === "touchdown" || e.kind === "jumpOk" || e.kind === "landing")
            expect(drawnHeight(stage, t.lane, e.tick + 1)).toBeLessThan(0.01);
  });

  it("fly on the far side when the log has them inside, and on the near side outside", () => {
    let inside = 0;
    let outside = 0;
    for (const { model, stage } of races)
      for (const t of model.tracks)
        for (let row = 30; row < t.finishRow; row += 5) {
          // settled in her line and at her height, and before the places of the home straight
          const lines = [row - 12, row - 6, row, row + 6, row + 12].map((q) => lineAt(t, q));
          if (new Set(lines).size > 1 || drawnMetres(stage, t.lane, row) > stage.path.length / 2)
            continue;
          if ([row - 12, row, row + 12].some((q) => drawnHeight(stage, t.lane, q) < 20)) continue;
          const chase = stage.runners[t.lane]?.chase ?? 0;
          const side = lines[0] === 0 ? 4 : -4;
          expect(drawnLateral(stage, t.lane, row) - chase).toBeCloseTo(side, 1);
          if (side > 0) inside++;
          else outside++;
        }
    expect(Math.min(inside, outside)).toBeGreaterThan(20);
  });

  it("open a gap past the line: who finished later is never on top of the one before her", () => {
    for (const { name, model, stage } of races) {
      const order = orderAt(model, model.rows);
      order.forEach((lane, i) => {
        const before = order[i - 1];
        if (before === undefined || finishOf(model, lane) + 5 > model.rows) return;
        const gap = drawnMetres(stage, before, model.rows) - drawnMetres(stage, lane, model.rows);
        expect(gap, `${name} place ${i + 1}`).toBeGreaterThan(1.499);
      });
    }
  });

  it("go up and come down a jump without a leap", () => {
    let jumps = 0;
    for (const { name, model, stage } of races)
      for (const { lane, jumps: arcs } of model.tracks)
        for (const [from, land] of arcs) {
          jumps++;
          for (let row = from - 8; row < land + 8; row += 0.5) {
            const step = drawnHeight(stage, lane, row + 0.5) - drawnHeight(stage, lane, row);
            // the steepest arc: 20 m in the middle of 35 rows
            expect(Math.abs(step), `${name} lane ${lane} row ${row}`).toBeLessThan(1.2);
          }
        }
    expect(jumps).toBeGreaterThan(20);
  });
});

describe("the camera", () => {
  it("gives the same picture playing, seeking and rewinding to an instant", () => {
    for (const r of demo) {
      const { plan, shots } = filmed(r);
      const clock = clockOf(r);
      for (let i = shots.length - 1; i > 0; i -= 97) {
        const again = cameraPlan(raceStage(r.model, r.stage.path, r.lane), plan);
        const state = clockStateAt(clock, i / 60);
        expect(cameraAt(plan, state, SIZE)).toEqual(shots[i]?.cam);
        expect(cameraAt(again, state, SIZE)).toEqual(shots[i]?.cam);
      }
    }
  });

  it("keeps the runner it follows in the picture until she finishes", () => {
    for (const r of races) {
      const { shots } = filmed(r);
      for (const { row, x, y, depth } of shots) {
        if (row > finishOf(r.model, r.lane)) continue;
        const at = `${r.name} row ${row}: ${x}, ${y}`;
        expect(depth, at).toBeGreaterThan(30);
        expect(x, at).toBeGreaterThan(40);
        expect(x, at).toBeLessThan(194);
        expect(y, at).toBeGreaterThan(85);
        expect(y, at).toBeLessThan(400);
      }
    }
  });

  // one test per race: together they take over 2 s, too near the limit of 5 on a loaded machine
  const everyone = [
    ...races.map((r) => () => r),
    ...lens.map(
      ([id, course, n]) =>
        () =>
          race(id, course, n),
    ),
  ];
  for (const [i, load] of everyone.entries())
    it(`follows any of the eight and nobody covers the picture (race ${i + 1})`, () => {
      const r = load();
      for (const { lane } of r.model.tracks) {
        const stage = raceStage(r.model, r.stage.path, r.lane, lane);
        const clock = clockOf(r, lane);
        for (const { row, cam, x, y } of film(
          { ...r, stage },
          cameraPlan(stage, { reduced: false }),
          clock,
          20,
        )) {
          if (row > finishOf(r.model, lane)) continue;
          const at = `${r.name} lane ${lane} row ${row}`;
          if (x < 30 || x > 204 || y < 80 || y > 410) expect.fail(`${at}: ${x}, ${y}`);
          for (const o of r.model.tracks) {
            const tall = o.lane === lane ? 0 : heightInPicture(stage, cam, o.lane, row);
            if (tall > TALLEST) expect.fail(`${at}: lane ${o.lane} is ${tall} px tall`);
          }
        }
      }
    });

  it("has the line in the picture when she crosses it, and stands still after it", () => {
    for (const r of races) {
      const { plan } = filmed(r);
      const { path } = r.stage;
      const finish = finishOf(r.model, r.lane);
      const at = (row: number) => cameraAt(plan, clockAt(r, row), SIZE);
      const line = trackPoint(path, path.length, 0);
      const [x, y] = project(at(finish), line.x, line.y, line.z);
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(SIZE.width);
      expect(y).toBeLessThan(SIZE.height);
      if (finish + 26 > r.model.rows) continue;
      expect(at(r.model.rows).origin).toEqual(at(finish + 25).origin);
    }
  });

  it("sees the course go to the right, from at most 34° above or below her", () => {
    for (const r of races) {
      const { shots } = filmed(r);
      for (const { row, cam } of shots) {
        const s = drawnMetres(r.stage, r.lane, row);
        const h = headingAt(r.stage.path, s);
        const right = Math.cos(h) * cam.right[0] + Math.sin(h) * cam.right[1];
        expect(right, `${r.name} row ${row}`).toBeGreaterThan(0.25);
        if (row > finishOf(r.model, r.lane) - 14) continue;
        const p = runnerPoint(r.stage, r.lane, row);
        const [dx, dy, dz] = [cam.origin[0] - p.x, cam.origin[1] - p.y, cam.origin[2] - p.z];
        const sight = Math.atan2(dz, Math.hypot(dx, dy)) * DEG;
        // it aims up to 3 m over her feet: 4° of slack from 40 m away
        expect(Math.abs(sight), `${r.name} row ${row}`).toBeLessThan(ELEVATION_MAX_DEG + 5);
      }
    }
  });

  it("never goes under the ground", () => {
    for (const r of races)
      for (const { row, cam } of filmed(r).shots.filter((_, i) => i % 6 === 0)) {
        const { path } = r.stage;
        let best = Number.POSITIVE_INFINITY;
        let ground = 0;
        path.x.forEach((x, i) => {
          const d = Math.hypot(x - cam.origin[0], (path.y[i] ?? 0) - cam.origin[1]);
          if (d >= best) return;
          best = d;
          ground = path.z[i] ?? 0;
        });
        expect(cam.origin[2] - ground, `${r.name} row ${row}`).toBeGreaterThan(3);
      }
  });

  it("glides: between two frames at 60 per second it turns less than 3° outside the cuts", () => {
    for (const r of races) {
      const { plan, shots } = filmed(r);
      shots.forEach((b, i) => {
        const a = shots[i - 1];
        if (a === undefined || cutBetween(plan, a, b)) return;
        const at = `${r.name} row ${b.row}`;
        const [f, g] = [a.cam.forward, b.cam.forward];
        const turn = Math.hypot(f[0] - g[0], f[1] - g[1], f[2] - g[2]) * DEG;
        // measured: 1.6° in the Demo; 2.82° in a dive whose slow motion was already spent
        expect(turn, at).toBeLessThan(3);
        // the kick of an impact brings it 10 % closer at once, as in the approved clip
        const zoom = b.cam.focal / b.depth / (a.cam.focal / a.depth);
        if (b.row < finishOf(r.model, r.lane)) expect(Math.abs(zoom - 1), at).toBeLessThan(0.12);
      });
      expect(plan.cuts.length).toBeLessThanOrEqual(2);
    }
  });

  it("with reduced motion it does not cut, shake, lean or push", () => {
    for (const r of demo) {
      const plan = cameraPlan(r.stage, { reduced: true, lag: 30 });
      expect(plan.cuts).toEqual([]);
      const shots = film(r, plan, clockOf(r, r.lane, true));
      shots.forEach((b, i) => {
        expect(b.cam.punch).toBe(false);
        expect(b.cam.shake).toEqual([0, 0]);
        expect(b.cam.right[2]).toBe(0);
        const f = shots[i - 1]?.cam.forward ?? b.cam.forward;
        const g = b.cam.forward;
        expect(Math.hypot(f[0] - g[0], f[1] - g[1], f[2] - g[2]) * DEG).toBeLessThan(1.7);
      });
    }
  });

  it("keeps her in the picture on other buffers", () => {
    const [r] = demo;
    if (r === undefined) throw new Error("no demo");
    const { plan } = filmed(r);
    for (const size of [
      { width: 225, height: 422, top: 40 },
      { width: 234, height: 416, top: 44 },
      { width: 420, height: 600, top: 44 },
    ])
      for (let row = 0; row < finishOf(r.model, r.lane); row += 7) {
        const p = runnerPoint(r.stage, r.lane, row);
        const [x, y] = project(cameraAt(plan, clockAt(r, row), size), p.x, p.y, p.z);
        expect(x).toBeGreaterThan(20);
        expect(x).toBeLessThan(size.width - 20);
        expect(y).toBeGreaterThan(size.top + 25);
        expect(y).toBeLessThan(size.height - 40);
      }
    // a wide buffer spreads the frame: she goes 1.35 times as far from its middle
    const row = 300;
    const wide = shotOf(r, plan, row, { width: 420, height: SIZE.height });
    expect(wide[0] - 210).toBeCloseTo((shotOf(r, plan, row)[0] - 117) * 1.35, 0);
  });

  it("stays over the ground on a hill steeper than any of the courses", () => {
    for (const { name, stage, lane, model } of races.slice(1, 5)) {
      const { path } = stage;
      const z = path.z.map((_, i) => i * path.step * 0.35);
      const plan = cameraPlan({ ...stage, path: { ...path, z } }, { reduced: false });
      for (let row = 0; row < finishOf(model, lane); row += 5) {
        const { origin } = cameraAt(plan, still(row), SIZE);
        let best = Number.POSITIVE_INFINITY;
        let ground = 0;
        path.x.forEach((x, i) => {
          const d = Math.hypot(x - origin[0], (path.y[i] ?? 0) - origin[1]);
          if (d >= best) return;
          best = d;
          ground = z[i] ?? 0;
        });
        expect(origin[2] - ground, `${name} row ${row}`).toBeGreaterThan(3);
      }
    }
  });

  it("opens from afar at the start and in her first long flight, and not with reduced motion", () => {
    for (const r of demo) {
      const { plan } = filmed(r);
      const calm = cameraPlan(r.stage, { reduced: true });
      const far = (p: CameraPlan, row: number) => distanceTo(r, cameraAt(p, still(row), SIZE), row);
      expect(far(plan, 0)).toBeGreaterThan(75);
      expect(far(plan, 30)).toBeLessThan(52);
      expect(far(calm, 0)).toBeLessThan(52);
      const [open = -1, end = -1] = plan.cuts;
      const flight = plan.flights[0];
      expect(open).toBeGreaterThan(flight?.up ?? Number.POSITIVE_INFINITY);
      expect(end).toBeLessThan(flight?.fall ?? 0);
      // it cuts to a camera over her and glides in; the flight itself is seen from below
      expect(above(r, cameraAt(plan, still(open), SIZE), open)).toBeGreaterThan(30);
      expect(above(r, cameraAt(plan, still(open - 1), SIZE), open - 1)).toBeLessThan(0);
      expect(above(r, cameraAt(calm, still(open), SIZE), open)).toBeLessThan(0);
    }
  });

  it("gets over her in the dives she plans, not in a fall, and she gets away by her own lag", () => {
    let falls = 0;
    for (const r of races)
      for (const { lane } of r.model.tracks) {
        const stage = raceStage(r.model, r.stage.path, r.lane, lane);
        const plan = cameraPlan(stage, { reduced: false, lag: 0 });
        const lagged = cameraPlan(stage, { reduced: false, lag: 30 });
        const calm = cameraPlan(stage, { reduced: true, lag: 30 });
        const seen = { ...r, stage, lane };
        for (const f of plan.flights) {
          if (f.height < 50 || f.land - f.fall < 5) continue;
          const row = f.fall + 1;
          const at = `${r.name} lane ${lane} row ${row}`;
          const up = above(seen, cameraAt(plan, still(row), SIZE), row);
          if (f.planned) {
            expect(up, at).toBeGreaterThan(15);
            expect(above(seen, cameraAt(calm, still(row), SIZE), row), at).toBeLessThan(up - 10);
          } else {
            falls++;
            expect(up, at).toBeLessThan(0);
          }
          const away = f.land + 9;
          if (!f.planned || away > finishOf(r.model, lane) - 50) continue;
          const x = (p: CameraPlan) => shotOf(seen, p, away)[0];
          expect(x(lagged) - x(plan), at).toBeGreaterThan(25);
          expect(x(lagged) - x(plan), at).toBeLessThan(31);
        }
      }
    expect(falls).toBeGreaterThan(0);
  });

  it("pushes with each of her hops: closer, leaning, and she darts ahead in the picture", () => {
    for (const r of demo) {
      const { plan } = filmed(r);
      const calm = cameraPlan(r.stage, { reduced: true });
      const [hop = 0] = r.model.tracks[r.lane]?.hops.find(([from]) => from > 100) ?? [];
      const leanAt = (p: CameraPlan, row: number) => cameraAt(p, still(row), SIZE).right[2];
      expect(leanAt(plan, hop)).toBe(0);
      expect(Math.abs(leanAt(plan, hop + 2))).toBeGreaterThan(0.02);
      expect(leanAt(calm, hop + 2)).toBe(0);
      const near = (row: number) => distanceTo(r, cameraAt(plan, still(row), SIZE), row);
      expect(near(hop + 2)).toBeLessThan(near(hop) * 0.9);
      expect(shotOf(r, plan, hop + 6)[0] - shotOf(r, plan, hop)[0]).toBeGreaterThan(4);
    }
  });

  it("sways in a flight, and holds her still with reduced motion", () => {
    for (const r of demo) {
      const { plan } = filmed(r);
      const calm = cameraPlan(r.stage, { reduced: true });
      const from = plan.cuts[1] ?? 0;
      // px up and down beyond the way from the first to the last
      const sway = (p: CameraPlan) => {
        const ys = Array.from({ length: 34 }, (_, i) => shotOf(r, p, from + 6 + i)[1]);
        const steps = ys.map((y, i) => Math.abs(y - (ys[i - 1] ?? y)));
        const way = Math.abs((ys.at(-1) ?? 0) - (ys[0] ?? 0));
        return steps.reduce((sum, q) => sum + q, 0) - way;
      };
      expect(sway(plan)).toBeGreaterThan(10);
      expect(sway(calm)).toBeLessThan(2);
    }
  });

  it("shakes and doubles the pixels at an impact, by its strength, and not with reduced motion", () => {
    const [r] = demo;
    if (r === undefined) throw new Error("no demo");
    const { plan } = filmed(r);
    const calm = cameraPlan(r.stage, { reduced: true });
    const hit = (shake: number, shakeAmp: number) => ({ ...still(707), shake, shakeAmp });
    expect(cameraAt(plan, hit(SHAKE_S, 5), SIZE)).toMatchObject({ shake: [-1, 3], punch: true });
    expect(cameraAt(plan, hit(SHAKE_S - 0.04, 5), SIZE).shake).toEqual([2, -3]);
    expect(cameraAt(plan, hit(SHAKE_S, 10), SIZE).shake).toEqual([-2, 6]);
    expect(cameraAt(plan, still(707), SIZE)).toMatchObject({ shake: [0, 0], punch: false });
    // the clock gives no shake with reduced motion; the camera does not depend on that
    expect(cameraAt(calm, hit(SHAKE_S, 5), SIZE)).toMatchObject({ shake: [0, 0], punch: false });
  });

  it("no post moves more than half its spacing in a frame, unless the camera itself swings", () => {
    let worst = 0;
    let measured = 0;
    for (const r of demo) {
      const { plan, shots } = filmed(r);
      const { posts } = r.mesh;
      shots.forEach((b, i) => {
        const a = shots[i - 1];
        if (a === undefined || i % 2 === 1 || cutBetween(plan, a, b)) return;
        for (const s of visibleStretches(r.mesh, b.cam, 700))
          for (let k = s.firstPost; k < s.firstPost + s.posts; k++) {
            const [x = 0, y = 0, z = 0, , kind = 0, n = 0] = posts.subarray(
              k * POST_STRIDE,
              (k + 1) * POST_STRIDE,
            );
            const post = POSTS[kind];
            if (post === undefined) throw new Error(`post ${kind}`);
            const now = project(b.cam, x, y, z);
            if (now[2] < 10 || now[0] < 0 || now[0] > SIZE.width || now[1] > SIZE.height) continue;
            const q = trackPoint(r.stage.path, (n + 1) * post.every, post.v);
            const next = project(b.cam, q.x, q.y, q.z);
            const was = project(a.cam, x, y, z);
            const spacing = Math.hypot(now[0] - next[0], now[1] - next[1]);
            // seen from its end a row of posts is one spot: nothing to count there
            if (spacing < 16 || next[2] < 10) continue;
            const moved = Math.hypot(now[0] - was[0], now[1] - was[1]);
            const [f, g] = [a.cam.forward, b.cam.forward];
            const swing = Math.hypot(f[0] - g[0], f[1] - g[1], f[2] - g[2]) * b.cam.focal;
            worst = Math.max(worst, (moved - swing) / spacing);
            measured++;
          }
      });
    }
    expect(measured).toBeGreaterThan(20_000);
    expect(worst).toBeLessThan(0.5);
  });

  it("costs little: camera, eight runners and the stretches in a small part of a frame", () => {
    const [r] = demo;
    if (r === undefined) throw new Error("no demo");
    const { plan } = filmed(r);
    const costs: number[] = [];
    for (let row = 0; row < r.model.rows; row += 1) {
      const state = clockAt(r, row);
      const from = performance.now();
      const cam = cameraAt(plan, state, SIZE);
      for (const t of r.model.tracks) {
        const p = runnerPoint(r.stage, t.lane, row);
        project(cam, p.x, p.y, p.z);
      }
      visibleStretches(r.mesh, cam);
      costs.push(performance.now() - from);
    }
    costs.sort((a, b) => a - b);
    // measured: 0.01 ms; the frame has 16.7. The slack is for a loaded CI machine
    expect(costs[Math.floor(costs.length / 2)]).toBeLessThan(0.5);
  });
});

/** The state of the clock at a row with nothing going on. */
function still(row: number): ClockState {
  return { row, slow: false, skill: null, impact: false, shake: 0, shakeAmp: 0 };
}

type Seen = { stage: RaceStage; lane: number };

/** Metres from the camera to the runner it follows, and how much higher than her feet it is. */
function distanceTo({ stage, lane }: Seen, { origin }: RaceCamera, row: number): number {
  const p = runnerPoint(stage, lane, row);
  return Math.hypot(origin[0] - p.x, origin[1] - p.y, origin[2] - p.z);
}
function above({ stage, lane }: Seen, { origin }: RaceCamera, row: number): number {
  return origin[2] - runnerPoint(stage, lane, row).z;
}

/** Where she is in the picture at a row. */
function shotOf({ stage, lane }: Seen, plan: CameraPlan, row: number, size = SIZE) {
  const p = runnerPoint(stage, lane, row);
  return project(cameraAt(plan, still(row), size), p.x, p.y, p.z);
}

function clockAt(r: Race, row: number) {
  const clock = clockOf(r);
  return clockStateAt(clock, timeAtRow(clock, row));
}
