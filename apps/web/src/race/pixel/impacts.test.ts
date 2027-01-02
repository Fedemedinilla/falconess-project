import {
  flightModel,
  impactsOf,
  project,
  raceStage,
  type Spray,
  shotCamera,
  shotPlan,
  sprayAt,
  trackPath,
  trackPoint,
} from "@falconess/race-view";
import { describe, expect, it } from "vitest";
import { DEMO_RACES } from "../demo";
import { addMark, addSpray, MARK_CORNERS, MARK_SIZE, SPRAY_SIZE, SPRAYS } from "./impacts";
import { Batch } from "./runners";

const { log, player } = DEMO_RACES[7100]();
const model = flightModel(log);
if (model === null) throw new Error("no flights");
const path = trackPath(log.geometry);
const stage = raceStage(model, path, player);
const [impact] = impactsOf(
  stage,
  model.tracks.map((t) => (t.lane === player ? "rayo" : null)),
);
if (impact === undefined) throw new Error("no impact");
const SIZE = { width: 234, height: 507, top: 44 };
const STILL = { slow: false, skill: null, impact: false, shake: 0, shakeAmp: 0 };
const spray = new Batch(SPRAYS, SPRAY_SIZE);
const marks = new Batch(MARK_CORNERS, MARK_SIZE);
const pieces: Spray[] = [];

const thrown = (
  mode: "follow" | "tv",
  seconds: number,
  shake: readonly [number, number] = [0, 0],
) => {
  const row = impact.row + seconds * 15;
  const cam = shotCamera(shotPlan(stage, mode), { row, ...STILL }, SIZE, false);
  spray.count = 0;
  addSpray(spray, path, cam, impact, seconds, false, shake, pieces);
  return Array.from({ length: spray.count }, (_, i) =>
    Array.from(spray.data.subarray(i * SPRAY_SIZE, (i + 1) * SPRAY_SIZE)),
  );
};

describe("the impact in the lists of the video card", () => {
  it("is in the picture, in whole px, in every camera", () => {
    for (const mode of ["follow", "tv"] as const) {
      const all = thrown(mode, 0.2);
      expect(all.length, mode).toBeGreaterThan(20);
      for (const [x = 0.5, y = 0.5, w = 0, h = 0] of all) {
        expect([x, y, w, h].every(Number.isInteger)).toBe(true);
        expect(Math.min(w, h)).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it("a clod keeps its colour, and its side of her, when the dust before it is gone", () => {
    const seen = new Map<number, string>();
    for (let seconds = 0.1; seconds < 1.3; seconds += 1 / 60) {
      const cam = shotCamera(shotPlan(stage, "follow"), { row: impact.row, ...STILL }, SIZE, false);
      // a frame as wide as it takes to have them all
      cam.width = 1e6;
      cam.height = 1e6;
      spray.count = 0;
      addSpray(spray, path, cam, impact, seconds, false, [3e5, 3e5], pieces);
      const drawn = Array.from({ length: spray.count }, (_, i) =>
        spray.data.subarray(i * SPRAY_SIZE, (i + 1) * SPRAY_SIZE),
      ).filter((p) => p[5] === 1);
      const clods: Spray[] = [];
      clods.length = sprayAt(impact, seconds, false, clods);
      const flying = clods.filter((c) => c.kind !== "dust");
      expect(drawn).toHaveLength(flying.length);
      flying.forEach((c, i) => {
        const p = trackPoint(path, c.along, c.lateral, c.up);
        const side = (drawn[i]?.[4] ?? 0) > project(cam, p.x, p.y, p.z)[2];
        const look = `${drawn[i]?.[6]} ${side}`;
        expect(seen.get(c.piece) ?? look).toBe(look);
        seen.set(c.piece, look);
      });
    }
    expect(seen.size).toBeGreaterThan(40);
  });

  it("shakes with the track", () => {
    const [still, moved] = [thrown("follow", 0.2), thrown("follow", 0.2, [3, -2])];
    expect(moved[0]?.slice(0, 2)).toEqual([(still[0]?.[0] ?? 0) + 3, (still[0]?.[1] ?? 0) - 2]);
  });

  it("draws nothing before it", () => {
    expect(thrown("follow", -1)).toEqual([]);
    marks.count = 0;
    expect(addMark(marks, path, stage, impact, -1, impact.row - 1)).toBe(false);
    expect(marks.count).toBe(0);
  });

  it("the mark lies on the turf, corner by corner", () => {
    marks.count = 0;
    expect(addMark(marks, path, stage, impact, 5, impact.row + 75)).toBe(true);
    expect(marks.count).toBe(MARK_CORNERS);
    for (let i = 0; i < MARK_CORNERS; i++) {
      const [x = 0, y, z = 0, s = 0, v = 0] = marks.data.subarray(i * MARK_SIZE);
      const p = trackPoint(path, impact.along + s, impact.lateral + v);
      for (const [a, b] of [
        [x, p.x],
        [y, p.y],
        [z, p.z],
      ])
        expect(a).toBeCloseTo(b ?? 0, 2);
    }
  });
});
