import { loadCatalogueCourses, loadContent } from "@falconess/content";
import type { Course, Position, RaceEntry, RaceStats, Style } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { compileRule } from "../rules/index.js";
import { RULESET_V1, RULESET_V3 } from "../rulesets/index.js";
import { simulateRace, simulateRaceProbed } from "./engine.js";
import { neutralFixtureEntry } from "./fixtures.js";
import { accelVu, dashEnds, dashEndsAt } from "./physics.js";
import { F_DASH } from "./state.js";
import {
  TECHNIQUE_MAX,
  TECHNIQUE_OFF,
  techAccelVu,
  techCurveSkill,
  techDashUntilPm,
  techniqueOf,
  withTechnique,
} from "./technique.js";

/**
 * «La Técnica ejecuta» (docs/design/stats-con-verbo.md): the technique knobs of a draft ruleset.
 * Off (a ruleset without them, or with `TECHNIQUE_OFF`) they are v3 byte for byte; on, they pivot
 * at technique 600, so a field all at 600 runs the same race.
 */
const content = loadContent();
const catalogue = new Map(loadCatalogueCourses().map((c) => [c.id, c]));
const courseOf = (id: string): Course => catalogue.get(id) ?? content.getCourse(id);
const R = RULESET_V3.race;
const ON = { accK0: 0, accK1Pm: 2000, dashTechPm: 100, dashMaxPm: 1000, curvesTechPm: 500 };
/** The knobs that pivot at 600 byte for byte (the exact dash does not: it never overshoots). */
const PIVOT = { ...ON, dashTechPm: 0 };

const S = (v: number): RaceStats => ({
  agility: v,
  stamina: v,
  technique: v,
  courage: v,
  intelligence: v,
});
const ROLES: [Style, Position][] = [
  ["glide", "lead"],
  ["ground", "pack"],
  ["hover", "stalk"],
  ["dive", "closer"],
];
/** Eight runners, two per wing in its default position; `tech` sets runner 0's technique. */
function field(level: number, tech = level): RaceEntry[] {
  return Array.from({ length: 8 }, (_, j) => {
    const [style, position] = ROLES[j % 4] ?? ["hover", "stalk"];
    return neutralFixtureEntry({
      runnerId: `r${j}`,
      laneIndex: j,
      style,
      position,
      stats: j === 0 ? { ...S(level), technique: tech } : S(level),
    });
  });
}

describe("technique knobs: the formulas", () => {
  it("off, the acceleration is v3's accelVu over a grid of technique, PW and terrain", () => {
    const terms = compileRule(R, "none");
    for (const T of [0, 1, 299, 450, 600, 777, 1200, 1500])
      for (const pwc of [700, 1000, 1003, 1300])
        for (const f of [500, 850, 1000, 1100, 1500])
          expect(techAccelVu(TECHNIQUE_OFF, R.kAcc, T, pwc, f, terms.accelPm)).toBe(
            accelVu(R, T, pwc, f, terms),
          );
  });

  it("on, the acceleration pivots at technique 600 and grows with accK1Pm", () => {
    const a = (K: typeof TECHNIQUE_OFF, T: number) => techAccelVu(K, R.kAcc, T, 1000, 1000, 1000);
    const K = { ...TECHNIQUE_OFF, ...ON };
    expect(a(K, 600)).toBe(a(TECHNIQUE_OFF, 600));
    expect(a(K, 900)).toBeGreaterThan(a(TECHNIQUE_OFF, 900));
    expect(a(K, 300)).toBeLessThan(a(TECHNIQUE_OFF, 300));
    expect(a(K, 0)).toBe(0);
  });

  it("at TECHNIQUE_MAX and the largest inputs the numerator stays below 2^53 and the floor exact", () => {
    const K = TECHNIQUE_MAX;
    const [T, pwc, f] = [2000, 1600, 1500];
    const num = BigInt(R.kAcc) * BigInt(K.accK0 * 1000 + K.accK1Pm * T) * BigInt(pwc) * BigInt(f);
    expect(num < 2n ** 53n).toBe(true);
    expect(BigInt(techAccelVu(K, R.kAcc, T, pwc, f, 1000))).toBe(num / 1_200_000_000_000n);
  });

  it("the dash ends at dashUntilPm off, moves with technique on, within [0, dashMaxPm]", () => {
    expect(techDashUntilPm(TECHNIQUE_OFF, 850, 1200)).toBe(850);
    const K = { ...TECHNIQUE_OFF, dashTechPm: 100, dashMaxPm: 950 };
    expect(techDashUntilPm(K, 850, 600)).toBe(850);
    expect(techDashUntilPm(K, 850, 900)).toBe(900);
    expect(techDashUntilPm(K, 850, 300)).toBe(800);
    expect(techDashUntilPm(K, 850, 6000)).toBe(950);
    expect(techDashUntilPm({ ...K, dashTechPm: 5000 }, 850, 0)).toBe(0);
    for (const [v, tgt] of [
      [254_999, 352_500],
      [255_000, 352_500],
      [209_737, 246_750],
    ] as const)
      expect(dashEndsAt(300_000, v, tgt, R.dashUntilPm)).toBe(dashEnds(R, 300_000, v, tgt));
  });

  it("the curve reads agility off and the ‰ mix of agility and technique on", () => {
    expect(techCurveSkill(TECHNIQUE_OFF, 700, 100)).toBe(700);
    expect(techCurveSkill({ ...TECHNIQUE_OFF, curvesTechPm: 500 }, 700, 100)).toBe(400);
    expect(techCurveSkill({ ...TECHNIQUE_OFF, curvesTechPm: 1000 }, 700, 100)).toBe(100);
  });

  it("a ruleset without knobs reads TECHNIQUE_OFF, a draft its own, a malformed one throws", () => {
    expect(techniqueOf(RULESET_V3)).toBe(TECHNIQUE_OFF);
    expect(techniqueOf(RULESET_V1)).toBe(TECHNIQUE_OFF);
    expect(techniqueOf(withTechnique(RULESET_V3, ON, "v3-tec"))).toEqual(ON);
    const bad = [
      { ...ON, accK1Pm: -1 },
      { ...ON, dashMaxPm: 1.5 },
      { ...ON, accK1Pm: 3001 },
      { ...ON, curvesTechPm: 1001 },
      { ...ON, accK0: undefined },
      7,
      null,
    ];
    for (const technique of bad) {
      // a malformed field, as a ruleset built outside the type would carry it
      const draft = Object.assign({}, RULESET_V3, { technique });
      expect(() => techniqueOf(draft)).toThrow();
    }
  });
});

describe("technique knobs: the race", () => {
  const TRACKS = ["sprint", "steps", "circuit", "ridge", "canyon"];

  it("a draft with TECHNIQUE_OFF is v3 byte for byte (full logs, mixed technique)", () => {
    const draft = withTechnique(RULESET_V3, {}, RULESET_V3.version);
    for (const id of TRACKS)
      for (const tech of [300, 900]) {
        const c = courseOf(id);
        const seed = `tec-off/${id}/${tech}`;
        const a = simulateRace(RULESET_V3, field(450, tech), c, seed, { detail: "full" });
        const b = simulateRace(draft, field(450, tech), c, seed, { detail: "full" });
        expect(JSON.stringify(b)).toBe(JSON.stringify(a));
      }
  });

  it("on, a field all at 600 runs v3's race byte for byte (the pivot)", () => {
    const draft = withTechnique(RULESET_V3, PIVOT, RULESET_V3.version);
    for (const id of TRACKS) {
      const c = courseOf(id);
      const a = simulateRace(RULESET_V3, field(600), c, `pivot/${id}`, { detail: "full" });
      const b = simulateRace(draft, field(600), c, `pivot/${id}`, { detail: "full" });
      expect(JSON.stringify(b)).toBe(JSON.stringify(a));
    }
  });

  it("on, technique 900 finishes earlier than off, against the same field", () => {
    const draft = withTechnique(RULESET_V3, ON, RULESET_V3.version);
    for (const id of TRACKS) {
      const c = courseOf(id);
      const t = (rs: typeof RULESET_V3) =>
        simulateRace(rs, field(450, 900), c, `gain/${id}`).results.find((x) => x.runnerId === "r0")
          ?.finishMilli ?? 0;
      expect(t(draft)).toBeLessThan(t(RULESET_V3));
    }
  });

  it("with the dash knob the dash stops exactly at her own end, then she accelerates", () => {
    const draft = withTechnique(RULESET_V3, { dashTechPm: 100 }, RULESET_V3.version);
    const vBaseVu = RULESET_V3.race.vBase * RULESET_V3.race.ticksPerSecond;
    for (const tech of [300, 600, 900]) {
      const end = Math.floor((vBaseVu * techDashUntilPm(techniqueOf(draft), 850, tech)) / 1000);
      const rows: { v: number; dash: boolean }[] = [];
      simulateRaceProbed(draft, field(450, tech), courseOf("sprint"), "dash", (_t, A) => {
        rows.push({ v: A.state.vCore[0] ?? 0, dash: ((A.state.flags[0] ?? 0) & F_DASH) !== 0 });
      });
      const last = rows.findIndex((r) => !r.dash) - 1;
      expect(last).toBeGreaterThan(0);
      expect(rows[last]?.v).toBe(end);
      expect(rows[last - 1]?.v ?? 0).toBeLessThan(end);
    }
  });
});
