import {
  contentLabels,
  flightModel,
  RACE_ROWS_PER_SECOND,
  skillMoments,
} from "@falconess/race-view";
import { describe, expect, it, vi } from "vitest";
import { getContent } from "../../content/load";
import { sprintDemo } from "../../gm/demo";
import type { FrameScheduler } from "../clock";
import { RaceClock } from "./clock";

const { log, player } = sprintDemo();
const model = flightModel(log);
if (model === null) throw new Error("the demo is a race of flights");

/** Frames by hand. */
function byHand() {
  let now = 1000;
  let next: ((now: number) => void) | undefined;
  const scheduler: FrameScheduler = {
    now: () => now,
    request: (callback) => {
      next = callback;
      return 1;
    },
    cancel: () => {
      next = undefined;
    },
  };
  return {
    scheduler,
    waiting: () => next !== undefined,
    frame(ms: number) {
      now += ms;
      const f = next;
      next = undefined;
      f?.(now);
    },
  };
}

function race(slow = false) {
  const hand = byHand();
  const clock = new RaceClock(
    model ?? never(),
    {
      lane: player,
      playerLane: player,
      skills: skillMoments(log, contentLabels(getContent()).skillTier),
      pace: "normal",
      speed: 1,
      slow,
      reduced: false,
    },
    hand.scheduler,
  );
  return { hand, clock };
}
const never = (): never => {
  throw new Error("no model");
};

describe("the seconds of the race", () => {
  it("goes at the pace of the engine, and a page that stood still goes on from its row", () => {
    const { hand, clock } = race();
    clock.play();
    for (let i = 0; i < 100; i++) hand.frame(10);
    expect(clock.state.row).toBeCloseTo(RACE_ROWS_PER_SECOND, 5);
    hand.frame(60_000);
    expect(clock.state.row).toBeCloseTo(1.1 * RACE_ROWS_PER_SECOND, 5);
  });

  it("waits for the finger on the bar, and ends once on its last row", () => {
    const { hand, clock } = race();
    const heard = vi.fn();
    clock.subscribe(heard);
    clock.play();
    clock.hold(true);
    for (let i = 0; i < 50; i++) hand.frame(50);
    expect(clock.state.row).toBe(0);
    clock.seek(1039);
    expect(clock.getSnapshot()).toMatchObject({ playing: true, atEnd: false });
    clock.hold(false);
    for (let i = 0; i < 60; i++) hand.frame(50);
    expect(clock.getSnapshot()).toMatchObject({ playing: false, atEnd: true, row: 1041 });
    expect(hand.waiting()).toBe(false);
    const calls = heard.mock.calls.length;
    hand.frame(50);
    expect(heard).toHaveBeenCalledTimes(calls);
  });

  it("another runner, speed or slow motion leaves the race on its row", () => {
    const { clock } = race(true);
    for (const row of [0, 300, 703, 720, 1041]) {
      clock.seek(row);
      for (const change of [
        { lane: 2 },
        { speed: 4 as const },
        { slow: false },
        { lane: player },
      ]) {
        clock.set(change);
        expect(clock.state.row, `row ${row}`).toBeCloseTo(row, 2);
      }
      clock.set({ speed: 1, slow: true });
    }
  });

  it("the drawing hears every frame, React ten times a second and every pause", () => {
    const { hand, clock } = race();
    const drawn = vi.fn();
    const told = vi.fn();
    const off = clock.onFrame(drawn);
    clock.subscribe(told);
    expect(drawn).toHaveBeenCalledTimes(1);
    clock.play();
    drawn.mockClear();
    told.mockClear();
    for (let i = 0; i < 60; i++) hand.frame(1000 / 60);
    expect(drawn).toHaveBeenCalledTimes(60);
    expect(told.mock.calls.length).toBeLessThanOrEqual(10);
    clock.pause();
    expect(clock.getSnapshot().playing).toBe(false);
    off();
    drawn.mockClear();
    clock.seek(5);
    expect(drawn).not.toHaveBeenCalled();
    clock.play();
    clock.dispose();
    expect(hand.waiting()).toBe(false);
  });
});
