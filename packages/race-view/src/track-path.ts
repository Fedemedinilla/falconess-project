import type { RaceGeometry } from "@falconess/schema";

/**
 * The course of the pixel view (docs/design/carrera-grafica.md §2): from metres run and a place
 * across the track to a point of the drawn world. The ground, the fences, the posts, the camera
 * and the runners all go through `trackPoint`, so nothing can stand beside the track it runs on.
 *
 * Units are drawn metres, three per metre of the engine. `s` runs along the centre line from the
 * start; `v` goes across, + to the left of the runner: the far side, for a camera that always sees
 * her run to the right. `x`, `y` are the ground plan and `z` is up.
 *
 * The log gives the length, the radius of the Curvas and the grade of Colina and Bajada. The side
 * each curve bends to is not in it, and at their true radius the curves of a course would run over
 * each other (200 m at a radius of 60 m turn 191°): the picture opens them and picks the sides. It
 * is a picture of the logged geometry, as in first person, and carries no rule.
 */

/** Drawn metres per metre of the engine, along and across. */
export const DRAWN_SCALE = 3;
/** Edges of the track across it: 80 drawn metres, the near one first. */
export const TRACK_NEAR = -32;
export const TRACK_FAR = 48;
/** Drawn metres of course before the start and after the finish. */
export const RUN_IN = 1200;
export const RUN_OUT = 900;
/** The course comes to the start out of a curve, so that an open shot has one to show. */
const RUN_IN_CURVE = { from: -1000, to: -400, radius: 330 };
/** How much wider than the log a curve is drawn: a radius of 60 m gives the approved 330. */
export const CURVE_OPENING = 11 / 6;
/** How much of a grade the picture keeps: a Colina of 25 % is drawn at 8.75 %. */
export const GRADE_KEPT = 0.35;

/** Drawn metres between two samples of the centre line. */
const STEP = 3;
/** A curve or a grade comes in and goes out over this many samples (60 drawn metres). */
const EASE_SAMPLES = 20;
/** Two stretches of the course stay this far apart, centre to centre, with all they carry. */
const CLEARANCE = 260;
/** Closer than this along the course, two points are neighbours and not two stretches. */
const NEIGHBOURS = 900;
/** Samples skipped when looking for a crossing. */
const COARSE = 15;

export type TrackPath = {
  /** Drawn length, start to finish. */
  readonly length: number;
  /** `s` of the first sample, and the distance between samples. */
  readonly from: number;
  readonly step: number;
  /** Centre line and its heading (radians, + to the left), one per sample. */
  readonly x: Float64Array;
  readonly y: Float64Array;
  readonly z: Float64Array;
  readonly heading: Float64Array;
};

export type Point = { x: number; y: number; z: number };

/** Mean over `2 · half` samples around each one (the ends repeat): rounds the steps of a column. */
function eased(a: Float64Array, half: number): Float64Array {
  const n = a.length;
  const sum = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) sum[i + 1] = (sum[i] ?? 0) + (a[i] ?? 0);
  return a.map((_, i) => {
    const lo = Math.max(0, i - half);
    const hi = Math.min(n, i + half);
    return ((sum[hi] ?? 0) - (sum[lo] ?? 0)) / (hi - lo);
  });
}

function layOut(turn: Float64Array): { x: Float64Array; y: Float64Array; heading: Float64Array } {
  const n = turn.length;
  const x = new Float64Array(n);
  const y = new Float64Array(n);
  const heading = new Float64Array(n);
  for (let i = 1; i < n; i++) {
    const h = heading[i - 1] ?? 0;
    const next = h + (turn[i] ?? 0) * STEP;
    heading[i] = next;
    x[i] = (x[i - 1] ?? 0) + STEP * Math.cos((h + next) / 2);
    y[i] = (y[i - 1] ?? 0) + STEP * Math.sin((h + next) / 2);
  }
  return { x, y, heading };
}

/** The shortest distance between two stretches of the course that are not neighbours. */
function clearanceOf(x: Float64Array, y: Float64Array): number {
  let best = Number.POSITIVE_INFINITY;
  const far = Math.ceil(NEIGHBOURS / STEP / COARSE) * COARSE;
  for (let i = 0; i < x.length; i += COARSE)
    for (let j = i + far; j < x.length; j += COARSE) {
      const dx = (x[i] ?? 0) - (x[j] ?? 0);
      const dy = (y[i] ?? 0) - (y[j] ?? 0);
      best = Math.min(best, dx * dx + dy * dy);
    }
  return Math.sqrt(best);
}

/** The course of a race, once per log. */
export function trackPath(geometry: RaceGeometry): TrackPath {
  const length = (geometry.lengthMm * DRAWN_SCALE) / 1000;
  const from = -RUN_IN;
  const n = Math.ceil((RUN_IN + length + RUN_OUT) / STEP) + 1;
  const curves = geometry.segments.filter((s) => s.type === "curves" && s.param > 0);
  const bend = new Float64Array(n);
  const grade = new Float64Array(n);
  const curve = new Int8Array(n).fill(-1);
  const sampleOf = (s: number) => Math.round((s - from) / STEP);
  for (let i = sampleOf(RUN_IN_CURVE.from); i < sampleOf(RUN_IN_CURVE.to); i++)
    bend[i] = 1 / RUN_IN_CURVE.radius;
  for (const s of geometry.segments) {
    const k = curves.indexOf(s);
    const slope = s.type === "climb" ? s.param : s.type === "descent" ? -s.param : 0;
    if (k < 0 && slope === 0) continue;
    const a = sampleOf((s.startMm * DRAWN_SCALE) / 1000);
    const b = sampleOf((s.endMm * DRAWN_SCALE) / 1000);
    for (let i = a; i < b; i++) {
      grade[i] = (slope / 1000) * GRADE_KEPT;
      if (k < 0) continue;
      bend[i] = 1 / (s.param * DRAWN_SCALE * CURVE_OPENING);
      curve[i] = k;
    }
  }

  // every curve bends away from the camera, as in the approved clip, unless the course would run
  // over itself: then as few of the last ones as it takes bend towards it
  let plan = layOut(eased(bend, EASE_SAMPLES / 2));
  let room = clearanceOf(plan.x, plan.y);
  const sides = Array.from({ length: 1 << Math.min(curves.length, 8) }, (_, m) => m);
  const flips = (m: number) => m.toString(2).replaceAll("0", "").length;
  sides.sort((a, b) => flips(a) - flips(b) || b - a);
  for (const m of sides) {
    if (room >= CLEARANCE) break;
    const signed = bend.map((q, i) => {
      const k = curve[i] ?? -1;
      return k >= 0 && ((m >> k) & 1) === 1 ? -q : q;
    });
    const other = layOut(eased(signed, EASE_SAMPLES / 2));
    const wide = clearanceOf(other.x, other.y);
    if (wide > room) {
      plan = other;
      room = wide;
    }
  }

  const slope = eased(grade, EASE_SAMPLES / 2);
  const z = new Float64Array(n);
  for (let i = 1; i < n; i++) z[i] = (z[i - 1] ?? 0) + (slope[i] ?? 0) * STEP;
  return { length, from, step: STEP, ...plan, z };
}

function sample(path: TrackPath, column: Float64Array, s: number): number {
  const at = Math.min(Math.max((s - path.from) / path.step, 0), column.length - 1);
  const i = Math.min(Math.floor(at), column.length - 2);
  const a = column[i] ?? 0;
  return a + ((column[i + 1] ?? 0) - a) * (at - i);
}

/** Which way the course goes at `s` (radians, + to the left). */
export function headingAt(path: TrackPath, s: number): number {
  return sample(path, path.heading, s);
}

/** Height of the ground at `s`; level across the track. */
export function groundZ(path: TrackPath, s: number): number {
  return sample(path, path.z, s);
}

/**
 * From metres run and a place across the track to the world, `up` metres over the ground. It
 * writes into `out` when given one, for who asks many times per frame.
 */
export function trackPoint(
  path: TrackPath,
  s: number,
  v: number,
  up = 0,
  out: Point = { x: 0, y: 0, z: 0 },
): Point {
  const h = headingAt(path, s);
  out.x = sample(path, path.x, s) - Math.sin(h) * v;
  out.y = sample(path, path.y, s) + Math.cos(h) * v;
  out.z = groundZ(path, s) + up;
  return out;
}
