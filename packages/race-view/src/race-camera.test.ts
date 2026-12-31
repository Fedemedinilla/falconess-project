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
import { type FlightModel, flightModel, orderAt, positionAt } from "./flight-view.js";
import {
  clockStateAt,
  type PresentationClock,
  presentationClock,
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
const lens = [
  ["caracara", "ridge", 201],
  ["caracara", "ridge", 311],
  ["peregrina", "sprint", 315],
  ["eleonora", "breakaway", 319],
] as const;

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
  const everyone = [...races.map((r) => () => r), ...lens.map((of) => () => race(...of))];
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
  });

  it("no post moves more than half its spacing in a frame, unless the camera itself swings", () => {
    let worst = 0;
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
          }
      });
    }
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

function clockAt(r: Race, row: number) {
  const clock = clockOf(r);
  return clockStateAt(clock, timeAtRow(clock, row));
}
