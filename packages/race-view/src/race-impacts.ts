import type { RaceLog } from "@falconess/schema";
import { drawnLateral, drawnMetres, type RaceStage, smoothstep } from "./race-stage.js";

/**
 * What the impact of a dive leaves (carrera-grafica.md §6): a mark that stays on the turf, and the
 * earth, the grass and the dust it throws. Drawn metres along the course, across it and up. Each
 * piece goes by a closed formula from the seconds since the impact (`secondsSince`) and a number of
 * its own, so nothing is kept from frame to frame: seeking or rewinding gives the same picture.
 */

/** Seconds her impact stops the race (owner 2026-12-31, the approved clips); the rest, the short one. */
const PAUSES: Readonly<Record<string, number>> = { peregrina: 0.2 };
/** By lane, for the presentation clock: whoever is followed stops it with her own. */
export const impactPausesOf = (log: RaceLog): (number | undefined)[] =>
  log.entries.map(({ falconessId: id }) =>
    id !== null && Object.hasOwn(PAUSES, id) ? PAUSES[id] : undefined,
  );

/** The dives of the package that already have an impact of their own. */
export type ImpactKind = "crater";
const KINDS: Readonly<Record<string, ImpactKind>> = { rayo: "crater" };

export type Impact = {
  readonly lane: number;
  readonly kind: ImpactKind;
  /** The row she is drawn on the ground: the one the race pauses on. */
  readonly row: number;
  readonly along: number;
  readonly lateral: number;
  readonly seed: number;
};

/** The impacts of a race, in row order. `dives`: the dive each lane is drawn with, if any. */
export function impactsOf(stage: RaceStage, dives: readonly (string | null)[]): Impact[] {
  const out: Impact[] = [];
  for (const { lane, events } of stage.model.tracks) {
    const dive = dives[lane];
    const kind = dive != null && Object.hasOwn(KINDS, dive) ? KINDS[dive] : undefined;
    if (kind === undefined) continue;
    for (const e of events) {
      const row = e.tick + 1;
      if (e.kind !== "dive" || row > stage.model.rows) continue;
      const along = drawnMetres(stage, lane, row);
      out.push({
        ...{ lane, kind, row, along },
        lateral: drawnLateral(stage, lane, row),
        seed: lane * 4096 + e.tick,
      });
    }
  }
  return out.sort((a, b) => a.row - b.row || a.lane - b.lane);
}

/** The crater: its half length and half width, and how far her feet plough on past it. */
export const CRATER = { along: 13, across: 11, furrow: 40 } as const;
/** Metres around the middle the mark can reach: the quad it is drawn on. */
export const MARK_BOX = { back: 25, front: 46, side: 21 } as const;
const OPENS_S = 0.13;

export type Mark = {
  /** 0 to 1: how open the crater is. */
  readonly open: number;
  /** Metres of furrow her feet have ploughed so far. */
  readonly furrow: number;
};

/** The mark of an impact `seconds` after it; null before. It never closes. */
export function markAt(
  stage: RaceStage,
  impact: Impact,
  seconds: number,
  row: number,
): Mark | null {
  if (seconds < 0) return null;
  const gone = drawnMetres(stage, impact.lane, row) - impact.along;
  return {
    open: 0.45 + 0.55 * smoothstep(0, OPENS_S, seconds),
    furrow: Math.min(CRATER.furrow, Math.max(0, gone)),
  };
}

export type SprayKind = "dust" | "earth" | "grass";
/** A piece in the air, reused from frame to frame. */
export type Spray = {
  /** Which of the impact's it is: the same one in every frame. */
  piece: number;
  kind: SprayKind;
  along: number;
  lateral: number;
  up: number;
  /** Half its width and half its height, drawn metres. */
  wide: number;
  tall: number;
  /** 1 whole, 0 gone: it thins out pixel by pixel. */
  solid: number;
};

/** A number from 0 to 1, always the same for the same piece. */
function chance(seed: number, piece: number, what: number): number {
  let h = Math.imul(seed + 1, 1597334677) ^ Math.imul(piece * 16 + what + 1, 3812015801);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** Two bursts of clods: when each leaves (s), how many, and how hard. The second comes as she goes. */
const CLODS = [
  { at: 0.02, count: 24, hard: 1 },
  { at: 0.2, count: 20, hard: 0.72 },
] as const;
const GRAVITY = 62;
/** The column over the crater and the two clouds that roll away from it. */
const COLUMN = 12;
const ROLL = 7;
/** Seconds after which nothing of an impact is in the air. */
export const SPRAY_S = 1.35;
/** The most pieces one impact has in the air. */
export const SPRAY_MOST = COLUMN + ROLL * 2 + CLODS[0].count + CLODS[1].count;

/**
 * What is in the air `seconds` after an impact, written into `out` from `from` on; it returns how
 * many there are then. `still` (reduced motion): the dust without the clods.
 */
export function sprayAt(
  impact: Impact,
  seconds: number,
  still: boolean,
  out: Spray[],
  from = 0,
): number {
  let n = from;
  if (seconds < 0 || seconds >= SPRAY_S) return n;
  const { seed, along, lateral } = impact;
  const put = (
    piece: number,
    kind: SprayKind,
    a: number,
    v: number,
    up: number,
    wide: number,
    tall: number,
    solid: number,
  ) => {
    if (solid <= 0) return;
    let one = out[n];
    if (one === undefined) {
      one = { piece, kind, along: 0, lateral: 0, up: 0, wide: 0, tall: 0, solid: 0 };
      out[n] = one;
    }
    one.piece = piece;
    one.kind = kind;
    one.along = along + a;
    one.lateral = lateral + v;
    [one.up, one.wide, one.tall, one.solid] = [up, wide, tall, solid];
    n++;
  };

  for (let i = 0; i < COLUMN; i++) {
    const q = i / (COLUMN - 1);
    const t = seconds - 0.05 * q;
    const life = 0.75 + 0.5 * chance(seed, i, 0);
    if (t < 0 || t >= life) continue;
    const grown = 1 - Math.exp(-7 * t);
    const size = (2.1 + 1.5 * chance(seed, i, 1)) * (0.5 + 0.7 * grown);
    put(
      i,
      "dust",
      (chance(seed, i, 2) - 0.5) * 9 + 7 * grown * q,
      5 + (chance(seed, i, 3) - 0.5) * 5,
      1 + (3 + 13 * q) * grown,
      size * 1.15,
      size,
      1 - smoothstep(0.3 * life, life, t),
    );
  }
  for (let i = 0; i < ROLL * 2; i++) {
    const side = i < ROLL ? 1 : -1;
    const q = (i % ROLL) / (ROLL - 1);
    const life = 0.55 + 0.35 * q;
    if (seconds >= life) continue;
    const grown = 1 - Math.exp(-11 * (seconds + 0.02));
    const size = (1.7 + 1.1 * chance(seed, 100 + i, 0)) * (0.6 + 0.5 * grown);
    put(
      100 + i,
      "dust",
      side * (5 + 22 * q * grown),
      7 + chance(seed, 100 + i, 1) * 6,
      0.8 + 3.4 * q * grown * chance(seed, 100 + i, 2),
      size * 1.35,
      size,
      1 - smoothstep(0.35 * life, life, seconds),
    );
  }
  if (still) return n;
  let piece = 200;
  for (const { at, count, hard } of CLODS)
    for (let i = 0; i < count; i++, piece++) {
      const t = seconds - at;
      if (t < 0) continue;
      const lift = (17 + 18 * chance(seed, piece, 0)) * hard;
      const up = 0.6 + lift * t - (GRAVITY * t * t) / 2;
      if (up < 0) continue;
      // most go on with her, a few come back
      const run = (chance(seed, piece, 1) * 82 - 18) * hard;
      const size = 0.38 + 0.75 * chance(seed, piece, 2) ** 2;
      put(
        piece,
        chance(seed, piece, 3) < 0.38 ? "grass" : "earth",
        run * t,
        (chance(seed, piece, 4) - 0.5) * 26 * t,
        up,
        size,
        size * (0.7 + 0.5 * chance(seed, piece, 5)),
        1,
      );
    }
  return n;
}
