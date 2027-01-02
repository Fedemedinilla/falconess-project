import { loadSeasonContent } from "@falconess/content";
import type { RaceEvent } from "@falconess/schema";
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
import { SHAKE_S } from "./presentation-clock.js";
import { flightsOf, project } from "./race-camera.js";
import {
  blendShots,
  CAMERA_MODES,
  cutsOf,
  frameOf,
  PEEKS,
  type Shot,
  shotAt,
  shotCamera,
  shotPlan,
  TV,
  trailing,
} from "./race-shots.js";
import { drawnHeight, raceStage, runnerPoint } from "./race-stage.js";
import { trackPath, trackPoint } from "./track-path.js";

const content = loadSeasonContent(CURRENT_RULESET.version);
const engine = { generateField, freezeEntry, neutralFixtureEntry, simulateRace };
const ctx = { ruleset: CURRENT_RULESET, content };

const races = (
  [
    ["peregrina", "sprint", 7100],
    ["peregrina", "sprint", 19028],
    ["caracara", "open-sky", 1],
    ["cernicala", "ridge", 2],
    ["alcotana", "steps", 3],
    ["eleonora", "canyon", 4],
    ["peregrina", "circuit", 7],
    ["peregrina", "breakaway", 1],
    ["caracara", "overlook", 1],
    ["cernicala", "crossing", 1],
  ] as const
).map(([id, course, n]) => {
  const { name, log, player } = demoRace(engine, ctx, id, course, n);
  const model = flightModel(log);
  if (model === null) throw new Error(name);
  const stage = raceStage(model, trackPath(log.geometry), player);
  const flights = flightsOf(model, player, stage);
  return { name: `${id}/${course}/${n}`, model, stage, player, flights };
});

describe("race shots", () => {
  it.each(races)("$name: no dive is announced", ({ model, stage, player, flights }) => {
    // the same race up to each dive of hers, and there she stays up for four seconds more
    for (const f of flights.filter((q) => q.planned)) {
      const tracks = model.tracks.map((t) => {
        if (t.lane !== player) return t;
        const later = (e: RaceEvent) =>
          e.tick + 1 >= f.fall && e.tick + 1 <= f.land + 60 ? { ...e, tick: e.tick + 60 } : e;
        return { ...t, events: t.events.map(later) };
      });
      const other = raceStage({ ...model, tracks }, stage.path, player);
      for (const mode of ["follow", "tv"] as const) {
        const [a, b] = [shotPlan(stage, mode), shotPlan(other, mode)];
        const end = f.fall - (mode === "tv" ? PEEKS.comeBack : 0);
        for (const wide of [true, false])
          for (let r = 0; r < end; r += 0.5) expect(shotAt(a, r, wide)).toEqual(shotAt(b, r, wide));
        // and it is a real test: right after, they part
        if (mode === "tv")
          expect(shotAt(a, f.fall + 2, true)).not.toEqual(shotAt(b, f.fall + 2, true));
      }
    }
  });

  it.each(races)("$name: follow never cuts and never jerks", ({ model, stage }) => {
    const plan = shotPlan(stage, "follow");
    expect(cutsOf(plan)).toEqual([]);
    for (const wide of [true, false])
      for (let r = 1; r < model.rows; r++) {
        const [a, b, c] = [r - 1, r, r + 1].map((q) => shotAt(plan, q, wide)) as [Shot, Shot, Shot];
        // degrees in a row, and how much that changes from one row to the next
        expect(Math.abs(b.elevation - a.elevation)).toBeLessThan(wide ? 1.2 : 1.6);
        expect(Math.abs(c.elevation - 2 * b.elevation + a.elevation)).toBeLessThan(0.16);
        expect(Math.abs(c.azimuth - 2 * b.azimuth + a.azimuth)).toBeLessThan(0.3);
      }
  });

  it.each(races)("$name: television gives each shot its time", ({ model, stage }) => {
    const { takes } = shotPlan(stage, "tv");
    for (let k = 1; k < takes.length; k++) {
      const [a, b] = [takes[k - 1], takes[k]];
      if (a === undefined || b === undefined) throw new Error("no take");
      expect(b.name).not.toBe(a.name);
      // only her own takeoff and dive may break a shot short
      if (b.name !== "dive" && b.name !== "air")
        expect(b.from - a.from).toBeGreaterThanOrEqual(a.name === "drone" ? 40 : 30);
      expect(b.from).toBeLessThan(model.rows);
    }
    expect(takes.some((t) => t.name === "near")).toBe(true);
    // it cuts only to her takeoff and to her dive; the way back is always a glide
    for (const t of takes) if (t.cut) expect(["air", "dive"]).toContain(t.name);
    const plan = shotPlan(stage, "tv");
    const cuts = cutsOf(plan);
    for (const wide of [true, false])
      for (let r = 1; r < model.rows; r++) {
        if (cuts.some((c) => Math.abs(c - r) <= 2)) continue;
        const [a, b] = [shotAt(plan, r - 1, wide), shotAt(plan, r, wide)];
        expect(Math.abs(b.elevation - a.elevation)).toBeLessThan(3.5);
        expect(Math.abs(b.azimuth - a.azimuth)).toBeLessThan(3);
      }
  });

  it.each(races)("$name: the lens is never under the ground", ({ model, stage, player }) => {
    for (const mode of ["follow", "tv"] as const) {
      const plan = shotPlan(stage, mode);
      for (const wide of [true, false])
        for (let r = 0; r < model.rows; r++) {
          const s = shotAt(plan, r, wide);
          const at = s.height * (1 - s.hold) + drawnHeight(stage, player, r) * s.hold;
          const lens = at + s.distance * Math.sin((s.elevation * Math.PI) / 180);
          expect(lens).toBeGreaterThan(Math.min(at, 6) - 1e-6);
        }
    }
  });

  it("a move starts and ends at rest, in its time, and does not overshoot", () => {
    const out = trailing(
      new Float64Array(200).map((_, i) => (i < 50 ? 0 : 1)),
      30,
    );
    expect(out[49]).toBe(0);
    expect(out[52]).toBeLessThan(0.002);
    expect(out[50 + 30]).toBeCloseTo(0.5, 1);
    expect(out[50 + 60]).toBeCloseTo(1, 9);
    expect(Math.max(...out)).toBeLessThanOrEqual(1 + 1e-9);
  });

  it("from the shot that follows her to the sky she does not go up and come back", () => {
    for (const { air, sky } of [TV.wide, TV.tall])
      for (const hers of [20, 54]) {
        // how high over what it looks at she is, in the picture
        const over = Array.from({ length: 41 }, (_, i) => {
          const s = blendShots(air, sky, i / 40);
          return (hers - s.height * (1 - s.hold) - hers * s.hold) * s.scale;
        });
        const [from = 0, to = 0] = [over[0], over.at(-1)];
        expect(Math.max(...over)).toBeLessThanOrEqual(Math.max(from, to) + 3);
        expect(Math.min(...over)).toBeGreaterThanOrEqual(Math.min(from, to) - 3);
      }
  });

  it("the place across the frame reads only the past", () => {
    const a = new Float64Array(100).map((_, i) => Math.sin(i));
    const b = a.map((q, i) => (i < 60 ? q : 9));
    expect([...trailing(a, 20)].slice(0, 60)).toEqual([...trailing(b, 20)].slice(0, 60));
  });
});

/** An instant without pause nor shake. */
const still = (row: number) => ({
  ...{ row, slow: false, skill: null, impact: false, shake: 0, shakeAmp: 0 },
});
/** Upright and lying down, as the page asks for them: an iPhone X, and one with the controls open. */
const buffers = [
  { width: 234, height: 507, top: 44, wide: false },
  { width: 234, height: 300, top: 44, wide: false },
  { width: 609, height: 281, top: 30, wide: true },
  { width: 300, height: 281, top: 30, wide: true },
];

describe("the camera of a shot", () => {
  // who is followed stands in the player's place: any of the eight gets the same care
  it.each(races)("$name: any of the eight stays in the picture, over the ground", (r) => {
    for (const { lane, finishRow } of r.model.tracks) {
      const stage = raceStage(r.model, r.stage.path, r.player, lane);
      for (const mode of CAMERA_MODES) {
        const plan = shotPlan(stage, mode);
        for (const size of buffers)
          for (let row = 0; row < finishRow; row += lane === r.player ? 3 : 17) {
            const cam = shotCamera(plan, still(row), size, size.wide);
            const p = runnerPoint(stage, lane, row);
            const [x, y, depth] = project(cam, p.x, p.y, p.z);
            const at = `${mode} lane ${lane} row ${row} of ${size.width}: ${x}, ${y}, ${depth}`;
            if (depth < 40 || x < size.width * 0.2 || x > size.width * 0.8) expect.fail(at);
            if (y < size.top + 20 || y > size.height - 15) expect.fail(at);
            if (cam.origin[2] - p.z + drawnHeight(stage, lane, row) < 2) expect.fail(`low: ${at}`);
          }
      }
    }
  });

  it.each(races)(
    "$name: the follow camera shows more of what is ahead than of what is behind",
    (r) => {
      for (const { lane, finishRow } of r.model.tracks) {
        const stage = raceStage(r.model, r.stage.path, r.player, lane);
        const plan = shotPlan(stage, "follow");
        for (const wide of [false, true])
          for (let row = 0; row < finishRow; row += 17) {
            const { x } = shotAt(plan, row, wide);
            if (x > 0.43 || x < 0.25) expect.fail(`lane ${lane} row ${row}: ${x}`);
          }
      }
    },
  );

  it.each(races)("$name: nobody covers the picture", ({ model, stage, player }) => {
    for (const mode of CAMERA_MODES) {
      const plan = shotPlan(stage, mode);
      for (const size of buffers.filter((_, i) => i % 2 === 0))
        for (let row = 0; row < model.rows; row += 2) {
          const cam = shotCamera(plan, still(row), size, size.wide);
          for (const t of model.tracks) {
            const p = runnerPoint(stage, t.lane, row);
            const [x, y, depth] = project(cam, p.x, p.y, p.z);
            const tall = (6 * cam.focal) / depth;
            const seen = depth > 1 && x > 0 && x < size.width && y > 0 && y - tall < size.height;
            if (t.lane !== player && seen && tall > 90)
              expect.fail(`${mode} row ${row}: lane ${t.lane} is ${tall} px tall`);
          }
        }
    }
  });

  it("has the line in the picture when she crosses it, and lets her go", () => {
    for (const { model, stage, player } of races)
      for (const mode of CAMERA_MODES) {
        const plan = shotPlan(stage, mode);
        const finish = model.tracks[player]?.finishRow ?? 0;
        for (const size of buffers.filter((_, i) => i % 2 === 0)) {
          const at = (row: number) => shotCamera(plan, still(row), size, size.wide);
          const line = trackPoint(stage.path, stage.path.length, 0);
          const [x, y] = project(at(finish), line.x, line.y, line.z);
          expect(x).toBeGreaterThan(0);
          expect(x).toBeLessThan(size.width);
          expect(y).toBeLessThan(size.height);
        }
      }
  });

  it("the whole screen chooses the shot, and a px of the buffer is never under half of hers", () => {
    expect(frameOf(375, 812)).toEqual({ px: 812 / 507, wide: false });
    expect(frameOf(812, 375)).toEqual({ px: 812 / 609, wide: true });
    expect(frameOf(1280, 800)).toEqual({ px: 1280 / 609, wide: true });
    expect(frameOf(10, 10).px).toBe(0.5);
  });

  it("an impact shakes both, and only the television doubles its pixels", () => {
    const [r] = races;
    if (r === undefined) throw new Error("no race");
    const hit = { ...still(707), shake: SHAKE_S, shakeAmp: 5 };
    const size = { width: 234, height: 507, top: 44 };
    const seen = (mode: "follow" | "tv") => shotCamera(shotPlan(r.stage, mode), hit, size, false);
    expect(seen("follow")).toMatchObject({ shake: [-1, 3], punch: false });
    expect(seen("tv")).toMatchObject({ shake: [-1, 3], punch: true });
  });
});
