import {
  type Impact,
  MARK_BOX,
  markAt,
  project,
  type RaceCamera,
  type RaceStage,
  SPRAY_MOST,
  type Spray,
  type SprayKind,
  sprayAt,
  type TrackPath,
  trackPoint,
} from "@falconess/race-view";
import type { Batch } from "./runners";

/** Numbers per piece in the air, and per corner of a mark on the turf. */
export const SPRAY_SIZE = 8;
export const MARK_SIZE = 9;
/** A mark is this many quads long, so that it follows the curve and the hill under it. */
export const MARK_STEPS = 4;
export const MARK_CORNERS = (MARK_STEPS + 1) * 2;
/** Each dust cloud is drawn once per tone, the darkest behind. */
const DUST = [
  { grow: 1.18, x: 0, y: 0.12, colour: 0x8a6a44 },
  { grow: 1, x: 0, y: 0, colour: 0xb8976a },
  { grow: 0.82, x: -0.14, y: -0.22, colour: 0xdcc296 },
  { grow: 0.5, x: -0.24, y: -0.38, colour: 0xf6e8c8 },
] as const;
const CLOD: Record<Exclude<SprayKind, "dust">, readonly number[]> = {
  earth: [0x5a3a20, 0x7c5430, 0x3e2714],
  grass: [0x55b830, 0x7ed650, 0x348c22],
};
/** How many an impact can put on the list. */
export const SPRAYS = SPRAY_MOST * DUST.length;
/** Metres the dust stands behind her, and half the clods in front. */
const BEHIND = 3;

/** The eight numbers of each piece in the air, from the nearest tone to the farthest. */
export function addSpray(
  batch: Batch,
  path: TrackPath,
  cam: RaceCamera,
  impact: Impact,
  seconds: number,
  still: boolean,
  shake: readonly [number, number],
  pieces: Spray[],
): void {
  const n = sprayAt(impact, seconds, still, pieces);
  for (let i = 0; i < n; i++) {
    const s = pieces[i];
    if (s === undefined) continue;
    const p = trackPoint(path, s.along, s.lateral, s.up);
    const [x, y, depth] = project(cam, p.x, p.y, p.z);
    if (depth < 8) continue;
    const ppm = cam.focal / depth;
    const put = (
      wide: number,
      tall: number,
      dx: number,
      dy: number,
      deep: number,
      look: number[],
    ) => {
      const w = Math.max(1, Math.round(wide * 2 * ppm));
      const h = Math.max(1, Math.round(tall * 2 * ppm));
      const left = Math.round(x + shake[0] + dx * ppm - w / 2);
      const top = Math.round(y + shake[1] + dy * ppm - h / 2);
      if (left > cam.width || top > cam.height || left + w < 0 || top + h < 0) return;
      batch.add(left, top, w, h, deep, ...look);
    };
    if (s.kind === "dust")
      DUST.forEach(({ grow, x: dx, y: dy, colour }, tone) => {
        put(s.wide * grow, s.tall * grow, dx * s.wide, dy * s.tall, depth + BEHIND - tone * 0.4, [
          0,
          colour,
          s.solid,
        ]);
      });
    else {
      const colours = CLOD[s.kind];
      put(s.wide, s.tall, 0, 0, depth + (s.piece % 2 ? -BEHIND : BEHIND), [
        1,
        colours[s.piece % colours.length] ?? 0,
        1,
      ]);
    }
  }
}

/** The corners of a mark: where each is in the world, its place in the mark and how open it is. */
export function addMark(
  batch: Batch,
  path: TrackPath,
  stage: RaceStage,
  impact: Impact,
  seconds: number,
  row: number,
): boolean {
  const mark = markAt(stage, impact, seconds, row);
  if (mark === null) return false;
  const { back, front, side } = MARK_BOX;
  // its own piece of the noise, in whole metres
  const [a, b] = [(impact.seed % 97) + 50, (impact.seed % 89) + 50];
  for (let i = 0; i <= MARK_STEPS; i++)
    for (const v of [-side, side]) {
      const s = -back + ((back + front) * i) / MARK_STEPS;
      const p = trackPoint(path, impact.along + s, impact.lateral + v);
      batch.add(p.x, p.y, p.z, s, v, mark.open, mark.furrow, a, b);
    }
  return true;
}
