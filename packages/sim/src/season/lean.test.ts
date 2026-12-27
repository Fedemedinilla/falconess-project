import { loadSeasonContent } from "@falconess/content";
import { type BlackBox, RunInput, type SeasonState } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { goalRaceSetup, MIRROR_RUNNER_ID } from "../race/field.js";
import { RULESET_V4, RULESET_V5 } from "../rulesets/index.js";
import { advanceSeason } from "./advance.js";
import type { SimContext } from "./context.js";
import { seasonGoalsOf } from "./difficulty.js";
import { optionalRacesOf, optionalRivalPm, optionalStatGain } from "./optional.js";
import { withRepertoire } from "./repertoire.js";
import { blackBoxFor, replaySeason } from "./replay.js";
import { startSeason } from "./start.js";
import { softenedGain, trainingGains } from "./training.js";

/** ADR-0046: the leaner stats of v5, behind the `leanStats` mark of the start. */
const ctx: SimContext = { ruleset: RULESET_V5, content: loadSeasonContent("v5") };
type Start = Extract<RunInput, { kind: "start" }>;

const box = (id: string, falconessId: string, ancestors?: BlackBox["ancestors"]): BlackBox => ({
  id,
  rulesetVersion: "v5",
  falconessId,
  grade: "A",
  factors: {
    stat: { stat: "agility", stars: 3 },
    aptitude: { kind: "position", key: "pack", letter: "E", stars: 1 },
    skills: [],
    frameAffinity: "shiden",
  },
  seed: id,
  inputsHash: id,
  ...(ancestors === undefined ? {} : { ancestors }),
});
const startOf = (extra: Partial<Start> = {}): Start => ({
  ...withRepertoire(ctx, {
    kind: "start",
    falconessId: "peregrina",
    hangar: ["shiden", "mule", "nimbus", "falke"],
    parents: [],
  }),
  ...extra,
});
const begin = (extra: Partial<Start> = {}, seed = "lean") => startSeason(ctx, seed, startOf(extra));
const lean = (extra: Partial<Start> = {}, seed?: string) =>
  begin({ leanStats: true, ...extra }, seed);
/** Nobody at the trainings and level mood, so a gain is the table's. */
const alone = (s: SeasonState, over: Partial<SeasonState> = {}): SeasonState => ({
  ...s,
  crewPresence: {},
  mood: 0,
  ...over,
});
const even = (v: number) => ({
  agility: v,
  stamina: v,
  technique: v,
  courage: v,
  intelligence: v,
});

describe("the leanStats mark (ADR-0046)", () => {
  it("stays in the state, and only a ruleset with the table takes it", () => {
    expect(lean().leanStats).toBe(true);
    expect(begin()).not.toHaveProperty("leanStats");
    const v4: SimContext = { ruleset: RULESET_V4, content: loadSeasonContent("v4") };
    expect(() =>
      startSeason(v4, "x", {
        kind: "start",
        falconessId: "peregrina",
        hangar: ["shiden"],
        parents: [],
        leanStats: true,
      }),
    ).toThrow("leanStats");
  });

  it("nobody sets it yet, and one that carries it keeps the schema's order (the box hashes it)", () => {
    expect(startOf()).not.toHaveProperty("leanStats");
    const again = withRepertoire(ctx, startOf({ leanStats: true }));
    expect(Object.keys(again).at(-1)).toBe("leanStats");
    expect(Object.keys(RunInput.parse(again))).toEqual(Object.keys(again));
  });
});

describe("what a week gives", () => {
  it("a training pays its table, by facility level", () => {
    const levels = [31, 36, 40, 44, 48];
    const old = [44, 52, 60, 68, 76];
    levels.forEach((base, i) => {
      const uses = { ...begin().facilityUses, "train:technique": i * 4 };
      const over = { facilityUses: uses, stats: even(100) };
      expect(trainingGains(ctx, alone(lean(), over), "train:technique")[0]?.gain).toBe(base);
      expect(trainingGains(ctx, alone(begin(), over), "train:technique")[0]?.gain).toBe(old[i]);
    });
  });

  it("the risk flight pays less courage and agility", () => {
    // base 31, courage growth 0.1 → 34; × 1.3 = 44, × 0.3 = 10
    const gains = trainingGains(ctx, alone(lean(), { stats: even(100) }), "train:risk-flight");
    expect(gains.map((g) => [g.stat, g.gain])).toEqual([
      ["courage", 44],
      ["agility", 10],
      ["technique", 10],
    ]);
  });

  it("the brake is harder from 600 and from 900", () => {
    expect(softenedGain(ctx, 100, 40, lean())).toBe(40);
    expect(softenedGain(ctx, 600, 40, lean())).toBe(28); // × 0.7
    expect(softenedGain(ctx, 900, 40, lean())).toBe(16); // × 0.4
    expect(softenedGain(ctx, 600, 40, begin())).toBe(30);
    expect(softenedGain(ctx, 900, 40, begin())).toBe(20);
  });

  it("an optional race's prize and rivals come down too", () => {
    const s = lean({ optionalRaces: true });
    const o = begin({ optionalRaces: true });
    const K = optionalRacesOf(ctx, s);
    const O = optionalRacesOf(ctx, o);
    if (K === undefined || O === undefined) throw new Error("no optional races");
    expect(optionalStatGain(K, s)).toBe(46);
    expect(optionalStatGain(O, o)).toBe(66);
    expect(([1, 2, 3] as const).map((n) => optionalRivalPm(K, s, n))).toEqual([792, 828, 864]);
    expect(([1, 2, 3] as const).map((n) => optionalRivalPm(O, o, n))).toEqual([1100, 1150, 1200]);
  });
});

describe("what the boxes give", () => {
  const grandparent = {
    falconessId: "azora",
    factors: box("g", "azora").factors,
  } as NonNullable<BlackBox["ancestors"]>[number];
  const parents = [box("a", "cernicala", [grandparent]), box("b", "caracara")];

  it("14 a star at the start, half from a grandparent", () => {
    const plain = lean().stats.agility;
    // two parents of 3★ and one grandparent of 3★ at half: 42 + 42 + 21, against 60 + 60 + 30
    expect(lean({ parents }).stats.agility - plain).toBe(105);
    expect(begin({ parents }).stats.agility - plain).toBe(150);
  });

  it("and at the inspirations", () => {
    const gains = (from: SeasonState) => {
      let s = from;
      while (s.turn < 24) {
        const goal = seasonGoalsOf(ctx, s).some((g) => g.turn === s.turn);
        // strong enough to pass every goal on the way
        s = advanceSeason(ctx, goal ? { ...s, stats: even(880) } : s, { kind: "rest" });
      }
      s = { ...s, stats: even(100) };
      const week = s.log.flatMap((l) => (l.turn === 24 ? (l.inspirations ?? []) : []));
      return week.filter((i) => i.inspired).map((i) => i.gain);
    };
    const seen = new Set<number>();
    const old = new Set<number>();
    for (let i = 0; i < 6; i++) {
      for (const g of gains(lean({ parents, difficulty: "exigente" }, `i${i}`))) seen.add(g);
      for (const g of gains(begin({ parents, difficulty: "exigente" }, `i${i}`))) old.add(g);
    }
    expect([...seen].sort((a, b) => a - b)).toEqual([21, 42]);
    expect([...old].sort((a, b) => a - b)).toEqual([30, 60]);
  });
});

describe("the rivals", () => {
  const total = (stats: Record<string, number>) => Object.values(stats).reduce((a, b) => a + b, 0);

  it("run at 72 % of the field of the same goal", () => {
    for (const falconessId of ctx.content.falconess.keys()) {
      const s = begin({ falconessId });
      for (const goal of seasonGoalsOf(ctx, s)) {
        const field = (state: SeasonState) =>
          goalRaceSetup(ctx, state, goal)
            .entries.filter((e) => e.runnerId.startsWith("rival-"))
            .reduce((a, e) => a + total({ ...e.stats }), 0);
        const ratio = field({ ...s, leanStats: true }) / field(s);
        expect(ratio, `${falconessId} T${goal.turn}`).toBeGreaterThan(0.7);
        expect(ratio, `${falconessId} T${goal.turn}`).toBeLessThan(0.74);
      }
    }
  });

  it("the mirror's floor comes down with them", () => {
    const s = begin({ difficulty: "exigente" });
    const goal = seasonGoalsOf(ctx, s)[0];
    if (goal === undefined) throw new Error("no goal");
    const copa = { ...goal, mirrorRival: { floorPm: 1000, excessPm: 0 } };
    // weaker than the floor: her total is the floor's
    const mirror = (state: SeasonState) => {
      const e = goalRaceSetup(ctx, { ...state, stats: even(50) }, copa).entries.find(
        (x) => x.runnerId === MIRROR_RUNNER_ID,
      );
      if (e === undefined) throw new Error("no mirror");
      return total({ ...e.stats });
    };
    const ratio = mirror({ ...s, leanStats: true }) / mirror(s);
    expect(ratio).toBeGreaterThan(0.7);
    expect(ratio).toBeLessThan(0.74);
  });

  it("and a named rival's floor too", () => {
    const s = begin();
    const goal = seasonGoalsOf(ctx, s)[0];
    if (goal === undefined) throw new Error("no goal");
    const met = {
      ...goal,
      namedRival: {
        id: "gerifalte",
        floorPm: 1000,
        excessPm: 0,
        sharesPm: [300, 250, 200, 150, 100],
        position: "pack" as const,
        distanceLetter: "A" as const,
        skills: [],
      },
    };
    const named = (state: SeasonState) => {
      const e = goalRaceSetup(ctx, { ...state, stats: even(50) }, met).entries.find(
        (x) => x.runnerId === "named-gerifalte",
      );
      if (e === undefined) throw new Error("no named rival");
      return total({ ...e.stats });
    };
    const ratio = named({ ...s, leanStats: true }) / named(s);
    expect(ratio).toBeGreaterThan(0.7);
    expect(ratio).toBeLessThan(0.74);
  });
});

describe("a whole season", () => {
  /** Trains the lowest of three stats and rests when tired. */
  const play = (start: Start) => {
    const inputs: RunInput[] = [start];
    let s = startSeason(ctx, "whole", start);
    while (s.status === "active") {
      const kinds = ["agility", "stamina", "technique"] as const;
      const low = kinds.reduce((a, b) => (s.stats[b] < s.stats[a] ? b : a));
      const input: RunInput = s.fatigue >= 50 ? { kind: "rest" } : { kind: `train:${low}` };
      inputs.push(input);
      s = advanceSeason(ctx, s, input);
    }
    return { s, inputs };
  };

  it("replays the same, with the same box, and ends lower than without the mark", () => {
    const { s, inputs } = play(startOf({ leanStats: true }));
    const again = replaySeason(ctx, "whole", inputs);
    expect(again).toEqual(s);
    expect(blackBoxFor(ctx, again, inputs)).toEqual(blackBoxFor(ctx, s, inputs));
    const old = play(startOf());
    expect(s.turn).toBeGreaterThan(12);
    const perWeek = (x: SeasonState) => total5(x) / x.turn;
    expect(perWeek(s)).toBeLessThan(perWeek(old.s));
  });
  const total5 = (x: SeasonState) => Object.values(x.stats).reduce((a, b) => a + b, 0);
});
