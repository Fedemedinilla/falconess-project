import {
  type FlightModel,
  frameOf,
  project,
  type RaceCamera,
  type RunnerDraw,
  raceStage,
  runnerPoint,
  type ShotPlan,
  shotCamera,
  shotPlan,
  type TrackPath,
} from "@falconess/race-view";
import type { RaceLog } from "@falconess/schema";
import type { RaceClock } from "../full/clock";
import type { TrackHandle, TrackProps } from "../full/track";

/** A tap this near a runner, css px, is hers. */
const REACH_PX = 34;

/** A runner in the picture: her feet and the radius of her stand-in. */
export type Spot = {
  readonly lane: number;
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly depth: number;
};

export function planOf(
  log: RaceLog,
  model: FlightModel,
  path: TrackPath,
  focus: number,
  camera: TrackProps["camera"],
): ShotPlan {
  const player = log.entries.findIndex((e) => e.falconessId !== null);
  return shotPlan(raceStage(model, path, Math.max(0, player), focus), camera);
}

/** Css px the strip and the controls cover of a box of `width` × `height`. */
export type Covered = { top: number; bottom: number; right: number };

/** The camera for a box of css px, and how many of them a px of the picture takes. */
export function cameraIn(
  plan: ShotPlan,
  state: RaceClock["state"],
  width: number,
  height: number,
  { top, bottom, right }: Covered,
): { cam: RaceCamera; px: number } {
  const { px, wide } = frameOf(width, height);
  const size = {
    width: Math.max(160, width - right) / px,
    height: Math.max(160, height - bottom) / px,
    top: top / px,
  };
  return { cam: shotCamera(plan, state, size, wide), px };
}

/** The eight, from the farthest to the nearest, in px of the picture. */
export function spotsAt(plan: ShotPlan, cam: RaceCamera, row: number): Spot[] {
  const seen: Spot[] = [];
  for (const { lane } of plan.stage.model.tracks) {
    const p = runnerPoint(plan.stage, lane, row);
    const [x, y, depth] = project(cam, p.x, p.y, p.z);
    if (depth < 4) continue;
    seen.push({ lane, x, y, depth, r: Math.max(3, (2.2 * cam.focal) / depth) });
  }
  return seen.sort((a, b) => b.depth - a.depth);
}

/** The same, by the box of each drawing: where the bars hang, and what a tap on her hits. */
export function drawnSpots(
  spots: readonly Spot[],
  drawn: readonly RunnerDraw[],
  cam: RaceCamera,
): Spot[] {
  // the close-up's drawings are in px twice as big
  const px = cam.punch ? 2 : 1;
  return spots.map((s) => {
    const d = drawn.find((one) => one.lane === s.lane);
    const tall = d?.frame[3] ?? 0;
    // flying or diving, her lowest px is not at her feet
    return d?.shown ? { ...s, y: (d.y + tall) * px + cam.shake[1], r: (tall * px) / 4 } : s;
  });
}

/** The same spots in css px. */
export const shownAt = (spots: readonly Spot[], px: number): Spot[] =>
  spots.map((s) => ({ ...s, x: s.x * px, y: s.y * px, r: s.r * px }));

/** What the page asks the track for, answered from the last picture. */
export const handleOf = (spots: () => readonly Spot[]): TrackHandle => ({
  laneAt: (x, y) => {
    let best = -1;
    let far = REACH_PX;
    for (const s of spots()) {
      const d = Math.hypot(s.x - x, s.y - s.r * 2 - y);
      if (d < far) [best, far] = [s.lane, d];
    }
    return best;
  },
  feetOf: (lane) => spots().find((s) => s.lane === lane) ?? null,
});

/** Where each one is, for the tests that tap her. */
export function markSpots(canvas: HTMLCanvasElement, row: number, spots: readonly Spot[]): void {
  canvas.dataset.row = String(Math.round(row));
  canvas.dataset.spots = spots
    .map((p) => [p.lane, Math.round(p.x), Math.round(p.y - p.r * 2)].join(","))
    .join(" ");
}
