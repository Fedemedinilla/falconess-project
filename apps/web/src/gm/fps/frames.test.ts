import { flightModel, positionAt } from "@falconess/race-view";
import { describe, expect, it } from "vitest";
import { REPLAY_TICKS_PER_SECOND } from "../../race/clock";
import { CUT_MS, FrameLog, figures, PART, type Run, refreshHz, trend, WARM_FRAMES } from "./frames";
import { theRace } from "./race";
import TEXT from "./text.json";

/** `n` frames of a screen of `hz`, told in whole milliseconds as Safari does. */
function safari(hz: number, n: number): number[] {
  return Array.from({ length: n }, (_, i) => {
    const at = (k: number) => Math.round((k * 1000) / hz);
    return at(i + 1) - at(i);
  });
}
const steady = (ms: number, n: number) => Array.from({ length: n }, () => ms);

/** A whole measurement of `ms`, after its warm-up. */
function run(ms: readonly number[], limit = 60_000, key = "k"): Run {
  const log = new FrameLog(limit);
  for (let i = 0; i < WARM_FRAMES; i++) log.add(200, 0);
  for (const dt of ms) if (log.add(dt, 0) !== "run") break;
  return log.result(key, 0);
}

describe("the screen's own rate", () => {
  it("is read from the frames, also in whole milliseconds and with frames lost", () => {
    for (const hz of [60, 90, 120, 144]) {
      expect(refreshHz(steady(1000 / hz, 600)), `${hz} Hz`).toBe(hz);
      expect(refreshHz(safari(hz, 600)), `${hz} Hz in whole ms`).toBe(hz);
      const half = steady(1000 / hz, 600).map((ms, i) => (i % 2 === 0 ? ms : 2 * ms));
      expect(refreshHz(half), `${hz} Hz losing one in two`).toBe(hz);
    }
  });

  it("a few short frames after a long one are not a faster screen", () => {
    const ms = steady(17, 600).map((v, i) => (i % 40 === 0 ? 50 : i % 40 === 1 ? 8 : v));
    expect(refreshHz(ms)).toBe(60);
  });

  it("frames of 30 per second do not say which screen it is: 60", () => {
    expect(refreshHz(steady(1000 / 30, 600))).toBe(60);
    expect(refreshHz([])).toBe(60);
  });
});

describe("the figures", () => {
  it("counts the lost frames against that rate", () => {
    expect(figures(safari(60, 600), 60)).toMatchObject({ n: 600, lost: 0, median: 17, p95: 17 });
    expect(figures(safari(120, 600), 120)).toMatchObject({ lost: 0, median: 8, p95: 9 });
    // a frame of 25 ms: 2 lost at 120 Hz, 1 at 60
    expect(figures([...safari(120, 99), 25], 120)).toMatchObject({ lost: 2, worst: 25 });
    expect(figures([...safari(60, 99), 34], 60)).toMatchObject({ lost: 1, worst: 34 });
    expect(figures([...safari(60, 99), 72], 60).lost).toBe(3);
  });

  it("D6: 17 ms of median and 20 at the 95 %, and not a hair more", () => {
    const at = (median: number, tail: number) =>
      figures([...steady(median, 94), ...steady(tail, 6)], 60).ok;
    expect(at(17, 20)).toBe(true);
    expect(at(17.1, 20)).toBe(false);
    expect(at(17, 20.1)).toBe(false);
    expect(figures([], 60).ok).toBe(false);
  });
});

describe("a measurement", () => {
  it("drops the first frames, counts its time and ends by itself", () => {
    const log = new FrameLog(1000);
    for (let i = 0; i < WARM_FRAMES; i++) expect(log.add(300, 0)).toBe("warm");
    for (let i = 0; i < 59; i++) expect(log.add(1000 / 60, 0)).toBe("run");
    log.add(1000 / 60, 0);
    expect(log.add(1000 / 60, 0)).toBe("done");
    const r = log.result("k", 5);
    expect(r).toMatchObject({ key: "k", at: 5, hz: 60, bad: null, pass: true });
    expect(r.all.worst).toBeCloseTo(1000 / 60, 3);
  });

  it("a frame as long as a cut ends it, and it does not count, with or without a warning", () => {
    const quiet = run([...steady(17, 500), 11_600, ...steady(17, 500)]);
    expect(quiet).toMatchObject({ bad: { kind: "cut", ms: 11_600 }, pass: false });
    // the time away is not a frame
    expect(quiet.all).toMatchObject({ n: 500, worst: 17 });
    // a frame of half a second is a bad frame, not a cut (the owner's iPhone, 506 ms)
    expect(run([...steady(17, 500), 506]).bad).toBeNull();
    expect(run([...steady(17, 500), CUT_MS]).bad).toBeNull();
    expect(run([...steady(17, 500), CUT_MS + 1]).bad).toMatchObject({ kind: "cut" });
  });

  it("the page can say why it does not count; the first reason stays", () => {
    const log = new FrameLog(60_000);
    for (let i = 0; i < WARM_FRAMES + 100; i++) log.add(17, 0);
    log.spoil({ kind: "size" });
    log.spoil({ kind: "view" });
    expect(log.add(17, 0)).toBe("cut");
    expect(log.result("k", 0)).toMatchObject({ bad: { kind: "size" }, pass: false });
  });

  it("the dive and the home straight have their own figures, and a slow one does not pass", () => {
    const log = new FrameLog(60_000);
    for (let i = 0; i < WARM_FRAMES; i++) log.add(17, 0);
    for (let i = 0; i < 3000; i++) log.add(17, 0);
    for (let i = 0; i < 100; i++) log.add(30, 1);
    for (let i = 0; i < 200; i++) log.add(16, 2);
    const r = log.result("k", 0);
    expect(r.all.ok).toBe(true);
    expect(r.dive).toMatchObject({ n: 100, median: 30, ok: false });
    expect(r.home).toMatchObject({ n: 200, median: 16, ok: true });
    expect(r.pass).toBe(false);
  });

  it("a phone held at 30 is told apart from one that cannot keep up", () => {
    expect(run(steady(1000 / 30, 500))).toMatchObject({ capped: true, pass: false });
    expect(run(safari(30, 500)).capped).toBe(true);
    expect(run(steady(25, 500)).capped).toBe(false);
    expect(run(steady(33, 500).map((v, i) => (i % 5 === 0 ? 50 : v))).capped).toBe(false);
  });

  it("a minute at 240 Hz fits, and nothing is written past the end", () => {
    const r = run(steady(1000 / 240, 20_000));
    expect(r.all.n).toBeGreaterThan(14_300);
    expect(r.all.n).toBeLessThan(14_500);
  });
});

describe("three in a row", () => {
  const of = (ms: number, key = "k") => run(steady(ms, 200), 60_000, key);
  const cut = run([17, 11_600]);

  it("needs three that count, alike, and passes with the three", () => {
    expect(trend([of(16), of(16)], "k")).toEqual({ n: 2, worse: 0, verdict: "missing" });
    expect(trend([of(16), of(16), of(16)], "k").verdict).toBe("pass");
    // one that does not count neither adds nor starts over
    expect(trend([of(16), cut, of(16)], "k").n).toBe(2);
    expect(trend([of(16), cut, of(16), of(16)], "k").verdict).toBe("pass");
    // another view or another size is another series
    expect(trend([of(16), of(16, "other"), of(16)], "k").n).toBe(2);
    expect(trend([], "k")).toEqual({ n: 0, worse: 0, verdict: "missing" });
  });

  it("does not pass when a later one is over 20 % worse than the first, or one fails D6", () => {
    expect(trend([of(10), of(11), of(12)], "k")).toMatchObject({ verdict: "pass" });
    expect(trend([of(10), of(10), of(12.1)], "k").verdict).toBe("fail");
    expect(trend([of(10), of(13)], "k").verdict).toBe("fail");
    expect(trend([of(18), of(17), of(17)], "k").verdict).toBe("fail");
    // the last three: a bad first one is left behind
    expect(trend([of(18), of(17), of(17), of(17)], "k").verdict).toBe("pass");
  });
});

describe("the race measured", () => {
  it("has her dives in one stretch and the rest of her final in the other, as the log tells them", () => {
    const race = theRace();
    if (race === undefined) throw new Error("the race cannot be drawn");
    const { log, parts, rows } = race;
    const lane = log.entries.findIndex((e) => e.falconessId === "peregrina");
    const hers = (log.events ?? []).filter((e) => e.lane === lane);
    // a dive is drawn from the row after it starts to the last row of the surge it gives
    const dives = hers.flatMap((e) => {
      const from = hers.filter((d) => d.kind === "diveStart" && d.tick <= e.tick).at(-1)?.tick;
      return e.kind === "dive" && from !== undefined ? [[from + 1, e.tick + 1 + e.surgeTicks]] : [];
    });
    const finish = hers.find((e) => e.kind === "finish")?.tick ?? 0;
    const her = flightModel(log)?.tracks[lane];
    if (her === undefined) throw new Error("she is not in the race");
    const expected = Array.from({ length: rows + 1 }, (_, row) => {
      if (dives.some(([a = 0, b = 0]) => row >= a && row <= b)) return PART.dive;
      const straight = positionAt(her, row) >= log.geometry.finalStartMm && row <= finish + 1;
      return straight ? PART.home : PART.rest;
    });
    expect(parts).toEqual(expected);
    // the minute has all three, and long enough for figures of their own
    const minute = parts.slice(race.startRow(60_000, REPLAY_TICKS_PER_SECOND));
    for (const part of [PART.rest, PART.dive, PART.home])
      expect(minute.filter((p) => p === part).length, `stretch ${part}`).toBeGreaterThan(30);
  });
});

it("the page says the same in both languages", () => {
  const holes = (t: Readonly<Record<string, string>>) =>
    Object.entries(t).map(([k, v]) => [k, (v.match(/\{\w+\}/g) ?? []).sort()]);
  expect(holes(TEXT.en)).toEqual(holes(TEXT.es));
});
