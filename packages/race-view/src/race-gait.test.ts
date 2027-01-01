import { loadSeasonContent } from "@falconess/content";
import {
  CURRENT_RULESET,
  freezeEntry,
  generateField,
  neutralFixtureEntry,
  simulateRace,
} from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { demoRace } from "./field.js";
import { flightModel, HOP_TICKS } from "./flight-view.js";
import { flightsOf } from "./race-camera.js";
import {
  footMetres,
  footRow,
  gaitOf,
  isDive,
  NO_STEP,
  phaseAtMetres,
  type Stride,
} from "./race-gait.js";
import { drawnHeight, drawnMetres, raceStage } from "./race-stage.js";
import { trackPath } from "./track-path.js";

const content = loadSeasonContent(CURRENT_RULESET.version);
const engine = { generateField, freezeEntry, neutralFixtureEntry, simulateRace };
const STRIDE: Stride = { share: 1, base: 4, perSpeed: 0.15, leaps: true };

const courses = [
  ["peregrina", "sprint", 7100],
  ["peregrina", "sprint", 19028],
  // she loses her nerve at the end of her dive: no push, and a short slide
  ["peregrina", "sprint", 5],
  ["cernicala", "ridge", 2],
  ["caracara", "open-sky", 1],
] as const;
const races = courses.map(([who, course, n]) => {
  const { name, log, player } = demoRace(
    engine,
    { ruleset: CURRENT_RULESET, content },
    ...([who, course, n] as const),
  );
  const model = flightModel(log);
  if (model === null) throw new Error(name);
  const stage = raceStage(model, trackPath(log.geometry), player);
  const steps = (lane: number, stride = STRIDE) =>
    gaitOf(stage, lane, flightsOf(model, lane, stage), stride);
  return { name, model, stage, player, steps, gaits: model.tracks.map((t) => steps(t.lane)) };
});

describe("the steps of a runner", () => {
  it("only go forward, and with the metres she runs", () => {
    for (const { name, gaits } of races)
      for (const g of gaits)
        for (let i = 1; i < g.phase.length; i++) {
          const step = (g.phase[i] ?? 0) - (g.phase[i - 1] ?? 0);
          const run = (g.metres[i] ?? 0) - (g.metres[i - 1] ?? 0);
          if (!(step >= 0) || (step > 0 && run <= 0)) expect.fail(`${name} ${g.lane} ${i}`);
        }
  });

  it("push off with the right foot at the first row of each hop and land on the left", () => {
    let hops = 0;
    for (const { name, model, stage, gaits } of races)
      for (const g of gaits) {
        const track = model.tracks[g.lane];
        expect([...g.pushRows], name).toEqual(track?.hops.map(([a]) => a));
        for (const [i, k] of g.pushes.entries()) {
          hops++;
          const row = g.pushRows[i] ?? 0;
          expect(Math.abs(k % 2), name).toBe(1);
          expect(footMetres(g, k)).toBeCloseTo(drawnMetres(stage, g.lane, row), 6);
          expect(footMetres(g, k + 1)).toBeCloseTo(drawnMetres(stage, g.lane, row + HOP_TICKS), 6);
        }
      }
    expect(hops).toBeGreaterThan(100);
  });

  it("a flight ends on a foot, where the slide of its landing ends", () => {
    let landings = 0;
    for (const { name, model, stage, player, gaits } of races)
      for (const g of gaits)
        for (const l of g.landings) {
          landings++;
          const end = l.metres + l.slide;
          const hop = model.tracks[g.lane]?.hops.find(([a]) => a >= l.row);
          const most = g.lane === player && isDive(l.flight) && l.flight.surge > 0 ? 20 : 8;
          if (hop === undefined || drawnMetres(stage, g.lane, hop[0]) > l.metres + most)
            expect(l.slide, name).toBe(most);
          if (drawnHeight(stage, g.lane, footRow(g, phaseAtMetres(g, end))) >= 1) continue;
          const phase = phaseAtMetres(g, end);
          expect(Math.abs(phase - Math.round(phase)), `${name} ${g.lane}`).toBeLessThan(0.02);
        }
    expect(landings).toBeGreaterThan(25);
    const scared = races[2];
    const slides = scared?.gaits[scared.player]?.landings.filter((l) => isDive(l.flight));
    expect(slides?.map((l) => [l.flight.surge, l.slide])).toContainEqual([0, 8]);
  });

  it("cross the line in one leap, unless a hop is taking her over it", () => {
    const leaps = races.flatMap(({ model, gaits }) =>
      gaits.map((g) => {
        const f = model.tracks[g.lane]?.finishRow ?? 0;
        if (g.leap === NO_STEP) return false;
        expect(footRow(g, g.leap)).toBeCloseTo(f - 2.25, 6);
        expect(footRow(g, g.leap + 1)).toBeCloseTo(f + 2.5, 6);
        return true;
      }),
    );
    expect(leaps.filter(Boolean).length).toBeGreaterThan(10);
    const [demo] = races;
    expect(demo?.gaits[demo.player]?.leap).not.toBe(NO_STEP);
    expect(demo?.steps(demo.player, { ...STRIDE, leaps: false }).leap).toBe(NO_STEP);
  });

  it("are as long as her way of running says: a short step gives more of them", () => {
    const [demo] = races;
    if (!demo) throw new Error("no race");
    const steps = (share: number) => {
      const { phase } = demo.steps(demo.player, { ...STRIDE, share });
      return (phase.at(-1) ?? 0) - (phase[0] ?? 0);
    };
    expect(steps(0.8) / steps(1.2)).toBeGreaterThan(1.35);
    expect(steps(0.8) / steps(1.2)).toBeLessThan(1.6);
  });
});
