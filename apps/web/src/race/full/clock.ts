import {
  type ClockState,
  carryOver,
  clockStateAt,
  type FlightModel,
  type PresentationClock,
  type PresentationClockOptions,
  presentationClock,
  secondsSince,
  timeAtRow,
} from "@falconess/race-view";
import { browserScheduler, type FrameScheduler } from "../clock";

/** What the viewer chooses in mid-race; the rest of the options are the race's. */
export type RaceClockOptions = Omit<PresentationClockOptions, "rowsPerSecond">;

/**
 * A gap between two frames longer than this (a hidden tab, a locked phone, the page stopped without
 * a word: ADR-0056) counts as this: the race goes on from the row it was at, it never jumps.
 */
const MAX_FRAME_S = 0.1;
/** React hears about the running race at most this often. */
const COARSE_MS = 100;

export type RaceSnapshot = {
  readonly playing: boolean;
  /** Fractional row. */
  readonly row: number;
  /** The skill of hers the race is stopped on, "" when none. */
  readonly skill: string;
  readonly atEnd: boolean;
};

/**
 * The seconds of the full-screen race: it moves them with the animation frames and reads the rest
 * from `presentationClock`, so the same second is always the same picture. Drawings listen to every
 * frame, React to a coarse snapshot. Nothing here ends the race by itself but its last row.
 */
export class RaceClock {
  readonly #model: FlightModel;
  readonly #scheduler: FrameScheduler;
  readonly #frames = new Set<(state: ClockState) => void>();
  readonly #listeners = new Set<() => void>();
  #options: RaceClockOptions;
  #clock: PresentationClock;
  #t = 0;
  #playing = false;
  /** Her finger is on the bar: the race waits for it. */
  #held = false;
  #handle: number | undefined;
  #last = 0;
  #told = 0;
  #snap: RaceSnapshot;

  constructor(
    model: FlightModel,
    options: RaceClockOptions,
    scheduler: FrameScheduler = browserScheduler,
  ) {
    this.#model = model;
    this.#options = options;
    this.#scheduler = scheduler;
    this.#clock = presentationClock(model, options);
    this.#snap = this.#snapshot();
  }

  /** Everything a drawing needs of the instant on the screen. */
  get state(): ClockState {
    return clockStateAt(this.#clock, this.#t);
  }

  /** Seconds of the instant on the screen since the race got to `row`, below 0 before it. */
  readonly since = (row: number): number => secondsSince(this.#clock, row, this.#t);

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  };
  readonly getSnapshot = (): RaceSnapshot => this.#snap;

  /** Called now and at every change of the instant. */
  onFrame(listener: (state: ClockState) => void): () => void {
    this.#frames.add(listener);
    listener(this.state);
    return () => {
      this.#frames.delete(listener);
    };
  }

  /** Another runner, speed, pace or slow motion: the race goes on from the same row. */
  set(change: Partial<RaceClockOptions>): void {
    this.#options = { ...this.#options, ...change };
    const next = presentationClock(this.#model, this.#options);
    this.#t = carryOver(this.#clock, next, this.#t);
    this.#clock = next;
    this.#tell();
  }

  play(): void {
    if (this.#playing) return;
    this.#playing = true;
    this.#last = this.#scheduler.now();
    this.#schedule();
    this.#tell();
  }

  pause(): void {
    if (!this.#playing) return;
    this.#playing = false;
    this.#stop();
    this.#tell();
  }

  hold(on: boolean): void {
    this.#held = on;
  }

  seek(row: number): void {
    this.#t = timeAtRow(this.#clock, row);
    this.#tell();
  }

  /** The view is gone: no more frames. What plays goes on if it is shown again (`play`). */
  dispose(): void {
    this.#playing = false;
    this.#stop();
  }

  readonly #step = (now: number): void => {
    this.#handle = undefined;
    if (!this.#playing) return;
    const dt = Math.min(MAX_FRAME_S, Math.max(0, (now - this.#last) / 1000));
    this.#last = now;
    if (!this.#held) {
      this.#t = Math.min(this.#clock.duration, this.#t + dt);
      if (this.#t >= this.#clock.duration) this.#playing = false;
      const { state } = this;
      for (const listener of this.#frames) listener(state);
      // a stop on a skill of hers shows its row at once
      if (
        !this.#playing ||
        (state.skill?.skillId ?? "") !== this.#snap.skill ||
        now - this.#told >= COARSE_MS
      )
        this.#publish(now);
    }
    if (this.#playing) this.#schedule();
  };

  #schedule(): void {
    if (this.#handle === undefined) this.#handle = this.#scheduler.request(this.#step);
  }
  #stop(): void {
    if (this.#handle !== undefined) this.#scheduler.cancel(this.#handle);
    this.#handle = undefined;
  }

  #tell(): void {
    const { state } = this;
    for (const listener of this.#frames) listener(state);
    this.#publish(this.#scheduler.now());
  }

  #snapshot(): RaceSnapshot {
    const { row, skill } = this.state;
    return {
      playing: this.#playing,
      row,
      skill: skill?.skillId ?? "",
      atEnd: this.#t >= this.#clock.duration,
    };
  }

  #publish(now: number): void {
    this.#told = now;
    const next = this.#snapshot();
    const prev = this.#snap;
    if (
      next.playing === prev.playing &&
      next.row === prev.row &&
      next.skill === prev.skill &&
      next.atEnd === prev.atEnd
    )
      return;
    this.#snap = next;
    for (const listener of this.#listeners) listener();
  }
}
