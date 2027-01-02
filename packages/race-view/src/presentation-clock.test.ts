import { loadSeasonContent } from "@falconess/content";
import type { RaceEvent, RaceLog } from "@falconess/schema";
import {
  CURRENT_RULESET,
  freezeEntry,
  generateField,
  neutralFixtureEntry,
  simulateRace,
} from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { demoRace } from "./field.js";
import {
  type SkillMoment,
  saidInTheAir,
  skillMoments,
  skillTier,
  stopBetween,
  stopFor,
} from "./flight-skill.js";
import { slowWindows } from "./flight-story.js";
import { altitudeAt, type FlightModel, type FlightTrack, flightModel } from "./flight-view.js";
import {
  carryOver,
  clockStateAt,
  PACE_SKILL_STOP,
  type PresentationClockOptions,
  presentationClock,
  RACE_ROWS_PER_SECOND,
  rowAtTime,
  secondsSince,
  shakeAmpOf,
  timeAtRow,
} from "./presentation-clock.js";

const content = loadSeasonContent(CURRENT_RULESET.version);
const engine = { generateField, freezeEntry, neutralFixtureEntry, simulateRace };

type Race = {
  name: string;
  log: RaceLog;
  model: FlightModel;
  player: number;
  skills: SkillMoment[];
};

/** A race of the current ruleset with the recipe of the two Demo races (carrera-grafica.md §9). */
function race(falconessId: string, courseId: string, n: number): Race {
  const ctx = { ruleset: CURRENT_RULESET, content };
  const { name, log, player } = demoRace(engine, ctx, falconessId, courseId, n);
  const model = flightModel(log);
  if (model === null) throw new Error(name);
  return { name, log, model, player, skills: skillMoments(log, (id) => skillTier(content, id)) };
}

const demoWon = race("peregrina", "sprint", 7100);
const demoLost = race("peregrina", "sprint", 19028);
const races: Race[] = [
  demoWon,
  demoLost,
  race("caracara", "open-sky", 1),
  race("cernicala", "ridge", 2),
  race("alcotana", "steps", 3),
  race("eleonora", "canyon", 4),
  race("peregrina", "circuit", 7),
  race("peregrina", "sprint", 8),
  race("peregrina", "ridge", 11),
];

function optionsOf(
  r: Race,
  over: Partial<PresentationClockOptions> = {},
): PresentationClockOptions {
  return {
    lane: r.player,
    playerLane: r.player,
    skills: r.skills,
    pace: "normal",
    speed: 1,
    slow: true,
    reduced: false,
    ...over,
  };
}

type Frame = { t: number; row: number; skill: string; shake: number; shakeAmp: number };

/**
 * The loop of `FlightReplay` (apps/web/src/race/flight/FlightReplay.tsx, `frame`) as it was on
 * 2026-12-30, with its numbers written out, frame after frame of `dt` seconds. Only the drawing
 * and the React state are left out, and the 10 rows per second are a parameter. The two rules of
 * the pixel view (owner 2027-01-02) are marked: the impact one row later, where she is drawn on the
 * ground and for as long as her dive says, and no stop for a skill let go with it.
 */
function replayLoop(model: FlightModel, o: PresentationClockOptions, dt: number): Frame[] {
  const { reduced, lane: focus, playerLane } = o;
  const landings = (model.tracks[focus]?.events ?? []).filter((e) => e.kind === "dive");
  // pixel view
  const skills = o.skills.filter(
    (m) => m.lane !== focus || !landings.some((e) => m.tick === e.tick || m.tick === e.tick + 1),
  );
  const skillStop = PACE_SKILL_STOP[o.pace];
  const slow = slowWindows(model, focus);
  const L = {
    row: 0,
    playing: true,
    slowBudget: 0,
    hitstop: 0,
    stopSkill: "",
    lastStop: -1,
    shake: 0,
    shakeAmp: 0,
  };
  const out: Frame[] = [];
  for (let k = 1; L.playing; k++) {
    if (L.shake > 0) L.shake = Math.max(0, L.shake - dt);
    if (L.hitstop > 0) {
      L.hitstop -= dt;
      if (L.hitstop <= 0 && L.stopSkill !== "") L.stopSkill = "";
    } else {
      let rate = (o.rowsPerSecond ?? 15) * o.speed;
      const inSlow = o.slow && !reduced && slow.some(([a, b]) => L.row >= a && L.row <= b);
      if (inSlow && L.slowBudget < 4) {
        rate *= 0.4;
        L.slowBudget += dt;
      }
      const prev = L.row;
      L.row = Math.min(model.rows, L.row + dt * rate);
      const her = model.tracks[focus];
      // pixel view
      const imp = landings.find((e) => e.tick + 1 > prev && e.tick + 1 <= L.row);
      if (imp?.kind === "dive" && !reduced) {
        L.hitstop = o.impactPauses?.[focus] ?? 0.08;
        L.shake = Math.max(0.15, L.hitstop + 0.07);
        L.shakeAmp =
          (her?.style === "lance" ? 5 : 3.5) * Math.max(0.6, Math.min(1.3, imp.gainMms / 6500));
        L.row = imp.tick + 1;
      }
      if (focus === playerLane && !reduced) {
        const from = prev === 0 && L.lastStop !== 0 ? -1 : prev;
        const m = stopBetween(skills, playerLane, from, L.row, skillStop);
        const secs = m ? stopFor(m, skillStop) : 0;
        if (m && secs > 0) {
          L.row = m.tick;
          L.lastStop = m.tick;
          L.hitstop = Math.max(L.hitstop, secs);
          L.stopSkill = m.skillId;
        }
      }
      if (L.row >= model.rows) L.playing = false;
    }
    out.push({ t: k * dt, row: L.row, skill: L.stopSkill, shake: L.shake, shakeAmp: L.shakeAmp });
  }
  return out;
}

/** Fails where the clock and the loop differ by more than what the loop's frames can explain. */
function expectParity(model: FlightModel, o: PresentationClockOptions, dt: number, name: string) {
  const clock = presentationClock(model, o);
  const frames = replayLoop(model, o, dt);
  // each stretch may start up to two frames late in the loop (its first frame, and the last one of
  // a pause); the sum is how far apart in seconds the two can ever be
  const late = dt * 2 * (clock.stretches.length + 1);
  const rate = (o.rowsPerSecond ?? 15) * o.speed;
  const end = frames[frames.length - 1]?.t ?? 0;
  expect(Math.abs(end - clock.duration), `${name}: duration`).toBeLessThanOrEqual(late);
  let rows = 0;
  let pictures = 0;
  let shakes = 0;
  for (const f of frames) {
    if (Math.abs(f.row - rowAtTime(clock, f.t)) > late * rate) rows++;
    const around = [f.t - late, f.t, f.t + late].map((t) => clockStateAt(clock, t));
    if (!around.some((s) => (s.skill?.skillId ?? "") === f.skill)) pictures++;
    if (f.t > clock.duration - late) continue;
    const near = around.some(
      (s) =>
        Math.abs(s.shake - f.shake) <= 2 * late &&
        (f.shake <= 2 * late || s.shakeAmp === f.shakeAmp),
    );
    if (!near) shakes++;
  }
  expect({ rows, pictures, shakes }, name).toEqual({ rows: 0, pictures: 0, shakes: 0 });
  return { clock, late };
}

describe("the clock against the loop of FlightReplay", () => {
  it("the races have what the clock is about", () => {
    const kinds = { impact: 0, skill: 0, slow: 0 };
    for (const r of races) {
      const c = presentationClock(r.model, optionsOf(r));
      kinds.impact += c.impacts.length;
      kinds.skill += c.stretches.filter((s) => s.skill !== null).length;
      kinds.slow += c.stretches.filter((s) => s.slow && s.rate > 0).length;
    }
    expect(kinds.impact).toBeGreaterThan(5);
    expect(kinds.skill).toBeGreaterThan(10);
    expect(kinds.slow).toBeGreaterThan(5);
  });

  it("the Demo races are the ones of the plan: one won, one lost", () => {
    const place = (r: Race) => r.model.tracks[r.player]?.place;
    expect(place(demoWon)).toBe(1);
    expect(place(demoLost)).toBe(2);
  });

  // one test per race and rate: all together they pass the 5 s of a test on the slow CI runner
  const rates = races.flatMap((r) => [15, 10].map((rowsPerSecond) => ({ r, rowsPerSecond })));
  it.each(rates)(
    "same rows, stops and shake at every frame: $r.name, $rowsPerSecond rows per second",
    ({ r, rowsPerSecond }) => {
      expectParity(r.model, optionsOf(r, { rowsPerSecond }), 1 / 2048, r.name);
    },
  );

  it.each([demoWon, demoLost])(
    "the same at every speed and pace, following a rival, without slow motion and reduced: $name",
    (r) => {
      const rival = r.model.tracks.find(
        (t) => t.lane !== r.player && t.events.some((e) => e.kind === "dive"),
      );
      expect(rival).toBeDefined();
      const cases: Partial<PresentationClockOptions>[] = [
        { speed: 2 },
        { speed: 4 },
        { speed: 8 },
        { pace: "fast" },
        { pace: "direct" },
        { slow: false },
        { reduced: true },
        { lane: rival?.lane ?? 0 },
        { impactPauses: PAUSES },
      ];
      for (const over of cases)
        expectParity(r.model, optionsOf(r, over), 1 / 4096, `${r.name} ${JSON.stringify(over)}`);
    },
  );

  it("is the limit of short frames: the loop closes in on it as its frames get shorter", () => {
    const o = optionsOf(demoWon);
    const { duration } = presentationClock(demoWon.model, o);
    const gap = (dt: number) =>
      Math.abs((replayLoop(demoWon.model, o, dt).at(-1)?.t ?? 0) - duration);
    expect(gap(1 / 16384)).toBeLessThan(0.002);
    expect(gap(1 / 16384)).toBeLessThan(gap(1 / 64));
  });
});

/** A race of 300 rows with only the events given: exact numbers, no simulation. */
function toy(events: unknown[], rows = 300): FlightModel {
  const base = demoWon.model.tracks[0];
  if (base === undefined) throw new Error("no track");
  const track: FlightTrack = { ...base, lane: 0, style: "lance", events: events as RaceEvent[] };
  return { ...demoWon.model, rows, tracks: [track] };
}
const dive = (tick: number, gainMms = 6500) => ({ kind: "dive", tick, lane: 0, gainMms });
/** A great dive: slow motion from `from` to `to + 3`. */
const grand = (from: number, to: number) => [
  { kind: "diveStart", tick: from, lane: 0, posMm: 0, cause: "plan", fromBand: 3 },
  { kind: "touchdown", tick: to, lane: 0, posMm: 0 },
];
/** The same for every lane. */
const PAUSES = Array(8).fill(0.2);
const skill = (tick: number, tier: SkillMoment["tier"], skillId = tier): SkillMoment => ({
  tick,
  fired: tick,
  lane: 0,
  skillId,
  tier,
});
const toyOptions = (over: Partial<PresentationClockOptions> = {}): PresentationClockOptions => ({
  lane: 0,
  playerLane: 0,
  skills: [],
  pace: "normal",
  speed: 1,
  slow: true,
  reduced: false,
  ...over,
});

describe("any instant, any order", () => {
  it("playing, seeking and rewinding to the same second give the same picture", () => {
    for (const r of races) {
      const clock = presentationClock(r.model, optionsOf(r));
      const times = Array.from({ length: 4001 }, (_, i) => ((clock.duration + 1) * i) / 4000);
      const played = times.map((t) => clockStateAt(clock, t));
      const rewound = [...times].reverse().map((t) => clockStateAt(clock, t));
      expect(rewound.reverse()).toEqual(played);
      // seeks all over the race, each on a clock built for it (1777 and 4001 share no factor)
      for (let i = 0; i < 200; i++) {
        const k = (i * 1777) % times.length;
        const fresh = presentationClock(r.model, optionsOf(r));
        expect(clockStateAt(fresh, times[k] ?? 0)).toEqual(played[k]);
      }
    }
  });

  it("never goes back, starts at row 0, ends exactly at the last row and stays there", () => {
    for (const r of races)
      for (const speed of [1, 2, 4, 8]) {
        const clock = presentationClock(r.model, optionsOf(r, { speed }));
        expect(rowAtTime(clock, 0)).toBe(0);
        expect(rowAtTime(clock, -1)).toBe(0);
        expect(rowAtTime(clock, clock.duration)).toBe(r.model.rows);
        expect(rowAtTime(clock, clock.duration + 5)).toBe(r.model.rows);
        let last = 0;
        let back = 0;
        for (let t = 0; t <= clock.duration; t += 1 / 240) {
          const row = rowAtTime(clock, t);
          if (row < last) back++;
          last = row;
        }
        expect(back).toBe(0);
      }
  });

  it("the row of the second of a row is that row, and changing the clock keeps it", () => {
    for (const r of races) {
      const clock = presentationClock(r.model, optionsOf(r));
      const other = presentationClock(r.model, optionsOf(r, { speed: 4, lane: 0, pace: "fast" }));
      let worst = 0;
      for (let row = 0; row <= r.model.rows; row += 0.25) {
        const t = timeAtRow(clock, row);
        worst = Math.max(worst, Math.abs(rowAtTime(clock, t) - row));
        const moved = carryOver(clock, other, t);
        worst = Math.max(worst, Math.abs(rowAtTime(other, moved) - row));
      }
      expect(worst).toBeLessThan(1e-9);
    }
  });
});

describe("whole rows", () => {
  it("a seek to a whole row lands on that row, never a hair before it", () => {
    // the readers of the log floor the row: 122.99999999999999 would draw row 122
    let seeks = 0;
    const missed: string[] = [];
    for (const r of races)
      for (const speed of [1, 2, 4, 8])
        for (const slow of [true, false]) {
          const c = presentationClock(r.model, optionsOf(r, { speed, slow }));
          for (let row = 0; row <= r.model.rows; row++) {
            seeks++;
            const got = rowAtTime(c, timeAtRow(c, row));
            if (got !== row) missed.push(`${r.name} ×${speed}: ${row} → ${got}`);
          }
        }
    expect(seeks).toBeGreaterThan(50_000);
    expect(missed.length, missed.slice(0, 3).join("; ")).toBe(0);
  });
});

describe("changing the clock in mid-race", () => {
  const skills = [skill(0, "unique"), skill(150, "unique")];
  const clockOf = (over: Partial<PresentationClockOptions> = {}) =>
    presentationClock(toy([]), toyOptions({ skills, ...over }));

  it("a stop goes on from where it was, at row 0 as at any other", () => {
    for (const row of [0, 150]) {
      const prev = clockOf();
      const next = clockOf({ speed: 2 });
      const start = timeAtRow(prev, row) - (row === 0 ? 0 : 1);
      const t = carryOver(prev, next, start + 0.9);
      expect(clockStateAt(next, t)).toMatchObject({ row, skill: { tick: row } });
      expect(clockStateAt(next, t + 0.09).row).toBe(row);
      expect(rowAtTime(next, t + 0.2)).toBeCloseTo(row + 3, 9);
    }
  });

  it("pressing again and again never makes a stop longer", () => {
    let clock = clockOf();
    let t = 0;
    for (let k = 1; k <= 10; k++) {
      t += 0.099;
      const next = clockOf({ speed: k % 2 === 0 ? 1 : 2 });
      t = carryOver(clock, next, t);
      clock = next;
    }
    expect(rowAtTime(clock, t)).toBe(0);
    expect(rowAtTime(clock, t + 0.02)).toBeGreaterThan(0);
  });

  it("a stop that is shorter or gone in the new clock ends there, without a second one", () => {
    const prev = clockOf();
    const fast = clockOf({ pace: "fast" });
    expect(clockStateAt(fast, carryOver(prev, fast, 0.3)).skill).toBe(skills[0]);
    expect(carryOver(prev, fast, 0.3)).toBeCloseTo(0.3, 9);
    expect(carryOver(prev, fast, 0.7)).toBeCloseTo(0.5, 9);
    for (const gone of [clockOf({ pace: "direct" }), clockOf({ playerLane: -1 })]) {
      const t = carryOver(prev, gone, 0.3);
      expect(clockStateAt(gone, t)).toMatchObject({ row: 0, skill: null });
      expect(rowAtTime(gone, t + 0.1)).toBeCloseTo(1.5, 9);
    }
    // a pace without stops passed row 150 already: going back to Normal does not stop on it
    const direct = clockOf({ pace: "direct" });
    expect(clockStateAt(prev, carryOver(direct, prev, 10)).skill).toBeNull();
  });

  it("an impact goes on from where it was, and does not shake twice", () => {
    const over = { impactPauses: PAUSES };
    const prev = presentationClock(toy([dive(119)]), toyOptions(over));
    const next = presentationClock(
      toy([dive(119)]),
      toyOptions({ ...over, pace: "fast", speed: 2 }),
    );
    const t = carryOver(prev, next, 8 + 0.17);
    expect(clockStateAt(next, t)).toMatchObject({ row: 120, impact: true });
    expect(clockStateAt(next, t).shake).toBeCloseTo(0.1, 9);
    expect(secondsSince(next, 120, t)).toBeCloseTo(0.17, 9);
    // in the air too: what an impact threw goes on from where it was
    const later = carryOver(prev, next, 8 + 0.5);
    expect(secondsSince(next, 120, later)).toBeCloseTo(0.5, 9);
  });

  it("before the start and after the end it stays there", () => {
    const prev = clockOf({ pace: "direct" });
    const next = clockOf();
    expect(carryOver(prev, next, 0)).toBe(0);
    expect(carryOver(prev, next, -1)).toBe(0);
    expect(carryOver(prev, next, prev.duration + 3)).toBe(next.duration);
  });
});

describe("the seconds since a row", () => {
  it("counts the pause whole, then the race's own time, at any speed", () => {
    for (const speed of [1, 2, 8]) {
      const c = presentationClock(toy([dive(119)]), toyOptions({ speed, impactPauses: PAUSES }));
      const at = 120 / (15 * speed);
      expect(secondsSince(c, 120, at - 0.001)).toBe(-1);
      expect(secondsSince(c, 120, at)).toBeCloseTo(0, 9);
      expect(secondsSince(c, 120, at + 0.12)).toBeCloseTo(0.12, 9);
      expect(secondsSince(c, 120, at + 0.2)).toBeCloseTo(0.2, 9);
      expect(secondsSince(c, 120, at + 0.2 + 0.1)).toBeCloseTo(0.2 + 0.1 * speed, 9);
    }
  });

  it("never goes back while the race plays, and a seek gives what playing gives", () => {
    for (const r of [demoWon, demoLost]) {
      const c = presentationClock(r.model, optionsOf(r, { impactPauses: PAUSES }));
      for (const { t: hit } of c.impacts) {
        const row = rowAtTime(c, hit);
        let last = -1;
        for (let t = hit - 0.1; t < hit + 2; t += 1 / 240) {
          const now = secondsSince(c, row, t);
          expect(now).toBeGreaterThanOrEqual(last);
          expect(secondsSince(c, row, timeAtRow(c, rowAtTime(c, t)))).toBeGreaterThanOrEqual(
            now - 1e-9,
          );
          last = now;
        }
        // a seek to the impact lands on the end of its pause
        expect(secondsSince(c, row, timeAtRow(c, row))).toBeCloseTo(0.2, 9);
      }
    }
  });
});

describe("what stops and slows the race", () => {
  it("an impact shakes harder from a lance and with a bigger gain, between two limits", () => {
    expect(shakeAmpOf("lance", 6500)).toBe(5);
    expect(shakeAmpOf("column", 6500)).toBe(3.5);
    expect(shakeAmpOf(undefined, 6500)).toBe(3.5);
    expect(shakeAmpOf("lance", 100)).toBeCloseTo(3, 9);
    expect(shakeAmpOf("column", 0)).toBeCloseTo(2.1, 9);
    expect(shakeAmpOf("lance", 50_000)).toBeCloseTo(6.5, 9);
    expect(shakeAmpOf("column", 50_000)).toBeCloseTo(4.55, 9);
  });

  it("a pause on the first or the last row of a slow window belongs to it", () => {
    const at = [59, 60, 72, 73];
    const skills = at.map((tick) => skill(tick, "white"));
    const c = presentationClock(toy(grand(60, 69)), toyOptions({ skills }));
    const stops = c.stretches.filter((s) => s.skill !== null);
    expect(stops.map((s) => [s.row, s.slow])).toEqual([
      [59, false],
      [60, true],
      [72, true],
      [73, false],
    ]);
  });

  it("without events the race is its rows over its rate", () => {
    const c = presentationClock(toy([]), toyOptions());
    expect(c.duration).toBe(20);
    expect(rowAtTime(c, 10)).toBe(150);
    expect(presentationClock(toy([]), toyOptions({ rowsPerSecond: 10 })).duration).toBe(30);
    expect(presentationClock(toy([], 0), toyOptions()).duration).toBe(0);
  });

  it("an impact pauses 0,08 s and shakes 0,15 s, the same at every speed", () => {
    for (const speed of [1, 2, 4, 8]) {
      const c = presentationClock(toy([dive(119)]), toyOptions({ speed }));
      const at = 120 / (15 * speed);
      expect(c.duration).toBeCloseTo(20 / speed + 0.08, 9);
      expect(clockStateAt(c, at)).toEqual({
        row: 120,
        slow: false,
        skill: null,
        impact: true,
        shake: expect.closeTo(0.15, 9),
        shakeAmp: 5,
      });
      expect(clockStateAt(c, at + 0.07)).toMatchObject({ row: 120, impact: true });
      expect(clockStateAt(c, at + 0.1)).toMatchObject({ impact: false, shakeAmp: 5 });
      expect(clockStateAt(c, at + 0.1).shake).toBeCloseTo(0.05, 9);
      expect(clockStateAt(c, at + 0.16)).toMatchObject({ shake: 0, shakeAmp: 0 });
    }
  });

  it("skills of the same row share one stop, the longest", () => {
    const skills = [skill(120, "white"), skill(120, "unique"), skill(120, "gold")];
    const c = presentationClock(toy([]), toyOptions({ skills }));
    expect(c.duration).toBeCloseTo(21, 9);
    expect(clockStateAt(c, 8.9)).toMatchObject({ row: 120, skill: skills[1] });
    expect(clockStateAt(c, 9.1).skill).toBeNull();
    const tie = [skill(120, "gold"), skill(120, "white")];
    const first = presentationClock(toy([]), toyOptions({ skills: tie }));
    expect(clockStateAt(first, 8.1).skill).toBe(tie[0]);
  });

  it.each(["white", "gold", "inherited", "unique"] as const)(
    "a %s skill let go as she lands has no stop: the race only stops for the impact",
    (tier) => {
      // on the row of the log's landing, or on the one she is drawn on the ground
      for (const at of [119, 120]) {
        const skills = [skill(at, tier)];
        const c = presentationClock(toy([dive(119)]), toyOptions({ skills, impactPauses: PAUSES }));
        expect(c.duration).toBeCloseTo(20.2, 9);
        expect(c.stretches.some((s) => s.skill !== null)).toBe(false);
      }
      // one before it keeps its own
      const c = presentationClock(toy([dive(119)]), toyOptions({ skills: [skill(118, tier)] }));
      expect(c.stretches.filter((s) => s.skill !== null)).toHaveLength(1);
    },
  );

  it("the name of a skill held to the landing is said at the row it fired", () => {
    const { tracks } = toy([dive(119)]);
    const held = { ...skill(119, "unique"), fired: 114 };
    const other = { ...skill(60, "gold"), fired: 50 };
    expect(saidInTheAir([other, held], tracks).map((m) => m.tick)).toEqual([60, 114]);
  });

  it("the pause is that of the one followed", () => {
    const secs = (lane: number) =>
      presentationClock(toy([dive(119)]), toyOptions({ lane, impactPauses: [0.2] })).duration;
    expect(secs(0)).toBeCloseTo(20.2, 9);
  });

  it("one held since long before is said when she starts down", () => {
    const { tracks } = toy([
      { kind: "diveStart", tick: 112, lane: 0, posMm: 0, fromBand: 2, vMms: 0, cause: "plan" },
      dive(119),
    ]);
    const held = { ...skill(119, "gold"), fired: 20 };
    expect(saidInTheAir([held], tracks)[0]?.tick).toBe(112);
  });

  it("in the Demo's races the pause comes with her feet on the ground, never before", () => {
    for (const r of [demoWon, demoLost]) {
      const her = r.model.tracks[r.player];
      const c = presentationClock(r.model, optionsOf(r, { impactPauses: PAUSES }));
      const stops = c.stretches.filter((s) => s.rate === 0 && s.skill === null);
      expect(stops.length).toBeGreaterThan(0);
      for (const { row } of stops) {
        expect(her && altitudeAt(her, row)).toBe(0);
        expect(her && altitudeAt(her, row - 1)).toBeGreaterThan(0);
      }
    }
  });

  it("the stops follow «Ritmo» and only the player's lane, while the camera is on her", () => {
    const skills = [skill(60, "white"), skill(120, "unique")];
    const secs = (over: Partial<PresentationClockOptions>) =>
      presentationClock(toy([]), toyOptions({ skills, ...over })).duration - 20;
    expect(secs({})).toBeCloseTo(1.6, 9);
    expect(secs({ pace: "fast" })).toBeCloseTo(0.8, 9);
    expect(secs({ pace: "direct" })).toBe(0);
    expect(secs({ playerLane: -1 })).toBe(0);
    expect(secs({ playerLane: 1 })).toBe(0);
  });

  it("a skill at row 0 stops the start; seeking to a paused row lands on the end of its pause", () => {
    const skills = [skill(0, "gold"), skill(150, "gold")];
    const c = presentationClock(toy([]), toyOptions({ skills }));
    expect(clockStateAt(c, 0)).toMatchObject({ row: 0, skill: skills[0] });
    expect(clockStateAt(c, 0.59).row).toBe(0);
    expect(clockStateAt(c, 0.7).row).toBeCloseTo(1.5, 9);
    expect(timeAtRow(c, 0)).toBe(0);
    expect(timeAtRow(c, 150)).toBeCloseTo(11.2, 9);
    expect(clockStateAt(c, timeAtRow(c, 150))).toMatchObject({ row: 150, skill: null });
  });

  it("nothing stops at the last row: the race is over", () => {
    const c = presentationClock(toy([dive(299)]), toyOptions({ skills: [skill(300, "unique")] }));
    expect(c.duration).toBe(20);
    expect(clockStateAt(c, 20)).toMatchObject({ row: 300, skill: null, impact: false, shake: 0 });
  });

  it("slow motion runs at 0,4 between its exact rows, and stops at a skill without spending", () => {
    const model = toy(grand(60, 69));
    const c = presentationClock(model, toyOptions({ skills: [skill(66, "gold")] }));
    // rows 60 to 72 at 6 per second, and the stop
    expect(c.duration).toBeCloseTo(20 - 12 / 15 + 12 / 6 + 0.6, 9);
    expect(clockStateAt(c, 3.9).slow).toBe(false);
    expect(clockStateAt(c, 4.1).slow).toBe(true);
    expect(clockStateAt(c, 5.3)).toMatchObject({ row: 66, slow: true });
    expect(clockStateAt(c, 6.7).slow).toBe(false);
    expect(presentationClock(model, toyOptions({ slow: false })).duration).toBe(20);
  });

  it("a race has 4 s of slow motion on the screen, at any speed", () => {
    const model = toy([...grand(30, 47), ...grand(100, 117), ...grand(200, 217)]);
    // three windows of 20 rows; at 6 rows per second 4 s are 24 rows
    const c = presentationClock(model, toyOptions());
    expect(c.duration).toBeCloseTo((300 - 24) / 15 + 4, 9);
    expect(clockStateAt(c, timeAtRow(c, 103)).slow).toBe(true);
    expect(clockStateAt(c, timeAtRow(c, 105)).slow).toBe(false);
    expect(clockStateAt(c, timeAtRow(c, 205)).slow).toBe(false);
    // at ×2 the same 4 s are 48 rows
    const fast = presentationClock(model, toyOptions({ speed: 2 }));
    expect(fast.duration).toBeCloseTo((300 - 48) / 30 + 4, 9);
    expectParity(model, toyOptions(), 1 / 2048, "three great dives");
    expectParity(model, toyOptions({ speed: 2 }), 1 / 2048, "three great dives ×2");
  });

  it("with «reducir movimiento» nothing slows, stops or shakes", () => {
    const model = toy([...grand(60, 69), dive(68)]);
    const c = presentationClock(model, toyOptions({ reduced: true, skills: [skill(0, "unique")] }));
    expect(c.duration).toBe(20);
    expect(c.stretches).toHaveLength(1);
    expect(clockStateAt(c, 4.6)).toMatchObject({ slow: false, impact: false, shake: 0 });
  });

  it("refuses a pace that never ends", () => {
    for (const speed of [0, -1, Number.NaN])
      expect(() => presentationClock(toy([]), toyOptions({ speed }))).toThrow(RangeError);
  });
});

describe("how long a Sprint lasts", () => {
  it("about 73 s at the engine's rate and 109 at today's 10, pauses and slow motion included", () => {
    expect(RACE_ROWS_PER_SECOND).toBe(demoWon.log.tickHz);
    const seconds = (rowsPerSecond?: number) =>
      [demoWon, demoLost].map(
        (r) => presentationClock(r.model, optionsOf(r, { rowsPerSecond })).duration,
      );
    // to the last runner's finish, in demo-sprint-7100 and demo-sprint-19028
    const [won15 = 0, lost15 = 0] = seconds();
    const [won10 = 0, lost10 = 0] = seconds(10);
    expect(won15).toBeCloseTo(70.98, 1);
    expect(lost15).toBeCloseTo(73.58, 1);
    expect(won10).toBeCloseTo(106.13, 1);
    expect(lost10).toBeCloseTo(109.73, 1);
  });
});
