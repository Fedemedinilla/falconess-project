import { loadContent } from "@falconess/content";
import type { RunInput, SeasonState, TrainingKind } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../race/golden.js";
import { RULESET_V3 } from "../rulesets/index.js";
import { advanceSeason } from "./advance.js";
import type { SimContext } from "./context.js";
import { gritFactorPm, SEASON_KNOBS_OFF, seasonKnobsOf, withSeasonKnobs } from "./draft-knobs.js";
import { trainingRisk } from "./rules.js";
import { startSeason } from "./start.js";
import { trainingGains } from "./training.js";

/**
 * Season knobs of a draft (docs/design/stats-con-verbo.md §5): off they are v3 byte for byte; on,
 * grit takes part of the failure chance away with courage and a tertiary row adds gains.
 */
const content = loadContent();
const V3: SimContext = { ruleset: RULESET_V3, content };
const START: Extract<RunInput, { kind: "start" }> = {
  kind: "start",
  falconessId: "peregrina",
  hangar: ["shiden", "mule", "nimbus", "falke"],
  parents: [],
};
const CYCLE: TrainingKind[] = [
  "train:agility",
  "train:risk-flight",
  "train:technique",
  "train:stamina",
  "train:simulator",
];

/** Every training in turn, a rest when tired: fails, injuries and every kind of gain. */
function play(ctx: SimContext, seed: string): SeasonState {
  let s = startSeason(ctx, seed, START);
  let i = 0;
  while (s.status === "active") {
    const input: RunInput = s.pendingEvent
      ? { kind: "event:choose", option: 0 }
      : s.fatigue >= 85
        ? { kind: "rest" }
        : { kind: CYCLE[i++ % CYCLE.length] ?? "train:agility" };
    s = advanceSeason(ctx, s, input);
  }
  return s;
}

describe("season draft knobs", () => {
  it("v3 reads them off; a draft with the knobs off plays v3's season byte for byte", () => {
    expect(seasonKnobsOf(RULESET_V3)).toBe(SEASON_KNOBS_OFF);
    const off: SimContext = { ruleset: withSeasonKnobs(RULESET_V3, {}), content };
    let failures = 0;
    for (const seed of ["knobs/a", "knobs/b", "knobs/c"]) {
      const a = play(V3, seed);
      const b = play(off, seed);
      failures += a.log.filter(
        (e) => e.notes.includes("log.train.fail") || e.notes.includes("log.train.injury"),
      ).length;
      expect(canonicalJson(b)).toBe(canonicalJson(a));
    }
    expect(failures).toBeGreaterThan(0);
  });

  it("a malformed field throws", () => {
    const bad: unknown[] = [
      7,
      null,
      { gritPm: 1001 },
      { gritPm: 1.5 },
      { tertiary: { "train:nope": { agility: 100 } } },
      { tertiary: { "train:agility": { speed: 100 } } },
      { tertiary: { "train:agility": { stamina: 2001 } } },
      { tertiary: 3 },
    ];
    for (const seasonKnobs of bad) {
      // a malformed field, as a ruleset built outside the type would carry it
      const draft = Object.assign({}, RULESET_V3, { seasonKnobs });
      expect(() => seasonKnobsOf(draft)).toThrow();
    }
  });

  it("grit scales the failure and the injury chance down with courage, capped at 1200", () => {
    const R = withSeasonKnobs(RULESET_V3, { gritPm: 500 });
    const K = seasonKnobsOf(R);
    expect(gritFactorPm(K, 0)).toBe(1000);
    expect(gritFactorPm(K, 600)).toBe(750);
    expect(gritFactorPm(K, 1200)).toBe(500);
    expect(gritFactorPm(K, 5000)).toBe(500);
    for (const kind of CYCLE) {
      const base = trainingRisk(RULESET_V3, 90, kind, 1200);
      expect(trainingRisk(R, 90, kind, 0)).toEqual(base);
      const half = trainingRisk(R, 90, kind, 1200);
      expect(half.failPm).toBe(Math.floor(base.failPm / 2));
      expect(half.injuryPm).toBe(Math.floor(base.injuryPm / 2));
    }
  });

  it("a tertiary row adds its gains after the main and secondary ones, in stat order", () => {
    const s = startSeason(V3, "tertiary", { ...START, difficulty: "exigente" });
    const R = withSeasonKnobs(RULESET_V3, {
      tertiary: { "train:risk-flight": { technique: 200, agility: 100 } },
    });
    const base = trainingGains(V3, s, "train:risk-flight");
    const more = trainingGains({ ruleset: R, content }, s, "train:risk-flight");
    expect(more.slice(0, base.length)).toEqual(base);
    expect(more.slice(base.length).map((g) => g.stat)).toEqual(["agility", "technique"]);
    for (const g of more.slice(base.length)) expect(g.gain).toBeGreaterThanOrEqual(1);
  });

  it("a draft that sets the risk flight's agility to 0 drops that gain", () => {
    const R = withSeasonKnobs(
      { ...RULESET_V3, season: { ...RULESET_V3.season, riskFlightAgility: 0 } },
      {},
    );
    const s = startSeason(V3, "no-agility", START);
    expect(
      trainingGains({ ruleset: R, content }, s, "train:risk-flight").map((g) => g.stat),
    ).toEqual(["courage"]);
  });
});
