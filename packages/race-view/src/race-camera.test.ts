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
import { flightsOf, project, type RaceCamera } from "./race-camera.js";
import { CAMERA_MODES, type ShotPlan, shotCamera, shotPlan } from "./race-shots.js";
import {
  drawnHeight,
  drawnLateral,
  drawnMetres,
  type RaceStage,
  raceStage,
  runnerPoint,
} from "./race-stage.js";
import { POST_STRIDE, POSTS, trackMesh, visibleStretches } from "./track-mesh.js";
import { TRACK_FAR, TRACK_NEAR, trackPath, trackPoint } from "./track-path.js";

const content = loadSeasonContent(CURRENT_RULESET.version);
const engine = { generateField, freezeEntry, neutralFixtureEntry, simulateRace };
const SIZE = { width: 234, height: 507, top: 44 };
/** Close up, she is 42 px tall by this measure. */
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
function film(r: Race, plan: ShotPlan, clock: PresentationClock, fps = 60): Shot[] {
  return Array.from({ length: Math.ceil(clock.duration * fps) }, (_, i) => {
    const state = clockStateAt(clock, i / fps);
    const cam = shotCamera(plan, state, SIZE, false);
    const p = runnerPoint(r.stage, plan.stage.followed, state.row);
    const [x, y, depth] = project(cam, p.x, p.y, p.z);
    return { row: state.row, cam, x, y, depth };
  });
}
const finishOf = (model: FlightModel, lane: number) => model.tracks[lane]?.finishRow ?? model.rows;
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
        const mode = CAMERA_MODES[lane % 2] ?? "follow";
        for (const { row, cam, x, y } of film(
          { ...r, stage },
          shotPlan(stage, mode),
          clockOf(r, lane),
          10,
        )) {
          if (row > finishOf(r.model, lane)) continue;
          const at = `${r.name} ${mode} lane ${lane} row ${row}`;
          if (x < 30 || x > 204 || y < 60 || y > 480) expect.fail(`${at}: ${x}, ${y}`);
          for (const o of r.model.tracks) {
            const tall = o.lane === lane ? 0 : heightInPicture(stage, cam, o.lane, row);
            if (tall > TALLEST) expect.fail(`${at}: lane ${o.lane} is ${tall} px tall`);
          }
        }
      }
    });

  it("stays over the ground on a hill as steep as the steepest of the courses, and endless", () => {
    for (const { name, stage, lane, model } of races.slice(1, 5)) {
      const { path } = stage;
      const z = path.z.map((_, i) => i * path.step * 0.125);
      const plan = shotPlan({ ...stage, path: { ...path, z } }, "follow");
      for (let row = 0; row < finishOf(model, lane); row += 5) {
        const cam = shotCamera(plan, still(row), SIZE, false);
        // the steepest course goes up 0.12 m per metre
        const clear = cam.origin[2] - groundUnder(plan.stage.path, cam);
        expect(clear, `${name} row ${row}`).toBeGreaterThan(0);
      }
    }
  });

  it("an impact jumps a beat every 1/30 s, twice as far when it is twice as hard", () => {
    const [r] = demo;
    if (r === undefined) throw new Error("no demo");
    const plan = shotPlan(r.stage, "tv");
    const hit = (shake: number, shakeAmp: number) =>
      shotCamera(plan, { ...still(707), shake, shakeAmp }, SIZE, false).shake;
    expect(hit(SHAKE_S, 5)).toEqual([-1, 3]);
    expect(hit(SHAKE_S - 0.04, 5)).toEqual([2, -3]);
    expect(hit(SHAKE_S, 10)).toEqual([-2, 6]);
    expect(hit(0, 0)).toEqual([0, 0]);
  });

  it("knows when she takes off, falls and lands, and how long she is pushed out of a dive", () => {
    for (const r of demo) {
      const [flight] = flightsOf(r.model, r.lane, r.stage);
      if (flight === undefined) throw new Error("no flight");
      expect(flight.up).toBeGreaterThan(0);
      expect(flight.fall).toBeGreaterThan(flight.up);
      expect(flight.land).toBeGreaterThan(flight.fall);
      expect(drawnHeight(r.stage, r.lane, flight.fall)).toBe(flight.height);
      expect(drawnHeight(r.stage, r.lane, flight.land + 1)).toBe(0);
    }
  });

  it("no post moves more than half its spacing in a frame, unless the camera itself swings", () => {
    let worst = 0;
    let measured = 0;
    for (const r of demo) {
      const plan = shotPlan(r.stage, "follow");
      const shots = film(r, plan, clockOf(r));
      const { posts } = r.mesh;
      shots.forEach((b, i) => {
        const a = shots[i - 1];
        if (a === undefined || i % 2 === 1) return;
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
    const plan = shotPlan(r.stage, "tv");
    const costs: number[] = [];
    for (let row = 0; row < r.model.rows; row += 1) {
      const state = clockAt(r, row);
      const from = performance.now();
      const cam = shotCamera(plan, state, SIZE, false);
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

/** The height of the course at the point of its centre line nearest to the camera. */
function groundUnder(path: RaceStage["path"], { origin }: RaceCamera): number {
  let best = Number.POSITIVE_INFINITY;
  let nearest = 0;
  for (let i = 0; i < path.x.length; i++) {
    const dx = (path.x[i] ?? 0) - origin[0];
    const dy = (path.y[i] ?? 0) - origin[1];
    const d = dx * dx + dy * dy;
    if (d >= best) continue;
    best = d;
    nearest = i;
  }
  return path.z[nearest] ?? 0;
}

function clockAt(r: Race, row: number) {
  const clock = clockOf(r);
  return clockStateAt(clock, timeAtRow(clock, row));
}
