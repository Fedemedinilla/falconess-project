import {
  SKILL_STOP,
  type SkillMoment,
  type SkillStop,
  stopBetween,
  stopFor,
  withImpact,
} from "./flight-skill.js";
import { slowWindows } from "./flight-story.js";
import type { FlightModel, TakeoffStyle } from "./flight-view.js";
import { TICK_HZ } from "./log.js";

/**
 * The presentation clock of the race view in pixels (ADR-0056, decision 4): from seconds on the
 * screen to the row of the race, with the slow motion of her dives, the pause of an impact, the
 * stops on her skills and the «Ritmo» inside. Everything is a function of the instant: playing,
 * seeking or rewinding to the same second gives the same row and the same picture. It reads no
 * clock and keeps no state; the view owns the seconds and passes them in.
 *
 * `presentationClock` cuts the race once into stretches of constant pace; the readers look the
 * instant up. The rules are those of the loop of `FlightReplay` (apps/web), taken to the limit of
 * an infinitely short frame, where that loop depends on when its frames fall:
 * - a pause lasts exactly its seconds (the loop rounds it up to a whole frame);
 * - the slow motion starts and ends at its exact rows, and its budget is spent to the second (the
 *   loop checks both at the start of each frame);
 * - every impact and every row with a skill of hers stops the race (the loop skips one when two
 *   fall in the same frame); skills of the same row share one stop, chosen by `stopBetween`.
 *
 * Two rules are its own (owner 2027-01-02). The impact is at the row where she is drawn on the
 * ground, one after its event: the loop pauses with her still in the air. And a skill let go at the
 * impact of her dive has no stop there, or the race would freeze a second right before it.
 *
 * Three things the loop cannot give a clock without memory. The budget of slow motion is spent
 * from row 0, whatever the viewer jumped over. The shake is part of the instant, so it holds still
 * in a paused race and shows when one seeks into it. And the last row has no pause and no shake:
 * the race ends there.
 */

/** Rows per second at ×1 in the new view: the engine's own rate (owner 2026-12-30). */
export const RACE_ROWS_PER_SECOND = TICK_HZ;

/** Slow motion: its share of the normal pace, and the seconds on the screen a race has of it. */
export const SLOW_FACTOR = 0.4;
export const SLOW_BUDGET_S = 4;

/** Seconds an impact stops the race unless her dive says another, and seconds the picture shakes. */
export const IMPACT_PAUSE_S = 0.08;
export const SHAKE_S = 0.15;
/** A longer pause shakes until a little after it: the picture never goes still before she goes. */
const SHAKE_AFTER_S = 0.07;

/** How hard an impact shakes the picture: harder from a lance and with a bigger gain. */
export function shakeAmpOf(style: TakeoffStyle | undefined, gainMms: number): number {
  return (style === "lance" ? 5 : 3.5) * Math.max(0.6, Math.min(1.3, gainMms / 6500));
}

/** «Ritmo» (owner 2026-11-14): Normal, Rápido, Directo. */
export type Pace = "normal" | "fast" | "direct";

/** How long her skills stop the race at each pace (owner 2026-12-09): whole, half, not at all. */
export const PACE_SKILL_STOP: Readonly<Record<Pace, SkillStop>> = {
  normal: SKILL_STOP,
  fast: { skill: SKILL_STOP.skill / 2, unique: SKILL_STOP.unique / 2 },
  direct: { skill: 0, unique: 0 },
};

export type PresentationClockOptions = {
  /** The runner the camera follows: her dives slow the race down and her impacts pause it. */
  lane: number;
  /** The player's lane (−1: none): her skills stop the race only while the camera follows her. */
  playerLane: number;
  /** The race's skill moments (`skillMoments`). */
  skills: readonly SkillMoment[];
  /** «Ritmo». It sets the skill stops only; the speed a race starts at is the view's choice. */
  pace: Pace;
  /** ×1, ×2, ×4, ×8. It moves the race, not the pauses, the shake or the budget (wall seconds). */
  speed: number;
  /** Slow motion on or off. */
  slow: boolean;
  /** «Reducir movimiento»: no slow motion, no pauses, no shake. */
  reduced: boolean;
  /** By lane, seconds the impacts of the one followed stop the race (`IMPACT_PAUSE_S` when absent). */
  impactPauses?: readonly (number | undefined)[] | undefined;
  /** Rows per second at ×1 (`RACE_ROWS_PER_SECOND` when absent). */
  rowsPerSecond?: number | undefined;
};

/** From `t` seconds the race goes from `row` to `to` at `rate` rows per second (0: a pause). */
type Stretch = {
  readonly t: number;
  readonly row: number;
  readonly to: number;
  readonly rate: number;
  readonly slow: boolean;
  /** The skill of hers this pause is for. */
  readonly skill: SkillMoment | null;
};

type Impact = {
  readonly t: number;
  readonly amp: number;
  readonly pause: number;
  readonly shake: number;
};

export type PresentationClock = {
  /** Last row of the race. */
  readonly rows: number;
  /** Seconds on the screen from row 0 to the last row. */
  readonly duration: number;
  /** In order of time; the first starts at 0. */
  readonly stretches: readonly Stretch[];
  readonly impacts: readonly Impact[];
};

/** What the drawing needs of one instant. */
export type ClockState = {
  /** Fractional row, whole during a pause. */
  row: number;
  /** The race runs in slow motion (or is paused inside it). */
  slow: boolean;
  /** The skill of hers the race is stopped on. */
  skill: SkillMoment | null;
  /** The race is paused by an impact. */
  impact: boolean;
  /** Seconds of shake left (`SHAKE_S` or more at the impact, 0 when none) and its amplitude. */
  shake: number;
  shakeAmp: number;
};

/**
 * Cuts the race into stretches, once per race, followed runner and options. To change the speed,
 * the pace or the runner in mid-race, build another one and go on from `carryOver(prev, next, t)`.
 */
export function presentationClock(
  model: FlightModel,
  options: PresentationClockOptions,
): PresentationClock {
  const { lane, playerLane, skills, speed, reduced } = options;
  const skillStop = PACE_SKILL_STOP[options.pace];
  const rate = (options.rowsPerSecond ?? RACE_ROWS_PER_SECOND) * speed;
  if (!(rate > 0)) throw new RangeError(`a race needs a pace above 0, not ${rate}`);
  const { rows } = model;
  const her = model.tracks[lane];
  const windows = options.slow && !reduced ? slowWindows(model, lane) : [];
  const amps = new Map<number, number>();
  const impactPause = options.impactPauses?.[lane] ?? IMPACT_PAUSE_S;
  const shake = Math.max(SHAKE_S, impactPause + SHAKE_AFTER_S);
  const hers =
    lane === playerLane ? skills.filter((m) => m.lane === lane && !withImpact(m, her)) : [];
  const stops = new Set<number>();
  if (!reduced) {
    // an impact at the last row pauses nothing
    for (const e of her?.events ?? []) {
      const at = e.tick + 1;
      if (e.kind === "dive" && at < rows && !amps.has(at)) {
        amps.set(at, shakeAmpOf(her?.style, e.gainMms));
        stops.add(at);
      }
    }
    for (const m of hers) if (m.tick >= 0 && m.tick < rows) stops.add(m.tick);
  }

  const stretches: Stretch[] = [];
  const impacts: Impact[] = [];
  let t = 0;
  let row = 0;
  let budget = SLOW_BUDGET_S;

  const runTo = (to: number) => {
    while (row < to) {
      const open = budget > 0 ? windows.find(([a, b]) => row >= a && row < b) : undefined;
      let end = to;
      let perSecond = rate;
      if (open !== undefined) {
        perSecond = rate * SLOW_FACTOR;
        end = Math.min(end, open[1]);
        const spent = row + budget * perSecond;
        if (spent <= end) {
          end = spent;
          budget = 0;
        } else budget -= (end - row) / perSecond;
      } else if (budget > 0) for (const [a] of windows) if (a > row) end = Math.min(end, a);
      stretches.push({ t, row, to: end, rate: perSecond, slow: open !== undefined, skill: null });
      t += (end - row) / perSecond;
      row = end;
    }
  };

  for (const at of [...stops].sort((a, b) => a - b)) {
    runTo(at);
    const m = stopBetween(hers, lane, at - 1, at, skillStop);
    const secs = m === null ? 0 : stopFor(m, skillStop);
    const amp = amps.get(at);
    if (amp !== undefined) impacts.push({ t, amp, pause: impactPause, shake });
    const pause = Math.max(secs, amp === undefined ? 0 : impactPause);
    if (pause <= 0) continue;
    // a pause on either end of a window is part of it: she comes into it, or out of it, slowed
    const slow = budget > 0 && windows.some(([a, b]) => at >= a && at <= b);
    stretches.push({ t, row, to: row, rate: 0, slow, skill: secs > 0 ? m : null });
    t += pause;
  }
  runTo(rows);
  return { rows, duration: t, stretches, impacts };
}

/** The last item of a list in ascending `key` at or before `at` (undefined: they all come later). */
function lastAt<T>(items: readonly T[], key: (item: T) => number, at: number): T | undefined {
  let lo = 0;
  let hi = items.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    const item = items[mid];
    if (item !== undefined && key(item) <= at) lo = mid + 1;
    else hi = mid;
  }
  return items[lo - 1];
}

/** How far from a whole row the arithmetic of a seek can land; no picture tells it apart. */
const ROW_EPSILON = 1e-9;

/**
 * The row on the screen at `t` seconds (before the start: row 0; after the end: the last row). A
 * hair from a whole row it is that row: the readers of the log floor it, so 122.99999999999999
 * would draw row 122 after a seek to 123.
 */
export function rowAtTime(clock: PresentationClock, t: number): number {
  if (t >= clock.duration) return clock.rows;
  const s = lastAt(clock.stretches, (x) => x.t, t);
  if (s === undefined) return 0;
  const row = Math.min(s.to, s.row + (t - s.t) * s.rate);
  const whole = Math.round(row);
  return Math.abs(row - whole) < ROW_EPSILON ? whole : row;
}

/** The second the race moves on from `row`: after the pause, if it has one there. */
function leaves(clock: PresentationClock, row: number): number {
  const s = lastAt(clock.stretches, (x) => x.row, row);
  return s === undefined ? 0 : s.t + (row - s.row) / s.rate;
}

/**
 * The second a seek to `row` lands on. On a paused row it is the end of the pause, so the race
 * goes on at once, as a seek in `FlightReplay` does; row 0 is the start, before its pause if a
 * skill of hers fires there.
 */
export function timeAtRow(clock: PresentationClock, row: number): number {
  if (row <= 0) return 0;
  if (row >= clock.rows) return clock.duration;
  return leaves(clock, row);
}

/** The second the pause on `row` starts (the one the race moves on from it, if it has none). */
function arrives(clock: PresentationClock, row: number): number {
  return clock.stretches.find((s) => s.rate === 0 && s.row === row)?.t ?? leaves(clock, row);
}

/**
 * The second of `next` that goes on from second `t` of `prev`: same race, another speed, pace,
 * runner or slow motion. The row is the same, and a pause goes on from where it was: what was
 * already waited is not waited again, and a pause that is shorter or gone in `next` ends.
 */
export function carryOver(prev: PresentationClock, next: PresentationClock, t: number): number {
  if (t <= 0) return 0;
  const row = rowAtTime(prev, t);
  if (row >= next.rows) return next.duration;
  const end = leaves(next, row);
  if (t >= leaves(prev, row)) return end;
  return Math.min(end, arrives(next, row) + Math.max(0, t - arrives(prev, row)));
}

/**
 * Seconds since the race got to `row`, below 0 before it: the time of what an impact leaves in the
 * air. The pause on that row counts whole; from there on it is the race's own time, so the slow
 * motion slows it, ×2 doubles it and a stop holds it still. The same instant, the same number.
 */
export function secondsSince(clock: PresentationClock, row: number, t: number): number {
  const now = rowAtTime(clock, t);
  if (now < row) return -1;
  const from = arrives(clock, row);
  const pause = leaves(clock, row) - from;
  return now > row ? pause + (now - row) / TICK_HZ : Math.min(pause, Math.max(0, t - from));
}

/** Everything the drawing needs at `t` seconds. */
export function clockStateAt(clock: PresentationClock, t: number): ClockState {
  const row = rowAtTime(clock, t);
  const still = { row, slow: false, skill: null, impact: false, shake: 0, shakeAmp: 0 };
  if (t >= clock.duration) return still;
  const s = lastAt(clock.stretches, (x) => x.t, t);
  if (s === undefined) return still;
  const hit = lastAt(clock.impacts, (x) => x.t, t);
  const shaking = hit !== undefined && t - hit.t < hit.shake;
  return {
    row,
    slow: s.slow,
    skill: s.skill,
    impact: hit !== undefined && t - hit.t < hit.pause,
    shake: shaking ? hit.shake - (t - hit.t) : 0,
    shakeAmp: shaking ? hit.amp : 0,
  };
}
