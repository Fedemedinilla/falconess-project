import { HOP_TICKS } from "./flight-view.js";
import { TICK_HZ } from "./log.js";
import type { Flight } from "./race-camera.js";
import { drawnHeight, drawnMetres, type RaceStage } from "./race-stage.js";

/**
 * Where the feet of a runner fall, for the pixel view (carrera-grafica.md §5). A step is so many
 * drawn metres long, so the phase of her run is a function of the metres she has run, never of a
 * clock: a planted foot stays where it fell, at any speed and however one came to the instant.
 *
 * Whole phases are footfalls: `k` even is the left foot. The phase is stretched a little between the
 * rows the log fixes, so that a foot falls on each of them: she pushes off with the right at the
 * first row of a hop and comes down on the left at its last one, lands a flight on a foot, and
 * crosses the line in one leap.
 */

/** How her body runs: the numbers of the art package (`sheets.runs` and `sheets.gait`). */
export type Stride = {
  /** Length of her step against the common one. */
  readonly share: number;
  /** Drawn metres of the common step: `base + perSpeed × drawn m/s`. */
  readonly base: number;
  readonly perSpeed: number;
  /** Her body has the leap over the line. */
  readonly leaps: boolean;
};

/** Her way down to the ground: where, and how many drawn metres she slides before she runs. */
export type Landing = {
  readonly row: number;
  readonly metres: number;
  readonly slide: number;
  readonly flight: Flight;
};

export type Gait = {
  readonly lane: number;
  /** Metres run (ascending) and phase, one per `1 / PER_ROW` of a row from row 0. */
  readonly metres: Float64Array;
  readonly phase: Float64Array;
  /** Footfalls she pushes off from into a hop, ascending, and the row of each. */
  readonly pushes: Int32Array;
  readonly pushRows: Float64Array;
  /** The footfall before the leap over the line (`NO_STEP`: none). */
  readonly leap: number;
  readonly flights: readonly Flight[];
  readonly landings: readonly Landing[];
};

const PER_ROW = 4;
/** Rows after the last one of the race the steps go on for: a leap may end there. */
const TAIL = 4;
export const NO_STEP = -(2 ** 30);

/**
 * A dive of the log: planned, and from over the lowest band, whence she only comes down. She dives
 * the same when her nerve fails at the end and no push comes out of it (`nerve`, ≈ 1 in 9).
 */
export const isDive = (f: Flight): boolean => f.planned && f.band >= 2;

/** Drawn metres of slide of the one the camera follows out of a dive with its push, and of any other landing. */
const SLIDE_HERS = 20;
const SLIDE = 8;
/** The leap over the line, in rows before and after it. */
const LEAP_BEFORE = 2.25;
const LEAP_AFTER = 2.5;

/** The place of `x` in an ascending column, with its fraction; clamped to the ends. */
function placeIn(column: Float64Array, x: number): number {
  let lo = 0;
  let hi = column.length - 1;
  if (x <= (column[0] ?? 0)) return 0;
  if (x >= (column[hi] ?? 0)) return hi;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if ((column[m] ?? 0) <= x) lo = m;
    else hi = m;
  }
  const a = column[lo] ?? 0;
  const b = column[hi] ?? 0;
  return b > a ? lo + (x - a) / (b - a) : lo;
}

function valueAt(column: Float64Array, at: number): number {
  const i = Math.min(Math.max(Math.floor(at), 0), column.length - 1);
  const a = column[i] ?? 0;
  return a + ((column[i + 1] ?? a) - a) * (at - i);
}

/** Phase of her run after `metres`: whole at a footfall. */
export const phaseAtMetres = (g: Gait, metres: number): number =>
  valueAt(g.phase, placeIn(g.metres, metres));
/** Drawn metres at which footfall `k` comes down, and the row she passes over it. */
export const footMetres = (g: Gait, k: number): number => valueAt(g.metres, placeIn(g.phase, k));
export const footRow = (g: Gait, k: number): number => placeIn(g.phase, k) / PER_ROW;

/** The hop footfall `k` starts (its place in `pushes`), or −1. */
export function pushOf(g: Gait, k: number): number {
  for (let i = 0; i < g.pushes.length; i++) if (g.pushes[i] === k) return i;
  return -1;
}

/** The whole number nearest to `x` among those with the parity of `like`. */
const nearestLike = (x: number, like: number): number => 2 * Math.round((x - like) / 2) + like;

/** A row with a footfall on it: any foot, the right one (into a hop), or the next one (out of it). */
type Pin = { row: number; foot: "any" | "right" | "next" };

/** The steps of one runner, once per race and followed runner. */
export function gaitOf(
  stage: RaceStage,
  lane: number,
  flights: readonly Flight[],
  stride: Stride,
): Gait {
  const { model } = stage;
  const track = model.tracks[lane];
  if (track === undefined) throw new RangeError(`no runner in lane ${lane}`);
  const n = (model.rows + TAIL) * PER_ROW + 1;
  const metres = new Float64Array(n);
  for (let i = 0; i < n; i++) metres[i] = drawnMetres(stage, lane, i / PER_ROW);

  // no two run in step: each starts at her own point and has a step of her own, by up to 5 %
  const own = stride.share * (1 + 0.05 * Math.sin(lane * 2.3));
  const phase = new Float64Array(n);
  let sum = lane * 0.37;
  for (let i = 0; i < n; i++) {
    const a = Math.max(i - PER_ROW, 0);
    const b = Math.min(i + PER_ROW, n - 1);
    const speed = ((metres[b] ?? 0) - (metres[a] ?? 0)) * (PER_ROW / (b - a)) * TICK_HZ;
    if (i > 0)
      sum +=
        ((metres[i] ?? 0) - (metres[i - 1] ?? 0)) / (own * (stride.base + stride.perSpeed * speed));
    phase[i] = sum;
  }

  const clear = (from: number, to: number) => !track.hops.some(([a, b]) => a <= to && b >= from);
  const pins: Pin[] = [];
  for (const [a, b] of track.hops) pins.push({ row: a, foot: "right" }, { row: b, foot: "next" });
  const landings: Landing[] = [];
  const comesDown = (row: number, most: number, flight: Flight | null) => {
    const from = drawnMetres(stage, lane, row);
    const hop = track.hops.find(([a]) => a >= row);
    const slide = hop ? Math.min(most, drawnMetres(stage, lane, hop[0]) - from) : most;
    if (flight !== null) landings.push({ row, metres: from, slide, flight });
    const runs = placeIn(metres, from + slide) / PER_ROW;
    if (clear(row, runs + 1) && drawnHeight(stage, lane, runs) < 1)
      pins.push({ row: runs, foot: "any" });
  };
  for (const f of flights)
    comesDown(f.land, isDive(f) && f.surge > 0 && lane === stage.followed ? SLIDE_HERS : SLIDE, f);
  for (const [, to] of track.jumps) comesDown(to, 0, null);
  const from = track.finishRow - LEAP_BEFORE;
  const to = track.finishRow + LEAP_AFTER;
  const leaps =
    stride.leaps &&
    clear(from - 1, to + 1) &&
    drawnHeight(stage, lane, from) < 1 &&
    !landings.some((l) => l.metres + l.slide > drawnMetres(stage, lane, from) - 1);
  if (leaps) pins.push({ row: from, foot: "any" }, { row: to, foot: "next" });
  pins.sort((a, b) => a.row - b.row);

  // natural phase → phase, straight between two pins
  const natural: number[] = [];
  const steps: number[] = [];
  const pushes: number[] = [];
  const pushRows: number[] = [];
  let leap = NO_STEP;
  for (const pin of pins) {
    const p = valueAt(phase, pin.row * PER_ROW);
    const before = natural.length - 1;
    const k0 = steps[before];
    let k: number;
    if (k0 === undefined) k = pin.foot === "right" ? nearestLike(p, 1) : Math.round(p);
    else if (pin.foot === "next") k = k0 + 1;
    else {
      const ideal = k0 + p - (natural[before] ?? 0);
      k = pin.foot === "right" ? nearestLike(ideal, 1) : Math.round(ideal);
      while (k <= k0) k += pin.foot === "right" ? 2 : 1;
    }
    natural.push(p);
    steps.push(k);
    if (pin.foot === "right") {
      pushes.push(k);
      pushRows.push(pin.row);
    } else if (leaps && pin.row === from) leap = k;
  }
  if (natural.length > 0) {
    let j = 0;
    for (let i = 0; i < n; i++) {
      const p = phase[i] ?? 0;
      while (j < natural.length && p >= (natural[j] ?? 0)) j++;
      const a = Math.max(j - 1, 0);
      const p0 = natural[a] ?? 0;
      const k0 = steps[a] ?? 0;
      const p1 = natural[j];
      const k1 = steps[j];
      const inside = j > 0 && p1 !== undefined && k1 !== undefined && p1 > p0;
      phase[i] = k0 + (p - p0) * (inside ? (k1 - k0) / (p1 - p0) : 1);
    }
  }
  return {
    lane,
    metres,
    phase,
    pushes: Int32Array.from(pushes),
    pushRows: Float64Array.from(pushRows),
    leap,
    flights,
    landings,
  };
}

/** Rows of glow before a push, while she loads it. */
export const HOP_LOAD = 1.6;
/** Rows since the push of the hop she loads (below 0) or flies at `row`; NaN when none. */
export function hopRows(g: Gait, row: number): number {
  for (const at of g.pushRows) {
    if (row < at - HOP_LOAD) break;
    if (row < at + HOP_TICKS) return row - at;
  }
  return Number.NaN;
}
