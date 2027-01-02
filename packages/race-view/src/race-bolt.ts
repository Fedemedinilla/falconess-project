import { flightsOf } from "./race-camera.js";
import { isDive } from "./race-gait.js";
import {
  drawnHeight,
  drawnLateral,
  drawnMetres,
  type RaceStage,
  smoothstep,
} from "./race-stage.js";

/**
 * The light of Peregrina's dive (carrera-grafica.md §6, `rayo`): the bolt she comes down in, the
 * star it bursts into, the two rings that open over the turf and how much the scene darkens around
 * it. The shapes are those of the approved clips. All by closed formulas from the row and the
 * seconds since the impact, like what it throws (`race-impacts.ts`).
 */

/** Drawn metres. The clips measured a runner 6,4 m tall; here she is drawn 1,7 times that. */
const BOLT = {
  width: 8.5,
  /** Every so many metres it breaks to the side, and how far. */
  period: 22,
  bend: 4.6,
  /** It starts this far over where she folded her wings. */
  over: 90,
  /** Straight where it touches the ground and where it reaches her. */
  join: 5,
} as const;
/** Metres behind her before it swings all it can, or it would hang under her. */
const STRAIGHT = 14;
/** How wide it is from her to the sky. */
const PROFILE = [
  [0, 0.55],
  [0.08, 1],
  [0.55, 0.86],
  [1, 0.6],
] as const;
/** What it leaves behind her on the ground while her push lasts. */
const SURGE = { length: 62, width: 4.4, bend: 2.5 } as const;
/** Seconds after the impact: it stands whole, and then breaks at its bends. */
const HOLD_S = 0.23;
const FADE_S = 0.24;
/** The tones of a fire, from the edge to the heart, and how wide each one is. */
const TONES = [1, 0.8, 0.5, 0.33] as const;

export type Bolt = {
  readonly lane: number;
  /** The row she folds her wings at. */
  readonly from: number;
  /** The row she is on the ground, and where. */
  readonly row: number;
  readonly along: number;
  readonly lateral: number;
  /** False: her nerve failed at the end. It falls the same, or it would tell before it happens. */
  readonly hit: boolean;
  /** Rows of push after the impact. */
  readonly surge: number;
  /** Her way, ten samples a row: metres along it from the impact, and where each one is. */
  readonly way: {
    readonly s: Float64Array;
    readonly along: Float64Array;
    readonly lateral: Float64Array;
    readonly up: Float64Array;
  };
};

const SAMPLES = 10;

/** The bolts of a race, one for each dive of hers. `dives`: the dive each lane is drawn with. */
export function boltsOf(stage: RaceStage, dives: readonly (string | null)[]): Bolt[] {
  return dives.flatMap((kind, lane) => {
    if (kind !== "rayo") return [];
    const events = stage.model.tracks[lane]?.events ?? [];
    return flightsOf(stage.model, lane, stage)
      .filter(isDive)
      .map(({ fall: from, land: row, surge }) => {
        const n = Math.round((row + surge - from) * SAMPLES) + 1;
        const rows = Float64Array.from({ length: n }, (_, i) => from + i / SAMPLES);
        const along = rows.map((r) => drawnMetres(stage, lane, r));
        const lateral = rows.map((r) => drawnLateral(stage, lane, r));
        const up = rows.map((r) => drawnHeight(stage, lane, r));
        const s = new Float64Array(n);
        for (let i = 1; i < n; i++)
          s[i] =
            (s[i - 1] ?? 0) +
            Math.hypot((along[i] ?? 0) - (along[i - 1] ?? 0), (up[i] ?? 0) - (up[i - 1] ?? 0));
        const ground = (row - from) * SAMPLES;
        const before = s[ground] ?? 0;
        return {
          ...{ lane, from, row, surge },
          along: along[ground] ?? 0,
          lateral: lateral[ground] ?? 0,
          hit: events.some((e) => e.kind === "dive" && e.tick + 1 === row),
          way: { s: s.map((m) => m - before), along, lateral, up },
        };
      });
  });
}

/** From 0 to 1: how hard she still pushes `row - impact` rows after it. */
const pushAt = (bolt: Bolt, row: number): number =>
  bolt.surge > 0 ? 1 - smoothstep(0.5, 1, (row - bolt.row) / bolt.surge) : 0;

/** It is in the picture: from her fold to the end of her push, or of the bolt in the sky. */
export const boltOn = (bolt: Bolt, row: number, seconds: number): boolean =>
  row >= bolt.from &&
  (seconds < 0 || (bolt.hit && (seconds < HOLD_S + FADE_S || row < bolt.row + bolt.surge)));

/** Where the way is `s` metres from the impact: along the course, across it and up. */
function wayAt(bolt: Bolt, s: number): readonly [number, number, number] {
  const { s: column, along, lateral, up } = bolt.way;
  const last = column.length - 1;
  const first = column[0] ?? 0;
  if (s < first) {
    // over where she folded her wings it goes on up, steeper than she fell
    const k = (first - s) / Math.max(1e-6, (column[SAMPLES * 2] ?? 0) - first);
    const on = (a: Float64Array) => (a[0] ?? 0) + ((a[0] ?? 0) - (a[SAMPLES * 2] ?? 0)) * k;
    const back = (on(along) - (along[0] ?? 0)) * 0.4;
    return [(along[0] ?? 0) + back, lateral[0] ?? 0, on(up)];
  }
  let lo = 0;
  let hi = last;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if ((column[mid] ?? 0) <= s) lo = mid;
    else hi = mid;
  }
  const wide = (column[hi] ?? 0) - (column[lo] ?? 0);
  const q = wide > 0 ? Math.min(1, Math.max(0, (s - (column[lo] ?? 0)) / wide)) : 0;
  const at = (a: Float64Array) => (a[lo] ?? 0) + ((a[hi] ?? 0) - (a[lo] ?? 0)) * q;
  return [at(along), at(lateral), at(up)];
}

/** −1 to 1: how far to the side it is. It swings slowly and comes back at once. */
function bendAt(s: number): number {
  const q = s / BOLT.period - Math.floor(s / BOLT.period);
  return q < 0.16 ? -1 + (2 * q) / 0.16 : 1 - (2 * (q - 0.16)) / 0.84;
}

function profile(x: number): number {
  for (let i = 1; i < PROFILE.length; i++) {
    const [a, p] = PROFILE[i - 1] ?? [0, 0];
    const [b, q] = PROFILE[i] ?? [1, 0];
    if (x <= b) return p + ((q - p) * (x - a)) / (b - a);
  }
  return PROFILE.at(-1)?.[1] ?? 0;
}

/** Where a point of the course falls in the picture: x, y, its depth and px per metre. Null: behind. */
export type Eye = (
  along: number,
  lateral: number,
  up: number,
) => readonly [number, number, number, number] | null;
/** Takes a piece with four corners, x and y of each, its depth and its tone, 0 the edge to 3 the heart. */
export type Piece = (corners: readonly number[], depth: number, tone: number) => void;

type Knot = { x: number; y: number; half: number; deep: number };

/** A band with sharp bends: one piece per stretch and tone, the edge first. */
function band(knots: readonly Knot[], put: Piece): void {
  const line = knots.filter((k, i) => {
    const next = knots[i + 1];
    return next === undefined || Math.hypot(next.x - k.x, next.y - k.y) > 0.4;
  });
  if (line.length < 2) return;
  const sides = line.slice(1).map((b, i) => {
    const a = line[i] as Knot;
    const long = Math.max(1e-6, Math.hypot(b.x - a.x, b.y - a.y));
    return [-(b.y - a.y) / long, (b.x - a.x) / long] as const;
  });
  // at a bend, the middle of its two sides, as long as the band keeps its width
  const out = line.map((_, i) => {
    const a = sides[Math.max(0, i - 1)] ?? [0, 1];
    const b = sides[Math.min(sides.length - 1, i)] ?? [0, 1];
    const sum = Math.max(0.35, Math.hypot(a[0] + b[0], a[1] + b[1]));
    const [x, y] = [(a[0] + b[0]) / sum, (a[1] + b[1]) / sum];
    const k = Math.max(0.5, x * b[0] + y * b[1]);
    return [x / k, y / k] as const;
  });
  TONES.forEach((share, tone) => {
    for (let i = 0; i + 1 < line.length; i++) {
      const [p, q] = [line[i] as Knot, line[i + 1] as Knot];
      const [m, n] = [out[i] ?? [0, 0], out[i + 1] ?? [0, 0]];
      const [a, b] = [p.half * share, q.half * share];
      if (Math.max(a, b) <= 0.3) continue;
      put(
        [
          ...[p.x + m[0] * a, p.y + m[1] * a, q.x + n[0] * b, q.y + n[1] * b],
          ...[q.x - n[0] * b, q.y - n[1] * b, p.x - m[0] * a, p.y - m[1] * a],
        ],
        (p.deep + q.deep) / 2,
        tone,
      );
    }
  });
}

/** The bolt at an instant. `start`: where it leaves her in the picture, her jets. */
export function boltAt(
  bolt: Bolt,
  row: number,
  seconds: number,
  eye: Eye,
  start: readonly [number, number] | null,
  put: Piece,
): void {
  if (!boltOn(bolt, row, seconds)) return;
  const way = bolt.way.s;
  const landed = seconds >= 0;
  const i = Math.min(way.length - 1, Math.max(0, (row - bolt.from) * SAMPLES));
  const low = way[Math.floor(i)] ?? 0;
  const tip = low + ((way[Math.ceil(i)] ?? low) - low) * (i % 1);
  const dying = landed ? Math.min(1, Math.max(0, (seconds - HOLD_S) / FADE_S)) : 0;
  const push = landed ? pushAt(bolt, row) : 0;
  const top = (way[0] ?? 0) - BOLT.over;
  const tail = dying < 1 ? top : Math.max(0, tip - SURGE.length * push);
  if (tip - tail < 1) return;

  const look = (s: number) => eye(...wayAt(bolt, s));
  const her = look(tip);
  if (her === null) return;
  const [dx, dy] = start === null ? [0, 0] : [start[0] - her[0], start[1] - her[1]];
  const { join } = BOLT;
  const knot = (s: number): Knot | null => {
    const at = look(s);
    const [a, b] = [look(s - 2.5), look(s + 2.5)];
    if (at === null || a === null || b === null) return null;
    const [x, y, deep, ppm] = at;
    const long = Math.max(1e-6, Math.hypot(b[0] - a[0], b[1] - a[1]));
    const straight = Math.min(1, Math.abs(s) / join) * Math.min(1, Math.max(0, tip - s) / STRAIGHT);
    const side = bendAt(s) * (s < 0 ? BOLT.bend : SURGE.bend) * straight * ppm;
    const near = Math.max(0, 1 - (tip - s) / 15);
    const wide =
      s < 0 || !landed
        ? BOLT.width * profile((tip - s) / (Math.min(tip, 0) - top)) * (1 - 0.8 * dying)
        : SURGE.width *
          (0.35 + 0.65 * push) *
          Math.max(0, 1 - (tip - s) / (SURGE.length * push + 1)) ** 0.6;
    return {
      x: x + dx * near - ((b[1] - a[1]) / long) * side,
      y: y + dy * near + ((b[0] - a[0]) / long) * side,
      half: (wide * ppm) / 2,
      deep,
    };
  };
  const draw = (from: number, to: number, bends: readonly number[]) => {
    const at = [from, ...bends.filter((s) => s > from + 0.5 && s < to - 0.5), to];
    const knots: Knot[] = [];
    for (const s of at) {
      const k = knot(s);
      // what is behind the lens, or beside it, is left out
      if (k !== null) knots.push(k);
      else knots.length = 0;
    }
    band(knots, put);
  };
  const bends: number[] = [];
  for (let n = Math.floor(tail / BOLT.period); n <= tip / BOLT.period; n++)
    bends.push(n * BOLT.period, (n + 0.16) * BOLT.period);
  // none of these goes with her: a knot that did would take a bend away as it passes, and it would jump
  const own = [-join, join].filter((s) => s > tail && s < tip);
  const all = [...bends.filter((b) => own.every((o) => Math.abs(o - b) > 0.6 * join)), ...own].sort(
    (a, b) => a - b,
  );
  if (!landed) draw(tail, tip, all);
  else {
    if (dying < 1 && tail < 0) {
      const sky = [tail, ...all.filter((s) => s > tail && s < 0), 0];
      if (dying === 0) draw(tail, 0, all);
      // it breaks at its bends, and each stretch shrinks to its middle
      else
        for (let k = 0; k + 1 < sky.length; k++) {
          const [a, b] = [sky[k] ?? 0, sky[k + 1] ?? 0];
          const [middle, left] = [(a + b) / 2, (1 - dying) ** 0.7];
          draw(middle + (a - middle) * left, middle + (b - middle) * left, []);
        }
    }
    const back = Math.max(0, tip - SURGE.length * push);
    if (push > 0 && tip - back > 1) draw(back, tip, all);
  }
}

/** Seconds the star lasts, its size and its points: angle and length, drawn once by lot. */
export const BURST_S = 0.45;
const STAR = { size: 19, points: 15, low: 4.4, flat: 1.12, inner: 0.5 } as const;
const SPIKES = [1, 0.92, 0.79, 0.68] as const;
const LENGTHS = [0.71, 1, 0.8, 1, 0.64, 1, 0.77, 1, 0.68, 1, 0.83, 1, 0.66, 1, 0.74] as const;
const LEANS = [
  0.1, -0.16, 0.05, 0.19, -0.08, -0.2, 0.13, 0.02, -0.12, 0.17, -0.04, 0.09, -0.18, 0.06, -0.1,
];

/** The star over the crater: whole at once, then it hollows out and only its points are left. */
export function burstAt(bolt: Bolt, seconds: number, eye: Eye, put: Piece): void {
  if (!bolt.hit || seconds < 0 || seconds >= BURST_S) return;
  const { along, lateral } = bolt;
  const at = eye(along, lateral, STAR.low);
  if (at === null) return;
  const [x, y, deep, ppm] = at;
  const q = seconds / BURST_S;
  const grow = seconds < 0.03 ? 0.8 : seconds < 0.065 ? 1.14 : 1 + 0.3 * q;
  const hollow = Math.max(0, (q - 0.42) / 0.58);
  const size = STAR.size * ppm * grow;
  const n = STAR.points;
  const angle = (j: number) => (2 * Math.PI * (j + (LEANS[j % n] ?? 0))) / n;
  const point = (a: number, r: number) => [
    x + Math.cos(a) * r * size * STAR.flat,
    y + Math.sin(a) * r * size,
  ];
  SPIKES.forEach((share, tone) => {
    const inner = STAR.inner * Math.min(1, share * 1.04);
    for (let j = 0; j < n; j++) {
      const a = angle(j);
      const before = (a + (j === 0 ? angle(n - 1) - 2 * Math.PI : angle(j - 1))) / 2;
      const after = (a + (j === n - 1 ? angle(0) + 2 * Math.PI : angle(j + 1))) / 2;
      const long = (LENGTHS[j] ?? 1) * share;
      // what is left of it starts farther and farther out
      const from = hollow * long * 0.98;
      if (from >= long) continue;
      const base = Math.max(inner, from);
      const edge = Math.min(1, (long - base) / Math.max(1e-6, long - inner));
      const lean = (b: number) => a + (b - a) * Math.max(0, edge);
      put(
        [
          ...point(a, long),
          ...point(lean(before), base),
          ...point(a, from),
          ...point(lean(after), base),
        ],
        deep,
        tone,
      );
    }
  });
}

/** Two rings that open over the turf, one after the other, seconds 0 to `RINGS_S`. */
export const RINGS_S = 0.42;
const RINGS = [
  { at: 0, from: 10, to: 36, wide: 2.6, tone: 3 },
  { at: 0.09, from: 8, to: 30, wide: 1.8, tone: 2 },
] as const;
const AROUND = 28;

export function ringsAt(bolt: Bolt, seconds: number, eye: Eye, put: Piece): void {
  if (!bolt.hit) return;
  const { along, lateral } = bolt;
  for (const { at, from, to, wide, tone } of RINGS) {
    const q = (seconds - at) / (RINGS_S - at);
    if (q < 0 || q >= 1) continue;
    const r = from + (to - from) * (1 - (1 - q) ** 2);
    const half = (wide * (1 - q)) / 2;
    const edge = (a: number, by: number) =>
      eye(along + Math.cos(a) * (r + by), lateral + Math.sin(a) * (r + by) * 0.8, 0.2);
    for (let i = 0; i < AROUND; i++) {
      const [a, b] = [(2 * Math.PI * i) / AROUND, (2 * Math.PI * (i + 1)) / AROUND];
      const corners = [edge(a, half), edge(b, half), edge(b, -half), edge(a, -half)];
      if (corners.some((c) => c === null)) continue;
      const deep = Math.min(...corners.map((c) => c?.[2] ?? 0));
      put(
        corners.flatMap((c) => [c?.[0] ?? 0, c?.[1] ?? 0]),
        deep,
        tone,
      );
    }
  }
}

/** How much light the scene keeps, 1 all of it: a step down as she falls and another at the impact. */
const DIM = { fall: 0.86, hit: 0.6 } as const;
export function lightAt(bolt: Bolt, row: number, seconds: number): number {
  const steps = (x: number, n: number) => Math.round(x * n) / n;
  if (row < bolt.from) return 1;
  if (seconds < 0) return 1 - (1 - DIM.fall) * steps(smoothstep(bolt.from, bolt.from + 2, row), 4);
  if (!bolt.hit || seconds >= 0.34) return 1;
  const k = DIM.hit + (DIM.fall - DIM.hit) * steps(Math.min(1, seconds / 0.17), 3);
  return k + (1 - k) * steps(smoothstep(0.17, 0.34, seconds), 4);
}

/**
 * How much light is left with the dives on now, by lane. Only the followed one's takes it: with a
 * rival's it would say where to look. `still`: reduced motion, all of it.
 */
export function sceneLight(
  bolts: ReadonlyMap<number, readonly [Bolt, number]>,
  row: number,
  followed: number,
  still: boolean,
): number {
  const on = still ? undefined : bolts.get(followed);
  return on === undefined ? 1 : lightAt(on[0], row, on[1]);
}
