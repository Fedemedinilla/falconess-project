import type { RaceArtFrame, RaceArtPose, RaceArtSheets, RaceArtView } from "@falconess/schema";
import { HOP_TICKS } from "./flight-view.js";
import { type Flight, flightsOf, project, type RaceCamera } from "./race-camera.js";
import {
  footMetres,
  footRow,
  type Gait,
  gaitOf,
  HOP_LOAD,
  hopRows,
  isDive,
  type Landing,
  phaseAtMetres,
  pushOf,
} from "./race-gait.js";
import {
  BAND_HEIGHT,
  drawnHeight,
  drawnLateral,
  drawnMetres,
  type RaceStage,
  smoothstep,
} from "./race-stage.js";
import { headingAt, type Point, trackPoint } from "./track-path.js";

/**
 * What to draw of the eight runners in a frame of the pixel view (carrera-grafica.md §5-6): which
 * drawing of the art package, where, how big, in which order, with its shadow and its flame. It
 * knows nothing of Pixi. Everything is a function of the row and the camera: the same two give the
 * same list, played, sought or rewound.
 *
 * Body, wing, palette, run, dive and fire come apart in the `RunnerKit`, so any of them can change
 * without touching this. What is drawn is always in the package: a size it does not have gives way
 * to the nearest one of that body and view, and is counted in `missing`.
 */

/** What one runner wears: ids of the tables of the art package. */
export type RunnerKit = {
  readonly body: string;
  readonly wing: string;
  readonly run: string;
  /** Null: no dive of her own. */
  readonly dive: string | null;
  readonly fire: string;
  readonly palette: string;
};

/**
 * Height (px, standing) in the package of 56 px (owner, 2026-12-31 and 2027-01-01): the player's
 * and the other ones' at least, and exactly that of a rival the camera follows. `open` is for the
 * open shot, where everyone is small.
 */
export const RUNNER_PX = {
  player: 56,
  followed: 45,
  rival: 37,
  open: { player: 41, followed: 37, rival: 23 },
} as const;
const PACKAGE_PX = 56;

/** The model of the factory stands 2.8 units; the clips drew its unit 2.3 m long for 49 px. */
const UNITS_TALL = 2.8;
const CLIP_PX = 49;
/** An open shot looks back from high: degrees from the side to the face, and over the ground. */
const OPEN_TURN = [40, 52] as const;
const OPEN_HIGH = [16, 24] as const;
/** From this part of an open shot on, the eight are drawn in its view. */
const OPEN_VIEW = 0.02;

/** Nearer than this (drawn metres) nobody is drawn: she would fill the picture. */
const NEAR = 8;
const DEG = 180 / Math.PI;

export type RunnerEffect = "none" | "cruise" | "hop" | "dive" | "surge";

/** One runner in the frame. The list and its items are written again by the next `drawRunners`. */
export type RunnerDraw = {
  lane: number;
  kit: RunnerKit;
  /** False: nothing of her is in the picture. Then the rest of the drawing may be anything. */
  shown: boolean;
  /** The drawing: its place in `sheets.frames`, and the frame itself. */
  view: RaceArtView;
  tier: number;
  pose: RaceArtPose;
  index: number;
  frame: RaceArtFrame;
  /** Top left corner, whole px of the buffer. The drawing is never scaled, turned nor mirrored. */
  x: number;
  y: number;
  /** Standing height of the drawings she got, px. */
  size: number;
  /** The size she should have is not in the package. */
  sizeMissing: boolean;
  /** Drawn metres from the camera. */
  depth: number;
  /** The foot on the ground is footfall `step` of her gait; −1 left, 1 right, 0 none. */
  foot: -1 | 0 | 1;
  step: number;
  /** Where she is going on the screen: degrees over the right. The flame goes the other way. */
  tilt: number;
  /** Corners of the shadow on the ground, x and y by turns. */
  shadow: Float64Array;
  shadowShown: boolean;
  /** What her wing does, rows since it began and rows it lasts. */
  effect: RunnerEffect;
  effectRow: number;
  effectRows: number;
  /** Each jet's flame: px long, px wide and 0..1 hot. */
  flameLength: number;
  flameWidth: number;
  heat: number;
};

export type RunnerDraws = {
  /** The eight, the farthest first. */
  readonly list: RunnerDraw[];
  /** How many of the shown did not get the size they should. */
  missing: number;
  /** Working memory. */
  readonly work: Scratch;
};

type Poses = Partial<Record<RaceArtPose, readonly (RaceArtFrame | null)[]>>;
type SizeSheet = { readonly tier: number; readonly poses: Poses };
type ViewSheet = {
  readonly view: RaceArtView;
  readonly turn: number;
  readonly elevation: number;
  /** Largest first. */
  readonly sizes: readonly SizeSheet[];
  /** The poses it has in every size. */
  readonly has: ReadonlySet<string>;
};

type Runner = {
  readonly kit: RunnerKit;
  readonly gait: Gait;
  readonly views: readonly ViewSheet[];
  /** Her view for the open shot, if her body has it. */
  readonly opened: ViewSheet | null;
  readonly feet: readonly number[];
  readonly tall: number;
  readonly landing: RaceArtPose;
  readonly slides: number;
  /** Her poses in a hop: one set after another. */
  readonly hops: readonly RaceArtPose[];
  readonly clearance: number;
  readonly flame: readonly [number, number];
  /** How much stronger than in flight she burns out of a dive. */
  readonly surge: number;
};

export type RunnersPlan = {
  readonly stage: RaceStage;
  readonly player: number;
  readonly runners: readonly Runner[];
  /** Standing heights of the package, largest first. */
  readonly tiers: readonly number[];
  readonly scale: number;
  readonly metresPerUnit: number;
  readonly clipMetresPerUnit: number;
  readonly footLateral: number;
  /** Drawings of a step in the air. */
  readonly airs: number;
};

const own = <T>(table: Readonly<Record<string, T>>, id: string, what: string): T => {
  const row = Object.hasOwn(table, id) ? table[id] : undefined;
  if (row === undefined) throw new Error(`race art: no ${what} "${id}"`);
  return row;
};

/** The drawings of a body by view and size, from the keys `body/view/tier`. */
function viewsOf(sheets: RaceArtSheets, body: string): ViewSheet[] {
  const out: ViewSheet[] = [];
  for (const [name, { azimuth, elevation }] of Object.entries(sheets.views)) {
    const sizes: SizeSheet[] = [];
    sheets.tiers.forEach((_, tier) => {
      const poses = sheets.frames[`${body}/${name}/${tier}`];
      if (poses !== undefined) sizes.push({ tier, poses });
    });
    // the package counts from the front of her, the camera from her side
    const view = name as RaceArtView;
    const has = new Set(
      Object.keys(sizes[0]?.poses ?? {}).filter((p) =>
        sizes.every((s) => s.poses[p as RaceArtPose] !== undefined),
      ),
    );
    if (sizes.length > 0) out.push({ view, turn: 90 + azimuth, elevation, sizes, has });
  }
  return out;
}

/** What the eight wear set on a race, once per stage. `kits` go by lane. */
export function runnersPlan(
  stage: RaceStage,
  sheets: RaceArtSheets,
  kits: readonly RunnerKit[],
  player: number,
): RunnersPlan {
  const { gait, size } = sheets;
  const runners = stage.model.tracks.map(({ lane }): Runner => {
    const kit = kits[lane];
    if (kit === undefined) throw new Error(`race art: lane ${lane} wears nothing`);
    const body = own(sheets.bodies, kit.body, "body");
    const wing = own(sheets.drawnWings, kit.wing, "wing");
    const views = viewsOf(sheets, kit.body);
    const has = (pose: RaceArtPose) => views.some((v) => v.has.has(pose));
    for (const pose of [...STEPS, ...AIR, body.landing])
      if (!has(pose)) throw new Error(`race art: body "${kit.body}" has no "${pose}"`);
    return {
      kit,
      gait: gaitOf(stage, lane, flightsOf(stage.model, lane, stage), {
        share: own(sheets.runs, kit.run, "run").stride,
        base: gait.strideMetres.base,
        perSpeed: gait.strideMetres.perMetrePerSecond,
        leaps: has("finish"),
      }),
      views,
      opened: views.find((v) => v.view === "intro") ?? null,
      feet: body.feet,
      tall: body.tall,
      landing: body.landing,
      slides: views[0]?.sizes[0]?.poses[body.landing]?.length ?? 1,
      hops: (["dash", "dashLow", "dashWide"] as const).filter(has),
      clearance: wing.clearance,
      flame: wing.flame,
      surge: kit.dive === null ? 1.6 : own(sheets.dives, kit.dive, "dive").surge.flame,
    };
  });
  return {
    stage,
    player,
    runners,
    tiers: sheets.tiers.map((t) => t * size),
    scale: sheets.points.scale,
    metresPerUnit: gait.metresPerUnit,
    clipMetresPerUnit: (gait.metresPerUnit * size) / CLIP_PX,
    footLateral: gait.footLateral,
    airs: gait.airs,
  };
}

/** An empty list for `drawRunners` to write in: one per canvas, kept from frame to frame. */
export function runnerDraws(plan: RunnersPlan): RunnerDraws {
  const list = plan.runners.map(
    ({ kit }, lane): RunnerDraw => ({
      lane,
      kit,
      shown: false,
      view: "low",
      tier: 0,
      pose: "cL",
      index: 0,
      frame: NOTHING,
      x: 0,
      y: 0,
      size: 0,
      sizeMissing: false,
      depth: 0,
      foot: 0,
      step: 0,
      tilt: 0,
      shadow: new Float64Array(8),
      shadowShown: false,
      effect: "none",
      effectRow: 0,
      effectRows: 0,
      flameLength: 0,
      flameWidth: 0,
      heat: 0,
    }),
  );
  return { list, missing: 0, work: scratch() };
}

const NOTHING: RaceArtFrame = [0, 0, 1, 1];
const STEPS = ["cL", "aL", "cR", "aR", "pR", "tL", "ign", "dash", "settle"] as const;
const AIR = ["take", "low", "stoop", "pull"] as const;

/** Places of the points in a frame: after the rectangle, x and y by turns. */
const GROUND = 4;
const SPINE = 6;
const BALL_L = 8;
const BALL_R = 10;

/** How far into the air of a hop she opens the legs to land, and reaches down with the foot. */
const HOP_SETTLE = 0.86;
const HOP_REACH = 0.945;
/** A foot may be this far (units) out of its poses and still be on the ground. */
const FOOT_SLACK = 0.06;
/** Who pushes off is bent: her back is at this part of the height it has in flight. */
const CROUCH = 0.9;
/** Under this height (drawn metres) she takes off or comes down; over it she flies. */
const LIFTS = 13;

const isRight = (k: number): boolean => (k & 1) === 1;
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp = (x: number, a: number, b: number): number => Math.min(Math.max(x, a), b);

/** How she is at an instant, before knowing where that is on the screen. */
type Stance = {
  mode: "air" | "slide" | "foot" | "step" | "hop" | "leap" | "coil";
  pose: RaceArtPose;
  index: number;
  /** Last footfall, part of the way to the next one, and height of the hop (units × metres). */
  k: number;
  q: number;
  up: number;
};

/** The group of poses of footfall `k`: into a hop, out of it, or a plain one. */
function footPose(g: Gait, k: number): RaceArtPose {
  if (pushOf(g, k) >= 0) return "pR";
  if (pushOf(g, k - 1) >= 0) return "tL";
  return isRight(k) ? "cR" : "cL";
}

/** Her hops are not alike: a little higher or lower, and hers in other poses. */
const hopLift = (lane: number, i: number): number => 0.2 * Math.sin(lane * 2.1 + i * 2.6);
const hopPose = (r: Runner, i: number): RaceArtPose => r.hops[i % r.hops.length] ?? "dash";

/** Height of the soles in a hop: up at once, a long flat stretch, down at once. No parabola. */
function hopHeight(r: Runner, lane: number, i: number, q: number): number {
  const flat =
    smoothstep(-0.02, 0.14, q) *
    (1 - 0.16 * smoothstep(0.2, 0.85, q)) *
    (1 - smoothstep(0.85, 1.02, q));
  const more = hopLift(lane, i) * smoothstep(0, 0.15, q) * (1 - smoothstep(0.8, 1, q));
  return Math.max(0.25, 0.25 + (r.clearance - 0.25) * flat + more);
}

/** The landing she slides out of at `metres`, or null. */
function slideAt(g: Gait, row: number, metres: number): Landing | null {
  for (let i = g.landings.length - 1; i >= 0; i--) {
    const l = g.landings[i];
    if (l !== undefined && row >= l.row) return metres < l.metres + l.slide ? l : null;
  }
  return null;
}

function stanceAt(plan: RunnersPlan, lane: number, w: Scratch): void {
  const { row, metres, height, hm, stance: out } = w;
  const r = plan.runners[lane] as Runner;
  const g = r.gait;
  out.k = 0;
  out.q = 0;
  out.up = 0;

  for (const f of g.flights) {
    if (!isDive(f) || row < f.fall || row >= f.land) continue;
    const t = (row - f.fall) / (f.land - f.fall);
    const short = f.land - f.fall < 3;
    out.mode = "air";
    out.pose = t < 0.86 || short ? "stoop" : "pull";
    out.index = t < 0.06 ? 0 : t < 0.25 ? 1 : t < 0.6 ? 2 : t < 0.86 || short ? 3 : 0;
    return;
  }
  if (height > 1) {
    const climbs = drawnHeight(plan.stage, lane, row + 0.5) >= height;
    out.mode = "air";
    out.pose = height >= LIFTS ? "low" : climbs ? "take" : "pull";
    out.index = height >= LIFTS ? Math.floor(row * 0.55 + lane) % 4 : climbs ? 1 : 0;
    return;
  }

  // the slide ends where the first foot of the run comes down in front of her
  const reach = r.feet[0] ?? 0;
  const down = slideAt(g, row, metres + reach * hm);
  if (down !== null) {
    const part = (metres - down.metres) / Math.max(down.slide - reach * hm, 0.01);
    out.mode = "slide";
    out.pose = r.landing;
    out.index = clamp(Math.floor(r.slides * part), 0, r.slides - 1);
    return;
  }

  const last = r.feet.length - 1;
  const off = r.feet[last] ?? 0;
  const before = Math.floor(phaseAtMetres(g, metres));
  for (let k = before + 1; k >= before; k--) {
    const ahead = (footMetres(g, k) - metres) / hm;
    if (ahead < off - FOOT_SLACK || ahead > reach + FOOT_SLACK) continue;
    let best = 0;
    for (let i = 1; i <= last; i++)
      if (Math.abs(ahead - (r.feet[i] ?? 0)) < Math.abs(ahead - (r.feet[best] ?? 0))) best = i;
    out.mode = "foot";
    out.pose = footPose(g, k);
    out.index = best;
    out.k = k;
    return;
  }

  const a = footMetres(g, before) - off * hm;
  const b = footMetres(g, before + 1) - reach * hm;
  const q = clamp((metres - a) / Math.max(b - a, 0.01), 0, 0.999);
  out.k = before;
  out.q = q;
  const hop = pushOf(g, before);
  if (hop >= 0) {
    out.mode = "hop";
    out.up = hopHeight(r, lane, hop, q);
    if (q < 0.13) {
      out.pose = "ign";
      out.index = q < 0.055 ? 0 : 1;
    } else if (q < HOP_SETTLE) {
      out.pose = hopPose(r, hop);
      // the legs move with the metres, as in the run
      out.index = Math.floor(metres / 7);
    } else {
      out.pose = q < HOP_REACH ? "settle" : "tL";
      out.index = 0;
    }
  } else if (before === g.leap) {
    out.mode = "leap";
    out.up = 0.15 + 5 * q * (1 - q);
    if (q < 0.12 || q > 0.9) {
      out.pose = footPose(g, q < 0.12 ? before : before + 1);
      out.index = q < 0.12 ? last : 0;
    } else {
      out.pose = "finish";
      out.index = q < 0.2 ? 0 : q < 0.84 ? 1 : 2;
    }
  } else if (q > 0.5 && pushOf(g, before + 1) >= 0) {
    // she coils for the push before the foot is down
    out.mode = "coil";
    out.up = 0.1 + 5.2 * q * (1 - q);
    out.pose = "pR";
    out.index = 0;
  } else {
    out.mode = "step";
    out.pose = isRight(before) ? "aR" : "aL";
    out.index = Math.floor(q * plan.airs);
  }
}

/**
 * The view nearest to how the camera sees her, of those of her body with the pose. An open shot has
 * its own, for all eight: if each took hers, some would be seen from the side and some from ahead.
 */
function viewFor(
  r: Runner,
  pose: RaceArtPose,
  turn: number,
  elevation: number,
  open: number,
): ViewSheet {
  const { opened } = r;
  if (open > OPEN_VIEW && opened !== null && opened.has.has(standIn(opened, pose))) return opened;
  let best: ViewSheet | undefined;
  let high = 0;
  let side = 0;
  for (const v of r.views) {
    if (!v.has.has(pose)) continue;
    const h = Math.abs(elevation - v.elevation);
    const s = Math.abs(turn - v.turn);
    if (best !== undefined && (h > high || (h === high && s >= side))) continue;
    best = v;
    high = h;
    side = s;
  }
  // `runnersPlan` checked that each pose has one
  return best as ViewSheet;
}

/** The size nearest to `want` px, by its ratio. */
function tierFor(plan: RunnersPlan, sizes: readonly SizeSheet[] | null, want: number): number {
  let best = 0;
  let far = Number.POSITIVE_INFINITY;
  const n = sizes === null ? plan.tiers.length : sizes.length;
  for (let i = 0; i < n; i++) {
    const px = plan.tiers[sizes === null ? i : (sizes[i]?.tier ?? 0)] ?? 1;
    const d = want > px ? want / px : px / want;
    if (d < far) {
      far = d;
      best = i;
    }
  }
  return best;
}

/** How tall she should be: her true size, but never too small to be read. */
function wantedPx(plan: RunnersPlan, lane: number, truePx: number, open: number): number {
  const { player, stage } = plan;
  const { open: small } = RUNNER_PX;
  const k = (plan.tiers[0] ?? PACKAGE_PX) / PACKAGE_PX;
  if (lane === player) return Math.max(truePx, k * mix(RUNNER_PX.player, small.player, open));
  if (lane === stage.followed) return k * mix(RUNNER_PX.followed, small.followed, open);
  // and no rival is bigger than the one the camera follows
  const most = stage.followed === player ? RUNNER_PX.player : RUNNER_PX.followed;
  return clamp(truePx, k * mix(RUNNER_PX.rival, small.rival, open), k * most);
}

/**
 * A view without the poses of a hop gives the plain ones: the same foot, the flight for the way
 * between, and the take-off for the push and to land, or a wing that runs folded would open at once.
 */
const PLAIN: Partial<Record<RaceArtPose, RaceArtPose>> = {
  ...{ pR: "cR", tL: "cL", ign: "take", settle: "take" },
  ...{ dash: "low", dashLow: "low", dashWide: "low" },
};
const standIn = (view: ViewSheet, pose: RaceArtPose): RaceArtPose =>
  view.has.has(pose) ? pose : (PLAIN[pose] ?? pose);

function frameOf(size: SizeSheet, pose: RaceArtPose, index: number): RaceArtFrame | null {
  const set = size.poses[pose] ?? size.poses[PLAIN[pose] ?? pose];
  return set?.[index % set.length] ?? null;
}

/** What `drawRunners` works with and throws away, kept so that a frame allocates nothing. */
type Scratch = {
  row: number;
  /** Where she is, and the drawn metres one unit of her body takes up at the size she is drawn. */
  metres: number;
  lateral: number;
  height: number;
  hm: number;
  point: Point;
  /** Her soles, and her place on the ground. */
  sole: [number, number, number];
  floor: [number, number, number];
  other: [number, number, number];
  /** How the camera sees someone: degrees from her side towards her face, and over the ground. */
  turn: number;
  high: number;
  stance: Stance;
  /** Px from her place on the ground to the drawing's, at a footfall. */
  dx: number;
  dy: number;
};

const scratch = (): Scratch => ({
  row: 0,
  metres: 0,
  lateral: 0,
  height: 0,
  hm: 1,
  point: { x: 0, y: 0, z: 0 },
  sole: [0, 0, 0],
  floor: [0, 0, 0],
  other: [0, 0, 0],
  turn: 0,
  high: 0,
  stance: { mode: "step", pose: "aL", index: 0, k: 0, q: 0, up: 0 },
  dx: 0,
  dy: 0,
});

/** A point of the course on the screen. */
function onScreen(
  plan: RunnersPlan,
  cam: RaceCamera,
  w: Scratch,
  s: number,
  v: number,
  up: number,
  out: [number, number, number],
): void {
  const p = trackPoint(plan.stage.path, s, v, up, w.point);
  project(cam, p.x, p.y, p.z, out);
}

function look(plan: RunnersPlan, cam: RaceCamera, w: Scratch, s: number, v: number, up: number) {
  const p = trackPoint(plan.stage.path, s, v, up, w.point);
  const x = p.x - cam.origin[0];
  const y = p.y - cam.origin[1];
  const heading = headingAt(plan.stage.path, s);
  const c = Math.cos(heading);
  const n = Math.sin(heading);
  w.turn = Math.atan2(-x * c - y * n, y * c - x * n) * DEG;
  w.high = Math.atan2(cam.origin[2] - p.z, Math.sqrt(x * x + y * y)) * DEG;
}

/** Where the drawing of contact pose `i` of footfall `k` would be if she stood on it now. */
function standing(
  plan: RunnersPlan,
  cam: RaceCamera,
  w: Scratch,
  r: Runner,
  size: SizeSheet,
  k: number,
  i: number,
): void {
  const { metres, lateral, hm } = w;
  const f = frameOf(size, footPose(r.gait, k), i) ?? NOTHING;
  const right = isRight(k);
  const ball = right ? BALL_R : BALL_L;
  const side = (right ? -1 : 1) * plan.footLateral * hm;
  onScreen(plan, cam, w, metres + (r.feet[i] ?? 0) * hm, lateral + side, 0, w.other);
  w.dx = w.other[0] - w.floor[0] - ((f[ball] ?? 0) - (f[GROUND] ?? 0)) / plan.scale;
  w.dy = w.other[1] - w.floor[1] - ((f[ball + 1] ?? 0) - (f[GROUND + 1] ?? 0)) / plan.scale;
}

/** From her soles up to her back in a pose, px (below 0: up). */
const backOf = (plan: RunnersPlan, f: RaceArtFrame | null): number =>
  f === null ? 0 : ((f[SPINE + 1] ?? 0) - (f[GROUND + 1] ?? 0)) / plan.scale;

/** The corner of the drawing: it hangs from the planted foot, from the soles or from the back. */
function place(
  plan: RunnersPlan,
  cam: RaceCamera,
  w: Scratch,
  r: Runner,
  size: SizeSheet,
  d: RunnerDraw,
): void {
  const { scale } = plan;
  const { stance: st, sole, floor, metres, lateral, height, hm } = w;
  const f = d.frame;
  const lane = d.lane;
  const groundX = (f[GROUND] ?? 0) / scale;
  const groundY = (f[GROUND + 1] ?? 0) / scale;
  let x: number;
  let y: number;
  if (st.mode === "air") {
    // from her soles on the ground to her back in flight: at once, her body would jump 25 px
    const climbs = st.pose === "take" || st.pose === "low";
    const low = climbs
      ? CROUCH * (1 - smoothstep(1, BAND_HEIGHT[1], height))
      : 1 - smoothstep(0, LIFTS, height);
    x = sole[0] - (f[SPINE] ?? 0) / scale;
    y = sole[1] - mix((f[SPINE + 1] ?? 0) / scale, groundY, low);
  } else if (st.mode === "slide") {
    x = sole[0] - groundX;
    y = sole[1] - groundY;
  } else if (st.mode === "foot") {
    const right = isRight(st.k);
    const ball = right ? BALL_R : BALL_L;
    // the foot stays where it fell, also across the track while she drifts
    const v = drawnLateral(plan.stage, lane, footRow(r.gait, st.k));
    const side = (right ? -1 : 1) * plan.footLateral * hm;
    onScreen(plan, cam, w, footMetres(r.gait, st.k), v + side, 0, w.other);
    x = w.other[0] - (f[ball] ?? 0) / scale;
    y = w.other[1] - (f[ball + 1] ?? 0) / scale;
  } else {
    const last = r.feet.length - 1;
    standing(plan, cam, w, r, size, st.k, last);
    const ax = w.dx;
    const ay = w.dy;
    standing(plan, cam, w, r, size, st.k + 1, 0);
    const bx = w.dx;
    const by = w.dy;
    if (st.mode === "step") {
      x = floor[0] + mix(ax, bx, st.q) - groundX;
      y = floor[1] + mix(ay, by, st.q) - groundY;
    } else {
      const i = 1 - smoothstep(0, 0.3, st.q);
      const j = smoothstep(0.7, 1, st.q);
      const up = (st.up * hm) / plan.metresPerUnit;
      onScreen(plan, cam, w, metres, lateral, up, w.other);
      x = w.other[0] + ax * i + bx * j - groundX;
      y = w.other[1] + ay * i + by * j - groundY;
      // her back goes down one curve to where the next step has it: the pose changes, she does not jump
      const end = floor[1] + by + backOf(plan, frameOf(size, footPose(r.gait, st.k + 1), 0));
      const back = (f[SPINE + 1] ?? 0) / scale;
      let to = Number.NaN;
      if (st.mode === "hop" && st.q >= HOP_SETTLE) {
        const hop = pushOf(r.gait, st.k);
        const from = (hopHeight(r, lane, hop, HOP_SETTLE) * hm) / plan.metresPerUnit;
        onScreen(plan, cam, w, metres, lateral, from, w.other);
        const t = (st.q - HOP_SETTLE) / (1 - HOP_SETTLE);
        const high = w.other[1] + backOf(plan, frameOf(size, hopPose(r, hop), 0));
        to = mix(high, end, t * t * (1.6 - 0.6 * t));
      } else if (st.mode === "leap") {
        const start = floor[1] + ay + backOf(plan, frameOf(size, footPose(r.gait, st.k), last));
        to = mix(start, end, st.q) - 4 * st.q * (1 - st.q) * 0.27 * d.size;
      } else if (st.mode === "coil") {
        const air = frameOf(size, isRight(st.k) ? "aR" : "aL", (plan.airs >> 1) - 1);
        const start = floor[1] + mix(ay, by, 0.5) + backOf(plan, air);
        to = mix(start, end, 2 * st.q - 1);
      }
      // and never under the turf
      if (!Number.isNaN(to)) y = Math.min(to - back, floor[1] - groundY);
    }
  }
  d.x = Math.round(x);
  d.y = Math.round(y);
}

/** What her wing does, and the flame for it: shares of the flame of her wing. */
function effectAt(plan: RunnersPlan, r: Runner, w: Scratch, d: RunnerDraw): void {
  const { row } = w;
  const g = r.gait;
  d.effect = "none";
  d.effectRow = 0;
  d.effectRows = 0;
  let long = 0;
  let wide = 0;
  let heat = 0;
  const t = hopRows(g, row);
  if (!Number.isNaN(t)) {
    d.effect = "hop";
    d.effectRow = t;
    d.effectRows = HOP_TICKS;
    // a glow while she loads, a short fat flare, a long flame, and it dies out
    if (t < 0) {
      const q = 1 + t / HOP_LOAD;
      long = 0.12 * q;
      wide = 0.55 * q;
      heat = 0.6 * q;
    } else {
      const s = smoothstep(4.2, 8.6, t);
      long = (t < 1.3 ? mix(0.42, 0.8, t / 1.3) : mix(0.8, 1, smoothstep(1.3, 2.6, t))) - 0.84 * s;
      wide = (t < 1.3 ? mix(2.1, 1.45, t / 1.3) : mix(1.45, 1, smoothstep(1.3, 3, t))) - 0.5 * s;
      heat = 1 - 0.65 * s;
    }
  } else {
    for (let i = g.flights.length - 1; i >= 0; i--) {
      const f = g.flights[i] as Flight;
      if (row < (f.up < 0 ? f.fall : f.up)) continue;
      if (row >= f.land + f.surge) break;
      long = 0.22;
      wide = 0.5;
      heat = 0.5;
      if (row >= f.land) {
        d.effect = "surge";
        d.effectRow = row - f.land;
        d.effectRows = f.surge;
        const push = 1 - smoothstep(0.5, 1, d.effectRow / f.surge);
        long *= mix(1, r.surge, push);
        wide *= mix(1, 1.5, push);
        heat = mix(0.35, 1, push);
      } else if (isDive(f) && row >= f.fall) {
        d.effect = "dive";
        d.effectRow = row - f.fall;
        d.effectRows = f.land - f.fall;
        heat = 1;
      } else if (row < f.fall || f.planned) {
        d.effect = "cruise";
        d.effectRow = row - f.up;
        d.effectRows = (isDive(f) ? f.fall : f.land) - f.up;
      } else {
        // the tank is empty, or she was knocked down: she falls with the jets off
        long = 0;
        heat = 0;
      }
      break;
    }
  }
  // px of her drawing per metre of the clip, as the flames of the wings are measured
  const px = (d.size * r.tall) / UNITS_TALL / plan.metresPerUnit;
  d.flameLength = long * r.flame[0] * px;
  d.flameWidth = heat > 0 ? Math.max(1.2, wide * r.flame[1] * px) : 0;
  d.heat = heat;
}

/** The shadow on the turf: as wide as she is drawn, smaller the higher she is. */
function shadowAt(plan: RunnersPlan, cam: RaceCamera, w: Scratch, d: RunnerDraw): void {
  const { metres, lateral, height, hm } = w;
  const hop = Math.min(1, ((w.stance.mode === "step" ? 0 : w.stance.up) / 4.6) * 1.4);
  const r =
    2.9 * (hm / plan.metresPerUnit) * (1 - 0.28 * hop) * (1 - 0.35 * Math.min(1, height / 84));
  let left = cam.width;
  let right = 0;
  let top = cam.height;
  let bottom = 0;
  d.shadowShown = true;
  for (let i = 0; i < 4; i++) {
    const along = i === 1 || i === 2 ? 1.25 : -1.25;
    onScreen(
      plan,
      cam,
      w,
      metres + 0.4 + along * r,
      lateral + (i < 2 ? 0.8 : -0.8) * r,
      0,
      w.other,
    );
    const x = w.other[0];
    const y = w.other[1];
    d.shadow[2 * i] = x;
    d.shadow[2 * i + 1] = y;
    if (w.other[2] < 5) d.shadowShown = false;
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  if (right <= 0 || left >= cam.width || bottom <= (cam.top ?? 0) || top >= cam.height)
    d.shadowShown = false;
}

function drawOne(
  plan: RunnersPlan,
  cam: RaceCamera,
  open: number,
  w: Scratch,
  d: RunnerDraw,
): void {
  const { stage } = plan;
  const { lane } = d;
  const r = plan.runners[lane] as Runner;
  d.kit = r.kit;
  const { row } = w;
  const metres = drawnMetres(stage, lane, row);
  const lateral = drawnLateral(stage, lane, row);
  const height = drawnHeight(stage, lane, row);
  w.metres = metres;
  w.lateral = lateral;
  w.height = height;
  onScreen(plan, cam, w, metres, lateral, 0, w.floor);
  onScreen(plan, cam, w, metres, lateral, height, w.sole);
  d.depth = w.sole[2];
  d.shown = false;
  d.shadowShown = false;
  d.sizeMissing = false;
  if (w.sole[2] < NEAR || w.floor[2] < NEAR) return;

  const ppm = cam.focal / w.sole[2];
  const want = wantedPx(plan, lane, UNITS_TALL * plan.clipMetresPerUnit * ppm, open);
  const ideal = tierFor(plan, null, want);
  look(plan, cam, w, metres, lateral, height + 3);
  const { turn, high } = w;

  // the pose needs to know how long her legs are drawn, and her size which views have the pose:
  // one round with the size she should have, another with the one there is
  const perUnit = (px: number) => (px * r.tall) / UNITS_TALL / (cam.focal / w.floor[2]);
  w.hm = perUnit(plan.tiers[ideal] ?? PACKAGE_PX);
  let view = r.views[0] as ViewSheet;
  let size = view.sizes[0] as SizeSheet;
  for (let round = 0; round < 2; round++) {
    stanceAt(plan, lane, w);
    view = viewFor(r, w.stance.pose, turn, high, open);
    size = view.sizes[tierFor(plan, view.sizes, want)] as SizeSheet;
    if (size.tier === ideal) break;
    w.hm = perUnit(plan.tiers[size.tier] ?? PACKAGE_PX);
  }
  const st = w.stance;
  d.view = view.view;
  d.tier = size.tier;
  d.size = plan.tiers[size.tier] ?? PACKAGE_PX;
  d.sizeMissing = size.tier !== ideal;
  d.pose = standIn(view, st.pose);
  // of the take-off only the second drawing travels, whatever pose it stands for
  d.index = d.pose === "take" ? 1 : st.index % (size.poses[d.pose]?.length ?? 1);
  d.frame = frameOf(size, d.pose, d.index) ?? NOTHING;
  d.foot = st.mode === "foot" ? (isRight(st.k) ? 1 : -1) : 0;
  d.step = st.k;
  place(plan, cam, w, r, size, d);

  const width = d.frame[2] ?? 0;
  const tall = d.frame[3] ?? 0;
  d.shown = d.x < cam.width && d.x + width > 0 && d.y < cam.height && d.y + tall > (cam.top ?? 0);
  effectAt(plan, r, w, d);
  shadowAt(plan, cam, w, d);

  // the way she goes on the screen, with the climb or the fall of the log
  const ahead = drawnMetres(stage, lane, row + 0.5);
  const behind = drawnMetres(stage, lane, row - 0.5);
  const climb =
    height > 0 ? drawnHeight(stage, lane, row + 0.5) - drawnHeight(stage, lane, row - 0.5) : 0;
  const rise = (3 * climb) / Math.max(ahead - behind, 1);
  onScreen(plan, cam, w, metres + 3, lateral, height + 3 + rise, w.other);
  onScreen(plan, cam, w, metres, lateral, height + 3, w.sole);
  d.tilt = Math.atan2(w.sole[1] - w.other[1], w.other[0] - w.sole[0]) * DEG;
}

/**
 * The eight at `row` (that of the presentation clock) seen by `cam`, written into `out`: the
 * farthest first, so drawing them in order puts the nearest on top.
 */
export function drawRunners(
  plan: RunnersPlan,
  cam: RaceCamera,
  row: number,
  out: RunnerDraws,
): RunnerDraws {
  const { stage } = plan;
  const { list } = out;
  const w = out.work;
  w.row = row;
  const her = stage.followed;
  look(
    plan,
    cam,
    w,
    drawnMetres(stage, her, row),
    drawnLateral(stage, her, row),
    drawnHeight(stage, her, row) + 3,
  );
  const open =
    smoothstep(OPEN_TURN[0], OPEN_TURN[1], w.turn) * smoothstep(OPEN_HIGH[0], OPEN_HIGH[1], w.high);
  out.missing = 0;
  for (let i = 0; i < list.length; i++) {
    const d = list[i] as RunnerDraw;
    drawOne(plan, cam, open, w, d);
    if (d.shown && d.sizeMissing) out.missing++;
  }
  // in place, and a tie goes by lane: nothing of the order of the last frame is left
  for (let i = 1; i < list.length; i++) {
    const d = list[i] as RunnerDraw;
    let j = i - 1;
    for (; j >= 0; j--) {
      const q = list[j] as RunnerDraw;
      if (q.depth > d.depth || (q.depth === d.depth && q.lane > d.lane)) break;
      list[j + 1] = q;
    }
    list[j + 1] = d;
  }
  return out;
}
