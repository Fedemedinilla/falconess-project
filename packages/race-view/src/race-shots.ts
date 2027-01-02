import { orderAt } from "./flight-view.js";
import type { ClockState } from "./presentation-clock.js";
import {
  type Flight,
  type FrameSize,
  flightsOf,
  LINE_PAST,
  lookAt,
  type RaceCamera,
  shaken,
  stopAt,
} from "./race-camera.js";
import { atRow, drawnHeight, drawnLateral, drawnMetres, type RaceStage } from "./race-stage.js";
import { DRAWN_SCALE, groundZ, headingAt, trackPoint } from "./track-path.js";

/**
 * The three cameras the viewer can choose (owner, 2027-01-01): «Seguimiento», which glides between
 * the ground and the sky, and «Televisiva», which watches from a drone and comes close when
 * something happens to her. Both keep her in the picture, and both know the upright screen from
 * the wide one.
 *
 * The race is already run when it is shown, so the camera could announce what is coming. It never
 * does: a move starts with the thing that causes it, not before. What is ahead is only read to
 * leave something undone — not to swing for a flight that ends at once, not to cut away and back —
 * and that is listed in `PEEKS`. `race-shots.test.ts` hides the future and asks for the same shot.
 */
export const CAMERA_MODES = ["follow", "tv"] as const;
export type CameraMode = (typeof CAMERA_MODES)[number];

/** Distance, angles (degrees), px per drawn metre at the target, her place in what the strip leaves free. */
export type Shot = {
  distance: number;
  azimuth: number;
  elevation: number;
  scale: number;
  /** 0..1 of the width and of the height. */
  x: number;
  y: number;
  /** What it looks at: this height over the ground (0) or her own (1). */
  height: number;
  hold: number;
};

/** The rows ahead each rule may read, and what for. */
export const PEEKS = {
  /** A flight shorter than this does not move the camera. */
  shortFlight: 45,
  /** It does not go back to the drone if it would have to come back within this. */
  comeBack: 22,
} as const;

const shot = (
  distance: number,
  azimuth: number,
  elevation: number,
  scale: number,
  y: number,
  height: number,
  hold = 0,
  x = 0.5,
): Shot => ({ distance, azimuth, elevation, scale, x, y, height, hold });

/** The stills the owner chose: 2 and 7 wide; 1 with some of 2, and 11, upright. */
export const FOLLOW = {
  wide: { ground: shot(150, 30, 3, 2.9, 0.55, 26), air: shot(112, 28, -11, 3.1, 0.495, 31) },
  tall: {
    ground: shot(125, 30, 5, 3.6, 0.58, 24),
    air: shot(112, 28, -9, 3.65, 0.58, 30),
    action: shot(96, 60, 6, 4.3, 0.6, 20),
  },
} as const;
/**
 * The drone between 8 and 12; «Hoy» on the ground and in the air; her dive, and it from ahead.
 * While she flies, the calm shot is the one of 7: going back to the drone turned the picture 45° at
 * once, and that cut was the only one that broke it (owner, 2027-01-01).
 */
export const TV = {
  wide: {
    drone: shot(140, 30, 21, 3, 0.62, 20),
    sky: FOLLOW.wide.air,
    near: shot(52, 31, 15, 7, 0.72, 0, 1),
    air: shot(74, 30, -24, 5, 0.42, 0, 1, 0.42),
    dive: shot(56, 36, 20, 6.4, 0.5, 0, 1, 0.42),
  },
  tall: {
    drone: shot(140, 30, 22, 3.5, 0.52, 20),
    sky: FOLLOW.tall.air,
    near: shot(52, 31, 15, 7, 0.68, 0, 1),
    air: shot(74, 30, -24, 4.8, 0.46, 0, 1, 0.42),
    dive: shot(62, 58, 12, 6, 0.52, 0, 1),
  },
} as const;

/** Rows a move of the follow camera takes, from rest to rest: two seconds and a bit. */
const SETTLE = 34;
/** Rows her dive keeps the picture after she lands. */
const AFTER_DIVE = 26;
/** Television: rows of a glide, of the shortest close shot and of the shortest stay of the drone. */
const GLIDE = 20;
const GLIDE_CALM = 34;
const CLOSE = 48;
const CALM = 42;
/** Rows of drone with nothing to come close for: then it comes close anyway. */
const LULL = 105;
/** A rival's dive counts if she lands this near her (drawn metres). */
const BESIDE = 40;
/** The last drawn metres before the line, seen from close. */
const HOME = 300;
/** Across the frame: how far from the last place to the first. */
const SLIDE = 0.3;
/**
 * The follow camera shows what is ahead of her: the track she has run says nothing (owner,
 * 2027-01-02). Her place when she is in the middle of the field, and from the last place to the first.
 */
const AHEAD = 0.34;
const AHEAD_SLIDE = 0.16;

type Name = "drone" | "sky" | "near" | "air" | "dive";
type Take = { from: number; name: Name; cut: boolean };

export type ShotPlan = {
  readonly stage: RaceStage;
  readonly mode: CameraMode;
  /** One per half row, every one of them of the past only. */
  readonly place: Float64Array;
  readonly air: Float64Array;
  readonly action: Float64Array;
  readonly takes: readonly Take[];
};

/**
 * The mean of a target over the `rows` before each one, with a bell: a step becomes a move that
 * starts and ends at rest in that time, never overshoots, and reads only the past.
 */
export function trailing(target: Float64Array, rows: number): Float64Array {
  const n = Math.round(rows * 2);
  const bell = Array.from({ length: n }, (_, i) => (((i + 0.5) / n) * (1 - (i + 0.5) / n)) ** 2);
  const total = bell.reduce((sum, q) => sum + q, 0);
  return target.map((_, i) => {
    let sum = 0;
    for (let k = 0; k < n; k++) sum += (bell[k] ?? 0) * (target[Math.max(0, i - k)] ?? 0);
    return sum / total;
  });
}

const isLong = (f: Flight) => f.up >= 0 && f.land - f.up >= PEEKS.shortFlight;

type Cue = { row: number; name: Name; cut: boolean; until: number };

/** What brings the television close: always something that happens to her, at the row it happens. */
function cuesOf(stage: RaceStage, lane: number, flights: readonly Flight[]): Cue[] {
  const { model } = stage;
  const out: Cue[] = [];
  const add = (row: number, name: Name, cut: boolean, lasts = CLOSE) =>
    out.push({ row, name, cut, until: row + lasts });
  for (const f of flights) {
    if (isLong(f)) add(f.up + 3, "air", true, CLOSE + 12);
    if (f.planned) add(f.fall, "dive", true, f.land - f.fall + AFTER_DIVE + 12);
  }
  const t = model.tracks[lane];
  for (const e of t?.events ?? [])
    if (e.kind === "skill" || e.kind === "pass" || e.kind === "passSide" || e.kind === "lineChange")
      add(e.tick + 1, "near", false);
  for (const [from] of t?.hops ?? []) add(from, "near", false);
  // the line is in sight: close from here to the end, whatever her place
  const home = stage.path.length - HOME;
  for (let row = 0; row <= model.rows; row++)
    if (drawnMetres(stage, lane, row) >= home) {
      add(row, "near", false, model.rows);
      break;
    }
  for (const rival of model.tracks) {
    if (rival.lane === lane) continue;
    for (const f of flightsOf(model, rival.lane, stage)) {
      const gap = drawnMetres(stage, rival.lane, f.fall) - drawnMetres(stage, lane, f.fall);
      if (f.planned && Math.abs(gap) < BESIDE) add(f.fall, "near", false);
    }
  }
  return out.sort((a, b) => a.row - b.row || Number(b.cut) - Number(a.cut));
}

/**
 * The shots of the television, row by row. When nothing happens to her for a while it comes close
 * all the same: the picture breathes, and being close never means that something is about to happen.
 */
function takesOf(stage: RaceStage, lane: number, flights: readonly Flight[]): Take[] {
  const { model } = stage;
  const finish = Math.floor(model.tracks[lane]?.finishRow ?? model.rows);
  const cues = cuesOf(stage, lane, flights);
  const takes: Take[] = [{ from: 0, name: "drone", cut: false }];
  let now = takes[0] as Take;
  let until = 0;
  let k = 0;
  const take = (from: number, name: Name, cut: boolean) => {
    now = { from, name, cut };
    takes.push(now);
  };
  const calm = () => now.name === "drone" || now.name === "sky";
  for (let row = 0; row <= finish; row += 0.5) {
    const height = drawnHeight(stage, lane, row);
    if (now.name === "sky" && height < 1) take(row, "drone", false);
    else if (!calm() && row >= until) {
      const next = cues[k];
      if (next === undefined || next.row - row > PEEKS.comeBack)
        take(row, now.name === "air" && height > 6 ? "sky" : "drone", false);
    }
    for (let c = cues[k]; c !== undefined && c.row <= row; c = cues[++k]) {
      const wait = calm() && row - now.from < CALM;
      // a push or a pass in the air is for the camera that looks up, and only she taking off or
      // diving breaks a shot
      if (c.name === "near" && (wait || height > 6 || now.name === "air" || now.name === "dive"))
        continue;
      if (c.name !== now.name) take(row, c.name, c.cut);
      until = Math.max(until, c.until);
    }
    if (calm() && row - now.from >= LULL) {
      if (height < 1) take(row, "near", false);
      else if (now.name === "sky") take(row, "air", false);
      until = row + CLOSE;
    }
  }
  return takes;
}

export function shotPlan(stage: RaceStage, mode: CameraMode): ShotPlan {
  const { model, followed: lane } = stage;
  const flights = flightsOf(model, lane, stage);
  const n = model.rows * 2 + 1;
  const last = Math.max(1, model.tracks.length - 1);
  const finish = model.tracks[lane]?.finishRow ?? model.rows;
  const final = (model.finalStartMm * DRAWN_SCALE) / 1000;
  const place = new Float64Array(n).map((_, i) => orderAt(model, i / 2).indexOf(lane) / last);
  const flying = new Float64Array(n);
  const action = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const row = i / 2;
    if (flights.some((f) => isLong(f) && row >= f.up && row < f.fall)) flying[i] = 1;
    const leads = place[i] === 0 && row <= finish && drawnMetres(stage, lane, row) > final;
    if (leads || flights.some((f) => f.planned && row >= f.fall && row < f.land + AFTER_DIVE))
      action[i] = 1;
  }
  return {
    stage,
    mode,
    place: trailing(place, 75),
    air: trailing(flying, SETTLE),
    action: trailing(action, SETTLE),
    takes: mode === "tv" ? takesOf(stage, lane, flights) : [],
  };
}

/** From her feet to the middle of her, which a shot that follows her looks at. */
const BODY = 2.6;
/** Height of the lens over the ground at the lowest, drawn metres. */
const LENS = 6;
/** How far down a shot may look up at what stands `height` over the ground: never from under it. */
export function lowestOf(s: Shot, height: number): number {
  const reach = Math.min(1, Math.max(0, height - LENS) / s.distance);
  return (-Math.asin(reach) * 180) / Math.PI;
}

const between = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Distance and scale by their ratio, so a zoom goes at one pace. */
const ratio = (a: number, b: number, t: number): number => a * (b / a) ** t;
export function blendShots(a: Shot, b: Shot, t: number): Shot {
  if (t <= 0) return a;
  if (t >= 1) return b;
  // the height of a shot that follows her counts for nothing: weigh it, or she rides up in a glide
  const hold = between(a.hold, b.hold, t);
  const fixed = between(a.height * (1 - a.hold), b.height * (1 - b.hold), t);
  return {
    distance: ratio(a.distance, b.distance, t),
    azimuth: between(a.azimuth, b.azimuth, t),
    elevation: between(a.elevation, b.elevation, t),
    scale: ratio(a.scale, b.scale, t),
    x: between(a.x, b.x, t),
    y: between(a.y, b.y, t),
    height: hold < 1 ? fixed / (1 - hold) : 0,
    hold,
  };
}

const ease = (t: number): number => {
  const q = Math.min(1, Math.max(0, t));
  return q * q * q * (q * (q * 6 - 15) + 10);
};

/** The shot at a row, for a screen that is wider than tall or not. */
export function shotAt(plan: ShotPlan, row: number, wide: boolean): Shot {
  const s = chosen(plan, row, wide);
  const hers = drawnHeight(plan.stage, plan.stage.followed, row);
  const lowest = lowestOf(s, between(s.height, hers, s.hold));
  return s.elevation < lowest ? { ...s, elevation: lowest } : s;
}

function chosen(plan: ShotPlan, row: number, wide: boolean): Shot {
  const place = atRow(plan.place, row);
  const slide = (s: Shot, by: number): Shot => ({ ...s, x: s.x + (0.5 - place) * by });
  if (plan.mode === "follow") {
    const set = wide ? FOLLOW.wide : FOLLOW.tall;
    let out = blendShots(set.ground, set.air, atRow(plan.air, row));
    if (!wide) out = blendShots(out, FOLLOW.tall.action, atRow(plan.action, row));
    return slide({ ...out, x: AHEAD }, AHEAD_SLIDE);
  }
  const set = wide ? TV.wide : TV.tall;
  let out: Shot = set.drone;
  for (const take of plan.takes) {
    if (take.from > row) break;
    const calm = take.name === "drone" || take.name === "sky";
    const to = slide(set[take.name], calm ? SLIDE : SLIDE / 3);
    const t = take.from === 0 ? 1 : ease((row - take.from) / (calm ? GLIDE_CALM : GLIDE));
    out = take.cut ? to : blendShots(out, to, t);
  }
  return out;
}

/** Rows where the picture cuts to another shot; everywhere else it glides. */
export const cutsOf = (plan: ShotPlan): number[] =>
  plan.takes.filter((t) => t.cut).map((t) => t.from);

/** The buffers the scales above were framed on: px tall when upright, px wide when lying down. */
const FRAMED = { wide: { width: 609, height: 281 }, tall: { width: 234, height: 507 } };
/**
 * How many of its px a buffer px takes on a screen of `width` × `height`, and whether that screen is
 * wide: the whole screen decides, so opening the controls never changes the shot.
 */
export function frameOf(width: number, height: number): { px: number; wide: boolean } {
  const wide = width > height;
  const frame = wide ? FRAMED.wide : FRAMED.tall;
  return { px: Math.max(0.5, Math.min(width / frame.width, height / frame.height)), wide };
}

const RAD = Math.PI / 180;
/** The least of its size a shot keeps in a short picture. */
const CRAMPED = 0.7;

/**
 * The camera of a shot at an instant, on a buffer of `size` (`size.top`: what the strip covers). The
 * impact shakes the picture in both modes and only the television doubles its pixels.
 */
export function shotCamera(
  plan: ShotPlan,
  state: ClockState,
  size: FrameSize,
  wide: boolean,
): RaceCamera {
  const { stage, mode } = plan;
  const { path, followed: lane } = stage;
  const { row } = state;
  const s = shotAt(plan, row, wide);
  // past the line it lets her go
  const metres = stopAt(drawnMetres(stage, lane, row), path.length + LINE_PAST);
  const hers = drawnHeight(stage, lane, row) + BODY;
  const up = between(s.height, hers, s.hold);
  const p = trackPoint(path, metres, drawnLateral(stage, lane, row), up);
  // on a hill the ground under the lens is not the one under her
  const beside = metres + s.distance * Math.sin(s.azimuth * RAD);
  const ground = Math.max(groundZ(path, metres), groundZ(path, beside));
  const lowest = -Math.asin(Math.min(1, Math.max(-1, (p.z - ground - LENS) / s.distance)));
  const top = size.top ?? 0;
  // with the controls over the bottom she would go under them: a little smaller, she does not
  const framed = wide ? FRAMED.wide : FRAMED.tall;
  const fits = Math.min(1, Math.max(CRAMPED, size.height / framed.height));
  const cam = lookAt({ ...size, top }, [p.x, p.y, p.z], {
    distance: s.distance,
    yaw: headingAt(path, metres) + s.azimuth * RAD,
    pitch: Math.max(lowest, s.elevation * RAD),
    focal: s.scale * s.distance * fits,
    x: s.x * size.width,
    y: top + s.y * (size.height - top),
  });
  const shown = shaken(cam, state);
  if (mode === "follow") shown.punch = false;
  return shown;
}
