import {
  type FalconessStats,
  POSITIONS,
  type RunInput,
  type SeasonState,
  STAT_NAMES,
} from "@falconess/schema";
import {
  CURRENT_RULESET,
  getRuleset,
  goalForTurn,
  optionalOffers,
  optionalRaceSetup,
  PLAYER_RUNNER_ID,
  type SimContext,
  simulateRace,
  startSeason,
} from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { simContext } from "../../content/load";
import {
  type Difficulty,
  difficultyFor,
  distanceMark,
  goalForecast,
  offerForecast,
  statMark,
} from "./forecast";

const ctx: SimContext = simContext(CURRENT_RULESET.version);

function start(falconessId = "caracara", seed = "forecast"): SeasonState {
  const input: Extract<RunInput, { kind: "start" }> = {
    kind: "start",
    falconessId,
    hangar: ["shiden", "mule", "nimbus", "falke"],
    parents: [],
    optionalRaces: true,
    leanStats: true,
  };
  return startSeason(ctx, seed, input);
}

const level = (n: number): FalconessStats => ({
  agility: n,
  stamina: n,
  technique: n,
  courage: n,
  intelligence: n,
});

/** The first week from `turn` on with races to choose, with `stats` on her. */
function offerWeek(state: SeasonState, turn: number, stats: FalconessStats): SeasonState {
  for (let t = turn; t <= 48; t++) {
    const s = { ...state, turn: t, stats };
    if (optionalOffers(ctx, s).length > 0) return s;
  }
  throw new Error("no week with races");
}

describe("the forecast of a race (owner 2026-12-30)", () => {
  it("marks at the approved edges: O fine, − just enough, X short", () => {
    expect([1.2, 1, 0.99, 0.85, 0.84].map(statMark)).toEqual([
      "good",
      "good",
      "tight",
      "tight",
      "short",
    ]);
    expect((["S", "A", "B", "C", "G"] as const).map(distanceMark)).toEqual([
      "good",
      "good",
      "tight",
      "short",
      "short",
    ]);
    expect([0.75, 0.5, 0.25, 0.24].map(difficultyFor)).toEqual([
      "easy",
      "even",
      "hard",
      "very-hard",
    ]);
  });

  it("goes from all X to all O as her stats grow, and never harder", () => {
    const order: Difficulty[] = ["very-hard", "hard", "even", "easy"];
    let last = 0;
    let place = 8;
    const base = offerWeek(start(), 24, level(1));
    for (const n of [60, 150, 250, 350, 450, 600, 900]) {
      const s = { ...base, stats: level(n) };
      const offer = optionalOffers(ctx, s)[0];
      if (!offer) throw new Error("no offer");
      const f = offerForecast(ctx, s, offer, "pack");
      if (!f) throw new Error("no forecast");
      expect(order.indexOf(f.difficulty)).toBeGreaterThanOrEqual(last);
      expect(f.usualPlace).toBeLessThanOrEqual(place);
      last = order.indexOf(f.difficulty);
      place = f.usualPlace;
      if (n === 60) expect(Object.values(f.stats)).toEqual(STAT_NAMES.map(() => "short"));
      if (n === 900) expect(Object.values(f.stats)).toEqual(STAT_NAMES.map(() => "good"));
    }
    expect([last, place]).toEqual([3, 1]);
  });

  it("does not read her skills", () => {
    const s = offerWeek(start(), 24, level(300));
    for (const offer of optionalOffers(ctx, s))
      expect(offerForecast(ctx, { ...s, learnedSkills: [] }, offer, "pack")).toEqual(
        offerForecast(ctx, s, offer, "pack"),
      );
  });

  it("measures a goal race against its own place", () => {
    const base = start("peregrina");
    const turn = Array.from({ length: 48 }, (_, i) => i + 1).find((t) =>
      goalForTurn(ctx, { ...base, turn: t }),
    );
    if (turn === undefined) throw new Error("no goal");
    expect(goalForecast(ctx, { ...base, turn, stats: level(900) }, "closer")?.difficulty).toBe(
      "easy",
    );
    expect(goalForecast(ctx, { ...base, turn, stats: level(40) }, "closer")?.difficulty).toBe(
      "very-hard",
    );
    expect(goalForecast(ctx, { ...base, turn: turn - 1 }, "closer")).toBeUndefined();
  });

  it("says nothing on a ruleset it was not measured on", () => {
    const old: SimContext = { ...ctx, ruleset: getRuleset("v4") };
    const s = offerWeek(start(), 24, level(300));
    const offer = optionalOffers(ctx, s)[0];
    if (!offer) throw new Error("no offer");
    expect(offerForecast(old, s, offer, "pack")).toBeUndefined();
  });

  /** The guard of its numbers: when the balance moves away from them, this fails. */
  it("agrees with the races: easy ones are won, very hard ones are not", () => {
    const won: Record<Difficulty, number[]> = { easy: [], even: [], hard: [], "very-hard": [] };
    for (const id of ["caracara", "peregrina", "eleonora"])
      for (const turn of [10, 26, 42])
        for (const [i, times] of [1, 1.35, 1.55, 1.9].entries()) {
          const { rivalBase, rivalPerTurn } = ctx.ruleset.field;
          const rivals = (rivalBase + rivalPerTurn * turn) * 0.8;
          const s = offerWeek(start(id, `guard-${id}`), turn, level(Math.round(times * rivals)));
          for (const [j, offer] of optionalOffers(ctx, s).entries()) {
            const position = POSITIONS[(i + j) % 4] ?? "pack";
            const f = offerForecast(ctx, s, offer, position);
            if (!f) throw new Error("no forecast");
            for (const seed of ["a", "b"]) {
              const bare = { ...s, seed: `${s.seed}-${seed}`, learnedSkills: [] };
              const { course, raceSeed, entries } = optionalRaceSetup(ctx, bare, offer, position);
              const log = simulateRace(ctx.ruleset, entries, course, raceSeed, {
                detail: "results",
              });
              const me = log.results.find((r) => r.runnerId === PLAYER_RUNNER_ID);
              won[f.difficulty].push(me?.place === 1 && !me.dnf ? 1 : 0);
            }
          }
        }
    const rate = (...of: Difficulty[]) => {
      const all = of.flatMap((d) => won[d]);
      expect(all.length, of.join()).toBeGreaterThan(50);
      return all.reduce((a, b) => a + b, 0) / all.length;
    };
    // «Pareja» and «Difícil» together: a couple of dozen races do not tell them apart
    const middle = rate("even", "hard");
    expect(rate("easy")).toBeGreaterThan(0.75);
    expect(middle).toBeGreaterThan(0.35);
    expect(middle).toBeLessThan(0.75);
    expect(rate("very-hard")).toBeLessThan(0.25);
  }, 30_000);
});
