import type { FlightModel } from "./flight-view.js";
import { type ClockState, SHAKE_S } from "./presentation-clock.js";
import { drawnHeight, type RaceStage } from "./race-stage.js";

/**
 * What every camera of the pixel view is made of (carrera-grafica.md §4): where a point falls in the
 * picture, how the camera stands to have her where the shot wants her, and the impact's shake. Which
 * shot goes when is in `race-shots.ts`.
 */

/** How far past the line the finish shot stands, and how softly the camera stops there. */
export const LINE_PAST = 10;
const LINE_SOFT = 30;
/** Px the picture jumps by, a beat every 1/30 s, at the hardest impact. */
const SHAKES = [
  [-1, 3],
  [2, -3],
  [1, 2],
  [-1, -2],
  [1, 1],
] as const;
/**
 * Rows she takes off, starts to fall and lands (`up` −1: unknown), the band she falls from and the
 * rows of push after it (0: none).
 */
export type Flight = {
  up: number;
  fall: number;
  land: number;
  planned: boolean;
  height: number;
  band: number;
  surge: number;
};

/** The picture's size: the buffer, and the rows on top the strip covers. */
export type FrameSize = { width: number; height: number; top?: number };

export type Vec3 = readonly [number, number, number];

export type RaceCamera = FrameSize & {
  origin: Vec3;
  right: Vec3;
  up: Vec3;
  forward: Vec3;
  focal: number;
  /** The impact's shake: move the finished picture by these px. */
  shake: readonly [number, number];
  /** The impact's close-up: the whole scene at half resolution, drawn twice as big. */
  punch: boolean;
};

/** Her flights, from the log: the jumps without a takeoff are not here. */
export function flightsOf(model: FlightModel, lane: number, stage: RaceStage): Flight[] {
  const out: Flight[] = [];
  let up = -1;
  let fall = -1;
  let planned = false;
  const events = model.tracks[lane]?.events ?? [];
  for (const e of events) {
    const row = e.tick + 1;
    if (e.kind === "takeoff") up = row;
    else if (e.kind === "diveStart") {
      fall = row;
      planned = e.cause === "plan";
    } else if (e.kind === "touchdown") {
      if (fall < 0) fall = row;
      const height = drawnHeight(stage, lane, fall);
      const push = events.find((q) => q.kind === "dive" && q.tick === e.tick);
      const surge = push?.kind === "dive" ? push.surgeTicks : 0;
      out.push({ up, fall, land: row, planned, height, band: e.fromBand, surge });
      up = -1;
      fall = -1;
      planned = false;
    }
  }
  return out;
}

/** Follows her up to the line and stops softly just past it. */
export function stopAt(metres: number, end: number): number {
  const over = metres - (end - LINE_SOFT);
  if (over <= 0) return metres;
  if (over >= 2 * LINE_SOFT) return end;
  return metres - (over * over) / (4 * LINE_SOFT);
}

/** Turned to `yaw` (+ to the left) and `pitch` (+ up), without roll. */
function aim(cam: RaceCamera, yaw: number, pitch: number): void {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  cam.right = [c, s, 0];
  cam.forward = [-s * cp, c * cp, sp];
  cam.up = [s * sp, -c * sp, cp];
}

/**
 * A point of the world on the buffer: px from the left, px from the top and the depth in drawn
 * metres (≤ 0: behind the camera, and its px mean nothing). `focal / depth` is px per metre there.
 * It writes into `out` when given one, for who asks many times per frame.
 */
export function project(
  cam: RaceCamera,
  x: number,
  y: number,
  z: number,
  out: [number, number, number] = [0, 0, 0],
): [number, number, number] {
  const { origin: o, forward: f, right: r, up: u } = cam;
  const a = x - o[0];
  const b = y - o[1];
  const c = z - o[2];
  const depth = a * f[0] + b * f[1] + c * f[2];
  const d = Math.abs(depth) < 1e-6 ? 1e-6 : depth;
  out[0] = cam.width / 2 + (cam.focal * (a * r[0] + b * r[1] + c * r[2])) / d;
  out[1] = cam.height / 2 - (cam.focal * (a * u[0] + b * u[1] + c * u[2])) / d;
  out[2] = depth;
  return out;
}

/** Where a camera stands from what it looks at (radians), and where in the picture that goes (px). */
export type Sight = {
  distance: number;
  yaw: number;
  pitch: number;
  focal: number;
  x: number;
  y: number;
};

/** A camera without roll at `distance` from `target`, turned until it is at its place in the frame. */
export function lookAt(size: FrameSize, target: Vec3, sight: Sight): RaceCamera {
  const { distance, yaw, pitch, focal, x: sx, y: sy } = sight;
  const cam: RaceCamera = {
    ...size,
    origin: [0, 0, 0],
    right: [1, 0, 0],
    up: [0, 0, 1],
    forward: [0, 1, 0],
    focal,
    shake: [0, 0],
    punch: false,
  };
  aim(cam, yaw, -pitch);
  const f = cam.forward;
  cam.origin = [
    target[0] - distance * f[0],
    target[1] - distance * f[1],
    target[2] - distance * f[2],
  ];
  // it settles in three or four rounds
  let turn = yaw;
  let tilt = -pitch;
  for (let i = 0; i < 6; i++) {
    const [x, y] = project(cam, target[0], target[1], target[2]);
    turn -= Math.atan((x - sx) / focal) / Math.max(0.3, Math.cos(tilt));
    tilt -= Math.atan((y - sy) / focal);
    aim(cam, turn, tilt);
  }
  return cam;
}

/** The camera with the impact of the instant: its jumps, and the pixels twice as big. */
export function shaken(cam: RaceCamera, state: ClockState): RaceCamera {
  if (state.shake > 0) {
    cam.punch = true;
    const beat = Math.floor((SHAKE_S - state.shake) * 30);
    // a shake longer than the usual one starts earlier in the round
    const n = SHAKES.length;
    const [x, y] = SHAKES[((beat % n) + n) % n] ?? [0, 0];
    cam.shake = [Math.round((x * state.shakeAmp) / 5), Math.round((y * state.shakeAmp) / 5)];
  }
  return cam;
}
