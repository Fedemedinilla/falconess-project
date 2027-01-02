import type { RaceGeometry, SegmentType } from "@falconess/schema";
import type { RaceCamera } from "./race-camera.js";
import {
  DRAWN_SCALE,
  RUN_IN,
  RUN_OUT,
  TRACK_FAR,
  TRACK_NEAR,
  type TrackPath,
  trackPoint,
} from "./track-path.js";

/**
 * The ground of the pixel view as arrays for a mesh: the track with its verges, a fence on each
 * side, and the valley around; the stands are another mesh. It is built once per race and cut into stretches, so that a frame
 * draws only those the camera sees. No colours: each vertex says its material and its place on it
 * (`s`, `v` on the ground; metres along and height on a fence; metres along and from its front row
 * on a stand), and the patterns below say where the lines go. The posts are points: each is drawn as a picture that faces the camera.
 */

export const MATERIAL = {
  valley: 0,
  track: 1,
  verge: 2,
  nearFence: 3,
  farFence: 4,
  standFront: 5,
  seats: 6,
  standWall: 7,
  standRoof: 8,
  standBeam: 9,
} as const;

/** Drawn metres between repeats: lanes, lines across, mown bands, fence panels. */
export const PATTERN = { lane: 10, cross: 75, mown: 36, panel: 24 } as const;

/** What a kind of post is: its places across the track, its spacing and its height. */
export const POSTS = [
  { kind: "cone", v: TRACK_NEAR - 2.2, every: 24, height: 3.6 },
  { kind: "cone", v: TRACK_FAR + 1.6, every: 24, height: 3.6 },
  { kind: "banner", v: TRACK_NEAR - 2.8, every: 24, height: 6 },
  { kind: "banner", v: TRACK_FAR + 3.5, every: 48, height: 13 },
  { kind: "mast", v: TRACK_FAR + 8, every: 110, height: 46 },
] as const;

/** Values per post: x, y, z of its foot, its height, its row in `POSTS` and its number. */
export const POST_STRIDE = 6;

/** Drawn metres of a stretch, and between two rows of its vertices. */
const STRETCH = 150;
const ROW = 15;
/** Fences: place across the track and height. */
const NEAR_FENCE = { v: -38.5, height: 2.5 };
const FAR_FENCE = { v: 54.4, height: 3 };
/**
 * A stand (the approved clip's, carrera-grafica.md §10): behind the far fence, `deep` metres of
 * seats that climb from `low` to `high`, over a front wall and under a roof.
 */
export const STAND = {
  v: 58,
  deep: 30,
  low: 3,
  high: 24,
  front: 4.6,
  roof: 31,
  beam: 2.2,
} as const;
/** Where the roof starts, metres behind the first row. */
const ROOF_AT = 9;

/** Outer edges of the verges, and how far down their skirts go to meet the valley. */
const VERGE_NEAR = -60;
const VERGE_FAR = 100;
const SKIRT = 14;

export type Stretch = {
  readonly from: number;
  readonly to: number;
  /** Its part of `indices`. */
  readonly start: number;
  readonly count: number;
  /** Its part of `posts`, in posts. */
  readonly firstPost: number;
  readonly posts: number;
  /** A ball around it. */
  readonly centre: readonly [number, number, number];
  readonly radius: number;
  /** What the runners meet here: the segment under its middle. */
  readonly segment: SegmentType;
};

export type Surface = {
  /** x, y, z per vertex. */
  readonly positions: Float32Array;
  /** Metres along and across (or up, on a fence) per vertex. */
  readonly uvs: Float32Array;
  /** `MATERIAL` per vertex. */
  readonly materials: Uint8Array;
  readonly indices: Uint32Array;
};

export type TrackMesh = Surface & {
  /** The course, in order. */
  readonly stretches: readonly Stretch[];
  /** The valley's part of `indices`: always drawn. */
  readonly valley: { readonly start: number; readonly count: number };
  readonly posts: Float32Array;
};

/**
 * One band of the cross-section: two edges [v, up] and what they are made of. Its second number in
 * `uvs` is the place across, or the height on what stands up.
 */
type Band = {
  a: readonly [number, number];
  b: readonly [number, number];
  material: number;
  fence: boolean;
};

/** The cross-section. A function, so that a page that draws no course does not carry it. */
const bands = (): readonly Band[] => [
  { a: [VERGE_NEAR - 20, -SKIRT], b: [VERGE_NEAR, 0], material: MATERIAL.verge, fence: false },
  { a: [VERGE_NEAR, 0], b: [TRACK_NEAR, 0], material: MATERIAL.verge, fence: false },
  { a: [TRACK_NEAR, 0], b: [TRACK_FAR, 0], material: MATERIAL.track, fence: false },
  { a: [TRACK_FAR, 0], b: [VERGE_FAR, 0], material: MATERIAL.verge, fence: false },
  { a: [VERGE_FAR, 0], b: [VERGE_FAR + 20, -SKIRT], material: MATERIAL.verge, fence: false },
  {
    a: [NEAR_FENCE.v, 0],
    b: [NEAR_FENCE.v, NEAR_FENCE.height],
    material: MATERIAL.nearFence,
    fence: true,
  },
  {
    a: [FAR_FENCE.v, 0],
    b: [FAR_FENCE.v, FAR_FENCE.height],
    material: MATERIAL.farFence,
    fence: true,
  },
];

/** The cross-section of a stand, front to back. */
const standBands = (): readonly Band[] => {
  const { v, deep, low, high, front, roof, beam } = STAND;
  const back = v + deep;
  const edge = v + ROOF_AT;
  return [
    { a: [v, 0], b: [v, front], material: MATERIAL.standFront, fence: true },
    { a: [v, low], b: [back, high], material: MATERIAL.seats, fence: false },
    { a: [back, 0], b: [back, roof], material: MATERIAL.standWall, fence: true },
    { a: [edge, roof], b: [back, roof], material: MATERIAL.standRoof, fence: false },
    { a: [edge, roof - beam], b: [edge, roof], material: MATERIAL.standBeam, fence: true },
  ];
};

/**
 * Where the stands are, drawn metres along a course `length` long: one at the start, a few on the
 * way and one after another in the last 1500 m. The log does not say it: it is the picture's.
 */
export function standsOf(length: number): readonly (readonly [number, number])[] {
  const home = length - 1500;
  const all: [number, number][] = [[-160, 200]];
  for (let s = 900; s + 180 < home; s += 900) all.push([s, s + 180]);
  for (let s = Math.max(home, 250); s < length + 150; s += 250) all.push([s, s + 200]);
  return all;
}

type Build = { positions: number[]; uvs: number[]; materials: number[]; indices: number[] };
const surface = (out: Build): Surface => ({
  positions: Float32Array.from(out.positions),
  uvs: Float32Array.from(out.uvs),
  materials: Uint8Array.from(out.materials),
  indices: Uint32Array.from(out.indices),
});

/** The valley: a wide grid that follows the course from below, finer around it. */
function addValley(out: Build, path: TrackPath): void {
  const every = 20;
  const near: { x: number; y: number; z: number }[] = [];
  for (let i = 0; i < path.x.length; i += every)
    near.push({ x: path.x[i] ?? 0, y: path.y[i] ?? 0, z: path.z[i] ?? 0 });
  const lines = (values: number[]): number[] => {
    const lo = Math.min(...values) - 500;
    const hi = Math.max(...values) + 500;
    const n = Math.min(60, Math.ceil((hi - lo) / 110));
    const inner = Array.from({ length: n + 1 }, (_, i) => lo + ((hi - lo) * i) / n);
    return [lo - 9000, lo - 3500, lo - 1100, ...inner, hi + 1100, hi + 3500, hi + 9000];
  };
  const xs = lines(near.map((p) => p.x));
  const ys = lines(near.map((p) => p.y));
  const first = out.positions.length / 3;
  for (const y of ys)
    for (const x of xs) {
      let sum = 0;
      let weight = 0;
      let nearest = Number.POSITIVE_INFINITY;
      for (const p of near) {
        const d2 = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) + 1;
        const w = 1 / (d2 * d2);
        sum += w * p.z;
        weight += w;
        nearest = Math.min(nearest, d2);
      }
      // it passes well under the track, whose skirts reach down to it
      const sink = nearest < 260 * 260 ? SKIRT : 6;
      out.positions.push(x, y, sum / weight - sink);
      out.uvs.push(x, y);
      out.materials.push(MATERIAL.valley);
    }
  const w = xs.length;
  for (let j = 0; j + 1 < ys.length; j++)
    for (let i = 0; i + 1 < w; i++) {
      const a = first + j * w + i;
      out.indices.push(a, a + 1, a + w + 1, a, a + w + 1, a + w);
    }
}

function addStretch(
  out: Build,
  path: TrackPath,
  from: number,
  to: number,
  section: readonly Band[],
): void {
  const rows = Math.max(1, Math.ceil((to - from) / ROW));
  for (const band of section) {
    const first = out.positions.length / 3;
    for (let r = 0; r <= rows; r++) {
      const s = from + ((to - from) * r) / rows;
      for (const [v, up] of [band.a, band.b]) {
        const p = trackPoint(path, s, v, up);
        out.positions.push(p.x, p.y, p.z);
        out.uvs.push(s, band.fence ? up : band.material === MATERIAL.seats ? v - STAND.v : v);
        out.materials.push(band.material);
      }
    }
    for (let r = 0; r < rows; r++) {
      const a = first + r * 2;
      out.indices.push(a, a + 2, a + 3, a, a + 3, a + 1);
    }
  }
}

/**
 * The stands of a course: a mesh of its own, because a shader of their own draws them. Some video
 * cards run both sides of every branch, so the crowd in the ground's shader cost time in each px of
 * grass too.
 */
export function standMesh(path: TrackPath): Surface {
  const out: Build = { positions: [], uvs: [], materials: [], indices: [] };
  const { v, deep, low, high } = STAND;
  for (const [from, to] of standsOf(path.length)) {
    addStretch(out, path, from, to, standBands());
    // the wall that closes each end
    for (const s of [from, to]) {
      const first = out.positions.length / 3;
      for (const [across, up] of [
        [v, 0],
        [v + deep, 0],
        [v, low],
        [v + deep, high],
      ] as const) {
        const p = trackPoint(path, s, across, up);
        out.positions.push(p.x, p.y, p.z);
        out.uvs.push(s, up);
        out.materials.push(MATERIAL.standWall);
      }
      out.indices.push(first, first + 1, first + 3, first, first + 3, first + 2);
    }
  }
  return surface(out);
}

/** The mesh of a race's course, once per log. */
export function trackMesh(geometry: RaceGeometry, path: TrackPath): TrackMesh {
  const out: Build = { positions: [], uvs: [], materials: [], indices: [] };
  const posts: number[] = [];
  const stretches: Stretch[] = [];
  addValley(out, path);
  const valley = { start: 0, count: out.indices.length };
  const end = path.length + RUN_OUT;
  for (let from = -RUN_IN; from < end; from += STRETCH) {
    const to = Math.min(from + STRETCH, end);
    const start = out.indices.length;
    const firstPost = posts.length / POST_STRIDE;
    addStretch(out, path, from, to, bands());
    POSTS.forEach((post, row) => {
      for (let k = Math.ceil(from / post.every); k * post.every < to; k++) {
        const p = trackPoint(path, k * post.every, post.v);
        posts.push(p.x, p.y, p.z, post.height, row, k);
      }
    });
    const middle = (from + to) / 2;
    const c = trackPoint(path, middle, (VERGE_NEAR + VERGE_FAR) / 2, 15);
    const mm = (middle * 1000) / DRAWN_SCALE;
    stretches.push({
      from,
      to,
      start,
      count: out.indices.length - start,
      firstPost,
      posts: posts.length / POST_STRIDE - firstPost,
      centre: [c.x, c.y, c.z],
      radius: Math.hypot((to - from) / 2, (VERGE_FAR - VERGE_NEAR) / 2 + 20) + 34,
      segment: geometry.segments.find((g) => mm >= g.startMm && mm < g.endMm)?.type ?? "flat",
    });
  }
  return {
    ...surface(out),
    stretches,
    valley,
    posts: Float32Array.from(posts),
  };
}

/** The stretches with something in the picture (a few just outside may come along), in order. */
export function visibleStretches(mesh: TrackMesh, cam: RaceCamera, far = 4500): Stretch[] {
  const { origin: o, forward: f, right: r, up: u, focal } = cam;
  const w = cam.width / 2 / focal;
  const h = cam.height / 2 / focal;
  const slantW = Math.sqrt(1 + w * w);
  const slantH = Math.sqrt(1 + h * h);
  return mesh.stretches.filter(({ centre: c, radius }) => {
    const x = c[0] - o[0];
    const y = c[1] - o[1];
    const z = c[2] - o[2];
    const depth = x * f[0] + y * f[1] + z * f[2];
    if (depth < -radius || depth > far + radius) return false;
    const side = Math.abs(x * r[0] + y * r[1] + z * r[2]);
    const over = Math.abs(x * u[0] + y * u[1] + z * u[2]);
    return side - w * depth <= radius * slantW && over - h * depth <= radius * slantH;
  });
}
