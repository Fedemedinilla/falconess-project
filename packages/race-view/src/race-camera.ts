import { type FlightModel, orderAt } from "./flight-view.js";
import { type ClockState, SHAKE_S } from "./presentation-clock.js";
import {
  atRow,
  BAND_HEIGHT,
  drawnHeight,
  drawnLateral,
  drawnMetres,
  type RaceStage,
  rounded,
  smoothstep,
} from "./race-stage.js";
import { DRAWN_SCALE, groundZ, headingAt, trackPoint } from "./track-path.js";

/**
 * The camera of the pixel view (carrera-grafica.md §4), a pure function of the instant: the state
 * of the presentation clock and the race. Its shots are those of the approved clips, with their
 * numbers, tied to what the log says of the runner it follows (her place, her climbs, her dives
 * and hops, the final and her finish) instead of to the rows of one race.
 *
 * Between shots it glides; it only cuts at `cuts`. Its angle is measured from the way the course
 * goes under her, so she runs to the right of the picture on every curve.
 */

/** The camera looks at her from up to this much above or below. */
export const ELEVATION_MAX_DEG = 34;
/** The buffer the approved numbers were framed on, and its strip on top. */
const FRAME = { width: 234, height: 507, top: 44 };

/** Distance, azimuth and elevation (degrees), focal length (px) and where she is in the frame. */
type Rig = readonly [number, number, number, number, number, number];

const OPEN: Rig = [78, 62, 31, 250, 140, 222];
const OPEN_END: Rig = [38, 38, 20, 335, 112, 196];
const CHASE: Rig = [49, 31, 17, 352, 150, 330];
const TAKEOFF: Rig = [50, 13, -14, 345, 92, 210];
const FLIGHT: Rig = [74, 33, -26, 330, 60, 112];
const FLIGHT_END: Rig = [74, 25, -26, 330, 84, 100];
/** The approved clip only flies in the top band: lower down the camera stays closer and over her. */
const FLIGHT_LOW: Rig = [50, 30, 6, 350, 96, 235];
const DIVE: Rig = [48, 38, ELEVATION_MAX_DEG, 345, 96, 168];
const IMPACT: Rig = [44, 31, 17, 350, 106, 330];
const AWAY: Rig = [45, 30, 20, 358, 170, 328];
const HOME: Rig = [38.5, 33, 15, 352, 164, 338];
const HOME_WIDE: Rig = [55, 43, 16.5, 350, 170, 330];
const LINE: Rig = [84, 56, 11, 560, 120, 352];
/** The shot of the finish: from her crossing on it stays where it is. */
const FINISH: Rig = [84, 52, 13, 410, 104, 352];

/** Rows of an open shot at the start, and in her first long flight. */
const START_ROWS = 24;
const OPEN_ROWS = 20.5;
/** The flight gets one if she stays up this many rows after `OPEN_AFTER` rows of climb. */
const OPEN_AFTER = 42;
const OPEN_NEEDS = 45;
/** No sooner than this, or it comes on top of the one at the start. */
const OPEN_FROM = 200;
/** The camera takes from this many rows before a dive to this many into it to get above her. */
const OVER_BEFORE = 12;
const OVER_AFTER = 1.5;
/** How far she slides across the frame (px) between chasing in the last place and leading. */
const SLIDE_CHASE = 58;
const SLIDE_HOME = 54;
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
 * Between the camera and the ground under it: on the ground, and in the air. From under the
 * lowest band it would look up from behind the near fence, with hardly any track in the picture.
 */
const CAMERA_CLEAR = 5;
const CAMERA_CLEAR_AIR = 18;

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

export type CameraPlan = {
  readonly stage: RaceStage;
  /** The runner it follows: the stage's. */
  readonly lane: number;
  readonly reduced: boolean;
  /** Px she gets ahead of the camera out of a dive: her own (30 Peregrina, 14, 6). */
  readonly lag: number;
  /** Rows where the picture cuts to another shot; everywhere else it glides. */
  readonly cuts: readonly number[];
  /** First row of the open shot in her flight (−1: none). */
  readonly open: number;
  readonly flights: readonly Flight[];
  /** Her metres and her place (0 the first, 1 the last), rounded, one per half row. */
  readonly metres: Float64Array;
  readonly place: Float64Array;
};

export type CameraPlanOptions = {
  /** «Reducir movimiento»: no open shots, no swing in the dives, no push and no shake. */
  reduced: boolean;
  /** Px she gets ahead of the camera out of a dive (carrera-grafica.md §4). */
  lag?: number;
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

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const blend = (a: Rig, b: Rig, t: number): Rig => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
  mix(a[3], b[3], t),
  mix(a[4], b[4], t),
  mix(a[5], b[5], t),
];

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

/** What the camera needs to know of the race, once per stage and setting. */
export function cameraPlan(stage: RaceStage, options: CameraPlanOptions): CameraPlan {
  const { reduced } = options;
  const { model, followed: lane } = stage;
  const n = model.rows * 2 + 1;
  const metres = new Float64Array(n).map((_, i) => drawnMetres(stage, lane, i / 2));
  const last = Math.max(1, model.tracks.length - 1);
  const place = new Float64Array(n).map((_, i) => orderAt(model, i / 2).indexOf(lane) / last);
  const flights = flightsOf(model, lane, stage);
  const long = flights.find(
    (f) => f.up + OPEN_AFTER >= OPEN_FROM && f.fall - f.up >= OPEN_AFTER + OPEN_NEEDS,
  );
  const open = long === undefined || reduced ? -1 : long.up + OPEN_AFTER;
  return {
    stage,
    lane,
    reduced,
    lag: options.lag ?? 14,
    cuts: open < 0 ? [] : [open, open + OPEN_ROWS],
    open,
    flights,
    metres: rounded(metres, 3),
    place: rounded(place, 20),
  };
}

/** Follows her up to the line and stops softly just past it. */
export function stopAt(metres: number, end: number): number {
  const over = metres - (end - LINE_SOFT);
  if (over <= 0) return metres;
  if (over >= 2 * LINE_SOFT) return end;
  return metres - (over * over) / (4 * LINE_SOFT);
}

/** The push of her hops: a kick that comes and goes, and how far she darts ahead (0..1). */
function hopPush(plan: CameraPlan, row: number): { kick: number; dart: number } {
  const t = plan.stage.model.tracks[plan.lane];
  if (t === undefined || plan.reduced) return { kick: 0, dart: 0 };
  let kick = 0;
  let dart = 0;
  for (const [from] of t.hops) {
    const k = row - from;
    if (k < 0) break;
    if (k >= 12) continue;
    kick = Math.max(kick, smoothstep(0, 1.2, k) * (1 - smoothstep(2.5, 9, k)));
    dart += smoothstep(0, 6, k) * (1 - smoothstep(5.5, 12, k));
  }
  return { kick, dart };
}

/** The shot at `row`, before the pushes: the approved rigs, one glided over the other. */
function rigAt(plan: CameraPlan, row: number, height: number): Rig {
  const { stage, lane, reduced, open } = plan;
  const { model } = stage;
  if (open >= 0 && row >= open && row < open + OPEN_ROWS)
    return blend(OPEN, OPEN_END, ((row - open) / OPEN_ROWS) ** 0.8);

  // on the ground: the chase, the home straight and the line
  const finish = model.tracks[lane]?.finishRow ?? model.rows;
  const final = (model.finalStartMm * DRAWN_SCALE) / 1000;
  const back = atRow(plan.place, row);
  const slid = (r: Rig, px: number): Rig => [r[0], r[1], r[2], r[3], r[4] - back * px, r[5]];
  const home = smoothstep(final + 60, final + 330, atRow(plan.metres, row));
  let rig = blend(slid(CHASE, SLIDE_CHASE), slid(HOME, SLIDE_HOME), home);
  if (!reduced) {
    rig = blend(rig, HOME_WIDE, smoothstep(finish - 47, finish - 30, row));
    rig = blend(rig, LINE, smoothstep(finish - 38, finish - 14, row));
    if (row < START_ROWS) rig = blend(OPEN, rig, (Math.max(row, 0) / START_ROWS) ** 0.8);
  }
  rig = blend(rig, FINISH, smoothstep(finish - 14, finish + 4, row));

  // in the air: under her, with the open wing against the sky
  const flight = plan.flights.find((f) => row < f.land + 1);
  if (height > 0) {
    const up = flight?.up ?? row;
    const fall = flight?.fall ?? row;
    const from = open >= up && open < fall ? open + OPEN_ROWS : up + 8;
    const q = smoothstep(from, Math.max(from + 20, fall - OVER_BEFORE), row);
    let air = blend(FLIGHT, FLIGHT_END, q);
    if (row < open || open < up) air = blend(TAKEOFF, air, smoothstep(from, from + 26, row));
    if (!reduced) {
      // she surges and bobs: a flight is never still
      const bob =
        smoothstep(from, from + 6, row) *
        (1 - smoothstep(fall - OVER_BEFORE - 5, fall - OVER_BEFORE, row));
      const t = (row - from) / 15;
      const dx = 13 * Math.sin(t * 2.3 + 0.6) + 4 * Math.sin(t * 5.1);
      const dy = 7 * Math.sin(t * 3.1) + 2.5 * Math.sin(t * 7.3);
      air = [air[0], air[1], air[2], air[3], air[4] + bob * dx, air[5] + bob * dy];
    }
    air = blend(FLIGHT_LOW, air, smoothstep(BAND_HEIGHT[1], BAND_HEIGHT[3], height));
    rig = blend(rig, air, smoothstep(0, 40, height));
  }

  // the dives she plans: over her, down with her, and she gets away from the camera
  for (const f of plan.flights) {
    if (!f.planned || reduced || row < f.fall - OVER_BEFORE - 5 || row > f.land + 48) continue;
    const top = Math.min(f.fall + OVER_AFTER, f.land - 4);
    const start = Math.min(f.fall - OVER_BEFORE, top - OVER_BEFORE - OVER_AFTER);
    const high = blend(IMPACT, DIVE, Math.min(1, f.height / 54));
    let dive = blend(high, IMPACT, smoothstep(top - 0.2, f.land - 0.4, row));
    dive = blend(dive, slid(AWAY, SLIDE_HOME), smoothstep(f.land + 2.5, f.land + 12.5, row));
    const k = row - f.land;
    const lag = plan.lag * smoothstep(3.5, 7.5, k) * (1 - smoothstep(10, 24, k));
    const kick = k >= 0 && k < 12 ? 1 - 0.1 * Math.exp(-k / 1.75) : 1;
    dive = [dive[0] * kick, dive[1], dive[2], dive[3], dive[4] + lag, dive[5]];
    const gone = smoothstep(f.land + 20, f.land + 45, row);
    rig = blend(rig, dive, smoothstep(start, top, row) * (1 - gone));
  }
  return rig;
}

const RAD = Math.PI / 180;
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vec3): Vec3 => {
  const h = Math.sqrt(dot(a, a));
  return [a[0] / h, a[1] / h, a[2] / h];
};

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

/** A turn of the picture that leaves `target` where it was. */
function lean(cam: RaceCamera, target: Vec3, sx: number, sy: number, roll: number): void {
  const c = Math.cos(roll);
  const s = Math.sin(roll);
  const turned = (a: Vec3, b: Vec3, k: number): Vec3 => [
    c * a[0] + k * b[0],
    c * a[1] + k * b[1],
    c * a[2] + k * b[2],
  ];
  const { right, up } = cam;
  cam.right = turned(right, up, s);
  cam.up = turned(up, right, -s);
  const [x, y] = project(cam, target[0], target[1], target[2]);
  const a = (x - sx) / cam.focal;
  const b = (y - sy) / cam.focal;
  const f = cam.forward;
  const r = cam.right;
  const u = cam.up;
  cam.forward = unit([
    f[0] + a * r[0] - b * u[0],
    f[1] + a * r[1] - b * u[1],
    f[2] + a * r[2] - b * u[2],
  ]);
  const g = cam.forward;
  const d = dot(r, g);
  cam.right = unit([r[0] - g[0] * d, r[1] - g[1] * d, r[2] - g[2] * d]);
  const w = cam.right;
  cam.up = [w[1] * g[2] - w[2] * g[1], w[2] * g[0] - w[0] * g[2], w[0] * g[1] - w[1] * g[0]];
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

/** The camera at an instant: the same state of the clock gives the same picture. */
export function cameraAt(plan: CameraPlan, state: ClockState, size: FrameSize): RaceCamera {
  const { stage, lane, reduced } = plan;
  const { path } = stage;
  const { row } = state;
  const height = drawnHeight(stage, lane, row);
  const { kick, dart } = hopPush(plan, row);
  let [distance, azimuth, elevation, focal, sx, sy] = rigAt(plan, row, height);
  distance *= 1 - 0.165 * kick;
  focal *= 1 - 0.1 * kick;

  // on a buffer of another shape she keeps her place in what the strip leaves free
  const { width, top = FRAME.top } = size;
  const wider = Math.min(1.35, Math.max(1, width / 260));
  sx = width / 2 + (sx - FRAME.width / 2) * wider;
  sy = top + ((sy - FRAME.top) * (size.height - top)) / (FRAME.height - FRAME.top);

  const s = stopAt(atRow(plan.metres, row), path.length + LINE_PAST) - dart;
  const p = trackPoint(
    path,
    s,
    drawnLateral(stage, lane, row),
    height + 3 * (1 - smoothstep(0, 40, height)),
  );
  const target: Vec3 = [p.x, p.y, p.z];
  const heading = headingAt(path, s);
  const yaw = heading + azimuth * RAD;
  // never under the ground, neither hers nor the one below the camera
  const under = Math.max(groundZ(path, s), groundZ(path, s + distance * Math.sin(azimuth * RAD)));
  const clear = mix(CAMERA_CLEAR, CAMERA_CLEAR_AIR, smoothstep(0, 20, height));
  const lowest = -Math.asin(Math.min(1, Math.max(-1, (p.z - under - clear) / distance)));
  const limit = ELEVATION_MAX_DEG * RAD;
  const pitch = Math.min(limit, Math.max(-limit, lowest, elevation * RAD));

  const cam = lookAt({ ...size, top }, target, { distance, yaw, pitch, focal, x: sx, y: sy });
  if (kick > 0) lean(cam, target, sx, sy, 1.7 * kick * RAD);
  return reduced ? cam : shaken(cam, state);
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
    const [x, y] = SHAKES[beat % SHAKES.length] ?? [0, 0];
    cam.shake = [Math.round((x * state.shakeAmp) / 5), Math.round((y * state.shakeAmp) / 5)];
  }
  return cam;
}
