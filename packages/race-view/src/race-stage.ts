import {
  altitudeAt,
  type FlightModel,
  type FlightTrack,
  lineAt,
  positionAt,
} from "./flight-view.js";
import { DRAWN_SCALE, type Point, type TrackPath, trackPoint } from "./track-path.js";

/**
 * Where the eight stand in the pixel view at a row of the race (carrera-grafica.md §3). Metres,
 * band and line come from the log. What the log does not say is made up here, once per race and
 * followed runner and the same for the same row: the place across the ground, the height inside and between bands, and
 * how they run on past the line. None of it changes a place: along the track they stand in the
 * order of `orderAt` at every instant.
 */

/** Drawn height of the ground and of the bands 1 to 3. */
export const BAND_HEIGHT: readonly [number, number, number, number] = [0, 20, 36, 54];

/**
 * Places across the track, near (−) to far (+), of the player and of the others in lane order: the
 * chase of the approved clip, and its home straight, where nobody runs between her and the camera.
 * In the clip the chase has two on the near side; here it lasts two thirds of the race: the one at
 * −20 covered her whenever they ran side by side, and the one at −26 flew into the lens. So all
 * seven run on the far side of her.
 */
const CHASE = { her: -9, others: [1, 14, 44, 38, 26, 8, 20] };
const HOME = { her: -9, others: [11, 0, 27.5, 37, 16.5, 22, 4] };
/**
 * The camera chases from the near side and is framed for her place: from it, whoever ran between
 * the two would cover the picture. So the runner it follows takes the player's place, and the
 * player hers; the other six stay where they were.
 */
type Places = { chase: number; home: number };

/** They change from one to the other over these drawn metres, up to the final straight. */
const DRIFT = 450;
/** In the air the line of the log shows: inside is the far side. She takes about 4 rows to move. */
const LINE_SHIFT = 4;
const LINE_SMOOTH = 2;

/** Drawn metres per row she climbs at most, and the smoothing (rows) above the first metre. */
const CLIMB = 2.2;
const SMOOTH = 0.8;

/** Past the line: speed they settle at (drawn m per row) and the rows it takes. */
const COAST = 11 / 15;
const COAST_ROWS = 8;
/** Drawn metres between two who finish together, and how fast the gap opens (per row). */
const FINISH_GAP = 1.5;
const FINISH_OPENS = 0.3;

export type RaceStage = {
  readonly path: TrackPath;
  readonly model: FlightModel;
  /** The runner the camera follows. */
  readonly followed: number;
  /** Per lane: places across the track, drawn heights (one per half row) and the coast. */
  readonly runners: readonly StageRunner[];
};

type StageRunner = {
  readonly track: FlightTrack;
  readonly chase: number;
  readonly home: number;
  /** Drawn height at rows 0, ½, 1… */
  readonly height: Float64Array;
  /** Metres to the far side for her line in the air, at rows 0, ½, 1… */
  readonly shift: Float64Array;
  /** Speed over the line, drawn metres per row. */
  readonly speed: number;
  /** Who finished right before her (null: the winner). */
  readonly ahead: StageRunner | null;
};

export const smoothstep = (a: number, b: number, x: number): number => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

/** A column rounded with a bell of `sigma` samples; the ends repeat. */
export function rounded(a: Float64Array, sigma: number): Float64Array {
  const n = Math.ceil(sigma * 3);
  const bell = Array.from({ length: 2 * n + 1 }, (_, i) => Math.exp(-(((i - n) / sigma) ** 2) / 2));
  const total = bell.reduce((sum, q) => sum + q, 0);
  return a.map((_, i) => {
    let sum = 0;
    for (let k = -n; k <= n; k++)
      sum += (bell[k + n] ?? 0) * (a[Math.min(Math.max(i + k, 0), a.length - 1)] ?? 0);
    return sum / total;
  });
}

/** Linear between the samples of a column taken every half row. */
export function atRow(column: Float64Array, row: number): number {
  const at = Math.min(Math.max(row * 2, 0), column.length - 1);
  const i = Math.floor(at);
  const a = column[i] ?? 0;
  return a + ((column[i + 1] ?? a) - a) * (at - i);
}

function bandHeight(band: number): number {
  const b = Math.min(Math.max(band, 0), 3);
  const i = Math.min(Math.floor(b), 2);
  const lo = BAND_HEIGHT[i] ?? 0;
  return lo + ((BAND_HEIGHT[i + 1] ?? lo) - lo) * (b - i);
}

/** Her heights: a climb of the log takes 6 rows, the picture about a second; a fall is the log's. */
function heightsOf(t: FlightTrack, rows: number): Float64Array {
  const out = new Float64Array(rows * 2 + 1);
  for (let i = 0; i < out.length; i++) {
    const log = bandHeight(altitudeAt(t, i / 2));
    out[i] = i === 0 ? log : Math.min(log, (out[i - 1] ?? 0) + CLIMB / 2);
  }
  const soft = rounded(out, SMOOTH * 2);
  // near the ground nothing is smoothed: her feet land on the row of the log
  return out.map((h, i) => h + 0.35 * smoothstep(1, 8, h) * ((soft[i] ?? h) - h));
}

/** The places of the eight across the track, by lane, seen by the camera that follows `followed`. */
function placesOf(model: FlightModel, player: number, followed: number): Places[] {
  const others = model.tracks.filter((t) => t.lane !== player).map((t) => t.lane);
  const places = model.tracks.map(({ lane }): Places => {
    const k = others.indexOf(lane);
    return { chase: CHASE.others[k] ?? CHASE.her, home: HOME.others[k] ?? HOME.her };
  });
  const [hers, theirs] = [places[player], places[followed]];
  if (hers === undefined || theirs === undefined) throw new RangeError(`no lane ${followed}`);
  places[player] = theirs;
  places[followed] = hers;
  return places;
}

/** The race set on its course for the runner the camera follows: once per log and followed one. */
export function raceStage(
  model: FlightModel,
  path: TrackPath,
  player: number,
  followed: number = player,
): RaceStage {
  const runners: StageRunner[] = [];
  let ahead: StageRunner | null = null;
  const places = placesOf(model, player, followed);
  const byFinish = [...model.tracks].sort(
    (a, b) => a.finishRow - b.finishRow || a.place - b.place || a.lane - b.lane,
  );
  for (const track of byFinish) {
    const f = track.finishRow;
    const last = (positionAt(track, f) - positionAt(track, f - 6)) / 6;
    const height = heightsOf(track, model.rows);
    const shift = height.map(
      (h, i) => LINE_SHIFT * (1 - 2 * lineAt(track, i / 2)) * Math.min(1, h / BAND_HEIGHT[1]),
    );
    const runner: StageRunner = {
      track,
      chase: places[track.lane]?.chase ?? CHASE.her,
      home: places[track.lane]?.home ?? HOME.her,
      height,
      shift: rounded(shift, LINE_SMOOTH * 2),
      speed: (last * DRAWN_SCALE) / 1000,
      ahead,
    };
    runners[track.lane] = runner;
    ahead = runner;
  }
  return { path, model, followed, runners };
}

function metresOf(r: StageRunner, row: number): number {
  const f = r.track.finishRow;
  const logged = (positionAt(r.track, Math.min(row, f)) * DRAWN_SCALE) / 1000;
  const t = row - f;
  const own =
    t <= 0
      ? logged
      : logged + COAST * t + (r.speed - COAST) * COAST_ROWS * (1 - Math.exp(-t / COAST_ROWS));
  // who finished before her stays ahead, however fast she crosses
  if (r.ahead === null || row < r.ahead.track.finishRow) return own;
  const gap = Math.min(FINISH_GAP, Math.max(0, t) * FINISH_OPENS);
  return Math.min(own, metresOf(r.ahead, row) - gap);
}

const runnerOf = (stage: RaceStage, lane: number): StageRunner => {
  const r = stage.runners[lane];
  if (r === undefined) throw new RangeError(`no runner in lane ${lane}`);
  return r;
};

/** Drawn metres run: the log's position up to the line, then she runs on and slows down. */
export function drawnMetres(stage: RaceStage, lane: number, row: number): number {
  return metresOf(runnerOf(stage, lane), row);
}

/** Drawn height over the ground. */
export function drawnHeight(stage: RaceStage, lane: number, row: number): number {
  return atRow(runnerOf(stage, lane).height, row);
}

/** Place across the track, + to the far side. */
export function drawnLateral(stage: RaceStage, lane: number, row: number): number {
  const r = runnerOf(stage, lane);
  const final = (stage.model.finalStartMm * DRAWN_SCALE) / 1000;
  const k = smoothstep(final - DRIFT, final, metresOf(r, row));
  return r.chase + (r.home - r.chase) * k + atRow(r.shift, row);
}

/** Where she is in the world. */
export function runnerPoint(stage: RaceStage, lane: number, row: number): Point {
  return trackPoint(
    stage.path,
    drawnMetres(stage, lane, row),
    drawnLateral(stage, lane, row),
    drawnHeight(stage, lane, row),
  );
}
