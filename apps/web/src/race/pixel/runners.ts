import {
  type Bolt,
  boltAt,
  burstAt,
  drawnHeight,
  drawnLateral,
  drawnMetres,
  type Eye,
  type Piece,
  project,
  type RaceCamera,
  type RunnerDraw,
  ringsAt,
  type TrackPath,
  trackPoint,
} from "@falconess/race-view";
import type { RaceArtSheets } from "@falconess/schema";
import type { RunnerLook } from "../art/look";
import { PICTURE } from "./shaders";

/** Numbers per picture that faces the camera, and per veil: what the scene's buffers hold. */
export const PICTURE_SIZE = 16;
export const VEIL_SIZE = 16;
/** Colours a palette can have, and rows for each lane: her own, and those of her fire. */
export const PALETTE = 256;
const ROWS = 2;

/** A list of numbers the video card draws from, kept from frame to frame. */
export class Batch {
  readonly data: Float32Array;
  readonly #size: number;
  count = 0;

  constructor(most: number, size: number) {
    this.data = new Float32Array(most * size);
    this.#size = size;
  }
  /** One more; past the last place it is left out. */
  add(...numbers: number[]): void {
    const at = this.count * this.#size;
    if (at >= this.data.length) return;
    this.data.fill(0, at, at + this.#size);
    this.data.set(numbers, at);
    this.count++;
  }
}

/** The colours of a race, RGBA: for each lane, a row with hers and one with her fire's and her trail's. */
export function palettesOf(
  sheets: RaceArtSheets,
  looks: readonly RunnerLook[],
): { data: Uint8Array; width: number; height: number } {
  const height = looks.length * ROWS;
  const data = new Uint8Array(PALETTE * height * 4).fill(255);
  const put = (row: number, colours: readonly string[]) => {
    colours.forEach((hex, i) => {
      const rgb = Number.parseInt(hex, 16);
      data.set([rgb >> 16, (rgb >> 8) & 255, rgb & 255], (row * PALETTE + i) * 4);
    });
  };
  looks.forEach(({ palette, fire }, lane) => {
    const own = sheets.palettes[palette];
    const fires = sheets.fires[fire];
    if (own === undefined || fires === undefined)
      throw new Error(`race art: no colours for "${palette}" and "${fire}"`);
    put(lane * ROWS, own.match(/.{6}/g) ?? []);
    put(lane * ROWS + 1, [...fires.tones, ...trailOf(fires).map(([tone]) => tone), "ffffff"]);
  });
  return { data, width: PALETTE, height };
}
/** The tones a trail is drawn with: its last two, without the white of the middle when it has one. */
const trailOf = ({ trail }: RaceArtSheets["fires"][string]) =>
  trail.length > 3 ? trail.slice(-3, -1) : trail.slice(-2);
/** Places of the trail's tones and of white in the row of her fire. */
const TRAIL = 4;
const WHITE = 6;

/** Numbers of a drawing in `RaceArtFrame` before its jets: its place and four points. */
const JETS = 12;
/** The ground point's place there, tenths of a px down from its top. */
const GROUND_Y = 5;
/** Metres the nearest of a drawing's feet may stand in front of its point on the ground. */
const MOST_STAND = 12;
/** How far apart the two flames of a wing with a wide nozzle are from its middle, clip metres. */
const TWIN = { mule: 0.95 } as const satisfies Record<string, number>;
/** A drawing of `size` px is this many clip metres tall. */
const CLIP_METRES = 6.44;

/** Where a drawing is, in three numbers and its packed size. */
const placeOf = ({ x, y, frame }: RunnerDraw): [number, number, number, number] => [
  x,
  y,
  (frame[0] ?? 0) + (frame[1] ?? 0) * 4096,
  (frame[2] ?? 0) + (frame[3] ?? 0) * 256,
];

/**
 * Puts the runners of a frame in the lists: each drawing with its flames, the light edge that keeps
 * two apart where one covers the other, the shadows and the trails. `drawn` comes from
 * `drawRunners`, the farthest first; `row` is the race's, so the same row is the same picture.
 */
export function addRunners(
  pictures: Batch,
  veils: Batch,
  scene: {
    path: TrackPath;
    stage: Parameters<typeof drawnMetres>[0];
    sheets: RaceArtSheets;
    followed: number;
    /** The bolts of the dives on now, by lane, and the seconds since each one landed. */
    bolts?: ReadonlyMap<number, readonly [Bolt, number]> | undefined;
    /** Reduced motion: the bolt without its star and its rings. */
    still?: boolean;
  },
  cam: RaceCamera,
  row: number,
  drawn: readonly RunnerDraw[],
  shake: readonly [number, number],
): void {
  const [sx, sy] = shake;
  const beat = Math.floor(row * 2);
  const down = Math.max(0.1, -cam.forward[2]);
  for (const d of drawn) {
    if (!d.shadowShown) continue;
    const at = Array.from(d.shadow, (n, k) => n + (k % 2 ? sy : sx));
    veils.add(...at, ...Array.from(d.shadowDepth, (deep) => deep - 1), 0, -1, 0.56, 0.56);
  }
  let last = Number.POSITIVE_INFINITY;
  const before: { d: RunnerDraw; place: [number, number, number, number] }[] = [];
  for (const d of drawn) {
    const moved = { ...d, x: d.x + sx, y: d.y + sy };
    const jets: [number, number][] = [];
    for (let i = JETS; i + 1 < d.frame.length; i += 2)
      jets.push([
        moved.x + (d.frame[i] ?? 0) / scene.sheets.points.scale,
        moved.y + (d.frame[i + 1] ?? 0) / scene.sheets.points.scale,
      ]);
    // her bolt is taller than she is: it stays when she is out of the picture
    const bolt = scene.bolts?.get(d.lane);
    if (bolt !== undefined) addBolt(veils, scene, cam, row, d, d.shown ? jets : [], shake, bolt);
    if (d.depth <= 0 || (!d.shown && !d.shadowShown)) continue;
    const [, , w = 0, h = 0] = d.frame;
    // her feet go below her point on the ground, where the turf is nearer than she is
    const below = Math.max(0, h - (d.frame[GROUND_Y] ?? 0) / 10);
    const stand = Math.min(MOST_STAND, 1 + (below * d.depth) / cam.focal / down);
    // the nearest covers the others, whatever each one stands
    last = Math.min(last - 0.02, d.depth - stand);
    if (bolt === undefined) addTrail(veils, scene, cam, row, d, jets, shake);
    if (!d.shown) continue;
    const place = placeOf(moved);
    pictures.add(moved.x, moved.y, w, h, last, PICTURE.drawing, 0, d.lane * ROWS, ...place);
    for (const other of before) {
      const left = Math.max(moved.x - 1, other.place[0]);
      const top = Math.max(moved.y - 1, other.place[1]);
      const right = Math.min(moved.x + w + 1, other.place[0] + (other.d.frame[2] ?? 0));
      const bottom = Math.min(moved.y + h + 1, other.place[1] + (other.d.frame[3] ?? 0));
      if (right <= left || bottom <= top) continue;
      const box = [left, top, right - left, bottom - top];
      pictures.add(...box, last - 0.005, PICTURE.rim, 0, 0, ...place, ...other.place);
    }
    before.push({ d: moved, place });
    addFlames(pictures, d, jets, last + 0.01, beat);
  }
}

function addFlames(
  pictures: Batch,
  d: RunnerDraw,
  jets: readonly (readonly [number, number])[],
  depth: number,
  beat: number,
): void {
  const long = d.flameLength * (beat % 2 ? 0.94 : 1.06);
  const wide = d.flameWidth;
  if (d.heat <= 0 || long < 2 || wide < 0.6) return;
  // against the way she goes on the screen
  const angle = (d.tilt * Math.PI) / 180;
  const dx = -Math.cos(angle);
  const dy = Math.sin(angle);
  const twin = Object.hasOwn(TWIN, d.kit.wing) ? TWIN[d.kit.wing as keyof typeof TWIN] : 0;
  const apart = (twin * d.size) / CLIP_METRES;
  for (const [jx, jy] of jets)
    for (const side of apart > 0 ? [-apart, apart] : [0]) {
      const x = jx - dy * side;
      const y = jy + dx * side;
      const room = wide * 1.5 + 1.5;
      const left = Math.floor(Math.min(x, x + dx * long) - room);
      const top = Math.floor(Math.min(y, y + dy * long) - room);
      const w = Math.ceil(Math.max(x, x + dx * long) + room) - left;
      const h = Math.ceil(Math.max(y, y + dy * long) + room) - top;
      const colours = d.lane * ROWS + 1;
      pictures.add(left, top, w, h, depth, PICTURE.flame, 0, colours, x, y, dx, dy, long, wide);
      // its beat and its heat end the list
      const end = pictures.count * PICTURE_SIZE;
      pictures.data[end - 2] = beat;
      pictures.data[end - 1] = d.heat;
    }
}

/** Rows her trail goes back: in the air, in a dive and on the ground. */
const TRAIL_ROWS = { air: [4.2, 5.2], dive: [4.2, 3.4], ground: [1.5, 1.6] } as const;

/** The trail she leaves: where she was, from her jets back, thinner and fainter. */
function addTrail(
  veils: Batch,
  { path, stage, sheets, followed }: Parameters<typeof addRunners>[2],
  cam: RaceCamera,
  row: number,
  d: RunnerDraw,
  jets: readonly (readonly [number, number])[],
  shake: readonly [number, number],
): void {
  const { lane } = d;
  const hers = lane === followed;
  const air = drawnHeight(stage, lane, row) > 1;
  const dive = d.effect === "dive";
  const rows = TRAIL_ROWS[dive ? "dive" : air ? "air" : "ground"][hers ? 1 : 0];
  const points = air || dive ? 26 : 10;
  const lateral = drawnLateral(stage, lane, row);
  const course: [number, number, number][] = [];
  for (let i = 0; i < points; i++) {
    const then = row - (rows * i) / (points - 1);
    if (then < 0) break;
    const up = smoothHeight(stage, lane, then, row);
    course.push([
      drawnMetres(stage, lane, then),
      lateral,
      up + 1.2 + 2.2 * Math.max(0, 1 - up / 6),
    ]);
  }
  const at = (back: number, side: number, up: number): [number, number, number] | null => {
    const [s, v, z] = course[back] ?? [0, 0, 0];
    const p = trackPoint(path, s, v + side, z + up);
    const seen = project(cam, p.x, p.y, p.z);
    return seen[2] < 6 ? null : [seen[0] + shake[0], seen[1] + shake[1], seen[2]];
  };
  const first = at(0, 0, 0);
  if (first === null || jets.length === 0 || course.length < 2) return;
  const jx = jets.reduce((n, j) => n + j[0], 0) / jets.length - first[0];
  const jy = jets.reduce((n, j) => n + j[1], 0) / jets.length - first[1];
  const scale = cam.focal / first[2];
  const line = (from: number, side: number, up: number): Line | null => {
    const out: Line = [];
    for (let i = from; i < course.length; i++) {
      const p = at(i, side, up);
      if (p === null) return null;
      // it starts at the jets and ends where she was
      const near = 1 - (0.6 * (i - from)) / (course.length - 1 - from);
      out.push([p[0] + jx * near, p[1] + jy * near, p[2]]);
    }
    return out;
  };
  const wide = Math.min((hers ? 1.25 : 1.1) * scale * (air || dive ? 1 : 0.55), hers ? 8 : 5.5);
  const colours = lane * ROWS + 1;
  const fire = sheets.fires[d.kit.fire];
  const solid = hers ? 0.8 : 0.62;
  const middle = line(0, 0, 0);
  if (middle !== null && fire !== undefined)
    trailOf(fire).forEach(([, share], i) => {
      ribbon(veils, middle, wide * share, 1.3, solid, colours, TRAIL + i);
    });
  // in the air, a thin white line from each tip
  if (air && hers)
    for (const side of [-3.3, 3.3]) {
      const tip = line(1, side, 0.6);
      if (tip !== null) ribbon(veils, tip, 1, 0.3, 0.62, colours, WHITE);
    }
}

/** Metres her light stands behind her: she, and whoever runs nearer, covers it. */
const BEHIND = 1.5;

/** The bolt of her dive in the tones of her fire, instead of her trail, with its star and its rings. */
function addBolt(
  veils: Batch,
  { path, still }: Parameters<typeof addRunners>[2],
  cam: RaceCamera,
  row: number,
  d: RunnerDraw,
  jets: readonly (readonly [number, number])[],
  [sx, sy]: readonly [number, number],
  [bolt, seconds]: readonly [Bolt, number],
): void {
  const eye: Eye = (along, lateral, up) => {
    const p = trackPoint(path, along, lateral, up);
    const [x, y, depth] = project(cam, p.x, p.y, p.z);
    return depth < 12 ? null : [x + sx, y + sy, depth, cam.focal / depth];
  };
  const fire = d.lane * ROWS + 1;
  const put =
    (behind: number): Piece =>
    (corners, depth, tone) => {
      const deep = depth + behind;
      veils.add(...corners, deep, deep, deep, deep, fire, tone, 1, 1);
    };
  const n = jets.length;
  const start: [number, number] | null =
    n > 0
      ? [jets.reduce((sum, j) => sum + j[0], 0) / n, jets.reduce((sum, j) => sum + j[1], 0) / n]
      : null;
  if (!still) ringsAt(bolt, seconds, eye, put(-1));
  boltAt(bolt, row, seconds, eye, start, put(BEHIND));
  if (!still) burstAt(bolt, seconds, eye, put(BEHIND));
}

type Line = [number, number, number][];

/** Her height `then`, rounded so the turn into a dive has no elbow, and exact at her body. */
function smoothHeight(
  stage: Parameters<typeof drawnHeight>[0],
  lane: number,
  then: number,
  row: number,
): number {
  const exact = drawnHeight(stage, lane, then);
  const share = Math.min(1, (row - then) / 1.2);
  if (share <= 0) return exact;
  let sum = 0;
  let weights = 0;
  for (let j = -4; j <= 4; j++) {
    const weight = Math.exp(-0.5 * (j / 2) ** 2);
    weights += weight;
    sum += weight * drawnHeight(stage, lane, Math.max(0, Math.min(then + 0.45 * j, row)));
  }
  return (1 - share) * exact + (share * sum) / weights;
}

/** A line of the picture as quads that share their sides, narrower and fainter to its end. */
function ribbon(
  veils: Batch,
  line: Line,
  wide: number,
  taper: number,
  solid: number,
  row: number,
  colour: number,
): void {
  const run = [0];
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1] as Line[number], line[i] as Line[number]];
    run.push((run[i - 1] ?? 0) + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const whole = run.at(-1) ?? 0;
  // too short to see, or so near the lens that it would cross the whole picture
  if (whole < 2 || whole > 2500) return;
  const side = line.map((p, i) => {
    const a = line[Math.max(0, i - 1)] as Line[number];
    const b = line[Math.min(line.length - 1, i + 1)] as Line[number];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const share = (run[i] ?? 0) / whole;
    const thick = wide * (1 - share) ** taper;
    const half = Math.max(thick, 1.15) / 2;
    return {
      p,
      x: (-(b[1] - a[1]) / length) * half,
      y: ((b[0] - a[0]) / length) * half,
      thick,
      alpha: thick < 0.35 ? 0 : solid * (1 - share) ** 0.8,
    };
  });
  for (let i = 0; i + 1 < side.length; i++) {
    const a = side[i] as (typeof side)[number];
    const b = side[i + 1] as (typeof side)[number];
    if (a.thick < 0.35) break;
    veils.add(
      ...[a.p[0] - a.x, a.p[1] - a.y, b.p[0] - b.x, b.p[1] - b.y],
      ...[b.p[0] + b.x, b.p[1] + b.y, a.p[0] + a.x, a.p[1] + a.y],
      ...[a.p[2], b.p[2], b.p[2], a.p[2]],
      ...[row, colour, a.alpha, b.alpha],
    );
  }
}
