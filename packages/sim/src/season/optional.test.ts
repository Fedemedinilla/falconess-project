import { loadSeasonContent } from "@falconess/content";
import type { BlackBox, RaceLog, RunInput, SeasonState } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { simulateRace } from "../race/engine.js";
import { getRuleset, RULESET_V4, RULESET_V5 } from "../rulesets/index.js";
import { advanceSeason, goalRaceState, InvalidInputError } from "./advance.js";
import type { SimContext } from "./context.js";
import { seasonGoalsOf } from "./difficulty.js";
import {
  offerOf,
  optionalOffers,
  optionalRaceCost,
  optionalRaceSetup,
  optionalRivalPm,
  optionalStatGain,
  raceStreak,
  seasonOffers,
} from "./optional.js";
import { withRepertoire } from "./repertoire.js";
import { blackBoxFor, replaySeason } from "./replay.js";
import { startSeason } from "./start.js";

/** ADR-0045: the optional races, behind the `optionalRaces` mark of the start. */
const ctx: SimContext = { ruleset: RULESET_V5, content: loadSeasonContent("v5") };
const FALCONESS = [...ctx.content.falconess.keys()];
const K = RULESET_V5.season.optionalRaces;
if (K === undefined) throw new Error("v5 has optional races");
type Start = Extract<RunInput, { kind: "start" }>;

/** A new season's start without its mark: each test says whether it carries it. */
const startOf = (falconessId: string, extra: Partial<Start> = {}): Start => {
  const { optionalRaces: _, ...start } = withRepertoire(ctx, {
    kind: "start",
    falconessId,
    hangar: ["kite", "mule"],
    parents: [] as BlackBox[],
  });
  return { ...start, ...extra };
};
const begin = (seed: string, falconessId = "peregrina", extra: Partial<Start> = {}) =>
  startSeason(ctx, seed, startOf(falconessId, { optionalRaces: true, ...extra }));

/** Rests until the first week with races to choose. */
function toOffer(s: SeasonState): SeasonState {
  let at = s;
  while (optionalOffers(ctx, at).length === 0) at = advanceSeason(ctx, at, { kind: "rest" });
  return at;
}
/** The state as if the season's races had been these weeks', all optional. */
const raced = (s: SeasonState, turns: readonly number[]): SeasonState => ({
  ...s,
  raceResults: turns.map((turn) => ({
    courseId: "sprint",
    turn,
    place: 8,
    fieldSize: 8,
    timeTicks: 1,
    frameId: s.equippedFrame,
    position: "lead",
    engine: "v1",
    optional: { stars: 1, points: 0 },
  })),
});
const race = (s: SeasonState, i = 0): Extract<RunInput, { kind: "race:optional" }> => {
  const offer = optionalOffers(ctx, s)[i];
  if (offer === undefined) throw new Error("no offer");
  return { kind: "race:optional", courseId: offer.courseId };
};
/** Races the first offer over many seeds until one ends in a place that `want` accepts. */
function raceUntil(want: (place: number) => boolean, set: Partial<SeasonState> = {}) {
  for (let i = 0; i < 80; i++) {
    const before = { ...toOffer(begin(`place-${i}`)), ...set };
    const after = advanceSeason(ctx, before, race(before));
    const result = after.raceResults.at(-1);
    if (result !== undefined && want(result.place)) return { before, after, result };
  }
  throw new Error("no seed gives that place");
}
const weak = { agility: 10, stamina: 10, technique: 10, courage: 10, intelligence: 10 };
const strong = { agility: 900, stamina: 900, technique: 900, courage: 900, intelligence: 900 };

describe("the offer of optional races", () => {
  it("falls on the calendar's weeks: never the first, a goal's or the one before it", () => {
    for (const id of FALCONESS)
      for (const difficulty of [undefined, "exigente"] as const) {
        const s = begin(`cal-${id}`, id, difficulty === undefined ? {} : { difficulty });
        const goals = seasonGoalsOf(ctx, s).map((g) => g.turn);
        const offers = seasonOffers(ctx, s);
        expect(offers.size, id).toBe(22);
        const byMonth = new Map<number, number>();
        for (const [week, races] of offers) {
          expect(week).toBeGreaterThan(1);
          expect(week).toBeLessThanOrEqual(48);
          expect(goals).not.toContain(week);
          expect(goals).not.toContain(week + 1);
          expect(new Set(races.map((r) => r.courseId)).size).toBe(3);
          const month = Math.floor((week - 1) / 4);
          byMonth.set(month, (byMonth.get(month) ?? 0) + 1);
        }
        expect(Math.max(...byMonth.values())).toBeLessThanOrEqual(3);
      }
  });

  it("goes round the catalogue, and shows at most one track of her best distances", () => {
    for (const id of FALCONESS) {
      const seen = new Map<string, number>();
      const weeks = [...seasonOffers(ctx, begin(`round-${id}`, id)).values()];
      const hard = new Set(weeks.flat().flatMap((r) => (r.stars === 3 ? [] : [r.courseId])));
      for (const races of weeks) {
        const best = races.filter((r) => r.stars === 3).length;
        expect(best, id).toBeLessThanOrEqual(Math.max(1, 3 - hard.size));
        for (const r of races) seen.set(r.courseId, (seen.get(r.courseId) ?? 0) + 1);
      }
      expect([...seen.keys()].sort(), id).toEqual(
        [...(ctx.content.raceOffers?.catalogue ?? [])].sort(),
      );
    }
  });

  it("is known from the start and nothing she does moves it", () => {
    const first = begin("fixed");
    const later = advanceSeason(ctx, toOffer(first), race(toOffer(first)));
    expect([...seasonOffers(ctx, later)]).toEqual([...seasonOffers(ctx, first)]);
    expect([...seasonOffers(ctx, begin("fixed-2"))]).not.toEqual([...seasonOffers(ctx, first)]);
  });
});

describe("the mark", () => {
  it("without it no week offers a race, and the input is rejected", () => {
    const s = startSeason(ctx, "plain", startOf("peregrina"));
    expect(s).not.toHaveProperty("optionalRaces");
    expect(seasonOffers(ctx, s).size).toBe(0);
    expect(() => advanceSeason(ctx, s, { kind: "race:optional", courseId: "sprint" })).toThrow(
      InvalidInputError,
    );
  });

  it("moves nothing by itself: the same weeks give the same season", () => {
    const inputs: RunInput[] = Array.from({ length: 9 }, (_, i) => ({
      kind: i % 3 === 2 ? "rest" : "train:agility",
    }));
    const plain = replaySeason(ctx, "same", [startOf("peregrina"), ...inputs]);
    const { optionalRaces, ...marked } = replaySeason(ctx, "same", [
      startOf("peregrina", { optionalRaces: true }),
      ...inputs,
    ]);
    expect(optionalRaces).toBe(true);
    expect(marked).toEqual(plain);
  });

  it("is an error on a ruleset without optional races", () => {
    const v4: SimContext = { ruleset: RULESET_V4, content: loadSeasonContent("v4") };
    const start = startOf("peregrina", { optionalRaces: true });
    const { repertoire: _r, bondByPosition: _b, ...rest } = start;
    expect(() => startSeason(v4, "x", rest)).toThrow(/no optional races/);
    for (const v of ["v1", "v2", "v3", "v4"])
      expect(getRuleset(v).season.optionalRaces, v).toBeUndefined();
  });
});

describe("an optional race", () => {
  it("only on a track the week offers, and never while injured", () => {
    const s = toOffer(begin("valid"));
    const offered = optionalOffers(ctx, s).map((o) => o.courseId);
    const other = ctx.content.raceOffers?.catalogue.find((c) => !offered.includes(c)) ?? "";
    expect(() => advanceSeason(ctx, s, { kind: "race:optional", courseId: other })).toThrow(
      /does not offer/,
    );
    expect(() => advanceSeason(ctx, { ...s, injuryTurns: 1 }, race(s))).toThrow(/injured/);
  });

  it("spends the week, costs 15 of vigor and pays points and two stats by her place", () => {
    const { before, after, result } = raceUntil((p) => p >= 2 && p <= 5);
    expect(after.turn).toBe(before.turn + 1);
    expect(after.fatigue - before.fatigue).toBe(15);
    const offer = offerOf(ctx, before, race(before));
    const placePm = K.placePm[result.place - 1] ?? 0;
    const points = Math.floor(((K.pointsByStars[(offer?.stars ?? 1) - 1] ?? 0) * placePm) / 1000);
    expect(result.optional).toEqual({ stars: offer?.stars, points });
    expect(after.skillPoints - before.skillPoints).toBe(points);
    const entry = after.log.filter((e) => e.turn === before.turn).at(-1);
    expect(entry?.notes).toContain("log.race.optional");
    const raw = Math.floor((optionalStatGain(K, before) * placePm) / 1000);
    expect(Object.values(entry?.deltas ?? {})).toEqual([raw, raw]); // below the diminishing returns
  });

  it("a win lifts her mood and a bad place costs it, and neither ends the season", () => {
    const won = raceUntil((p) => p === 1, { stats: strong });
    expect(won.after.mood - won.before.mood).toBe(1);
    expect(won.result.optional?.points).toBe(
      K.pointsByStars[(won.result.optional?.stars ?? 1) - 1],
    );
    const lost = raceUntil((p) => p >= 6, { stats: weak });
    expect(lost.after.mood - lost.before.mood).toBe(-1);
    expect(lost.after.status).toBe("active");
  });

  it("runs in the position she chooses, on the race the setup rebuilds", () => {
    const s = toOffer(begin("setup"));
    const input = { ...race(s, 1), position: "closer" as const };
    const logs: RaceLog[] = [];
    const after = advanceSeason(ctx, s, input, { onGoalRace: (l) => logs.push(l) });
    expect(after.raceResults.at(-1)?.position).toBe("closer");
    const at = goalRaceState(ctx, s, input);
    const offer = offerOf(ctx, s, input);
    if (at === undefined || offer === undefined) throw new Error("no race to rebuild");
    const { course, raceSeed, entries } = optionalRaceSetup(ctx, at, offer, input.position);
    const again = simulateRace(ctx.ruleset, entries, course, raceSeed, { detail: "full" });
    expect(logs).toEqual([again]);
    expect(advanceSeason(ctx, s, input)).toEqual(after);
  });

  it("the third in a row costs 25 and maybe her mood; the fourth, her mood for sure", () => {
    const s = { ...begin("streak"), turn: 20 };
    const cost = (turns: number[]) => optionalRaceCost(K, raced(s, turns));
    expect(raceStreak(raced(s, [17, 18, 19]))).toBe(4);
    expect(raceStreak(raced(s, [17, 18]))).toBe(1);
    expect(cost([])).toEqual({ fatigue: 15, moodPm: 0 });
    expect(cost([19])).toEqual({ fatigue: 15, moodPm: 0 });
    expect(cost([18, 19])).toEqual({ fatigue: 25, moodPm: 500 });
    expect(cost([17, 18, 19])).toEqual({ fatigue: 25, moodPm: 1000 });
    expect(cost([15, 16, 17, 18, 19])).toEqual({ fatigue: 25, moodPm: 1000 });
  });

  it("the season's first eight pay whole and the rest 60 %", () => {
    const gain = (runs: number) => optionalStatGain(K, raced(begin("cap"), Array(runs).fill(1)));
    expect([gain(0), gain(7), gain(8), gain(20)]).toEqual([66, 66, 39, 39]);
  });

  it("the season charges the fourth in a row and pays the ninth 60 %", () => {
    const at = toOffer(begin("ninth"));
    const four = raced(at, [at.turn - 3, at.turn - 2, at.turn - 1]);
    const after = advanceSeason(ctx, four, race(four));
    expect(after.fatigue - four.fatigue).toBe(25);
    expect(after.log.at(-1)?.notes).toContain("log.mood.race-streak");

    const { raceResults } = raced(at, Array(8).fill(0));
    const prize = (n: number) => {
      const stats = { agility: n, stamina: n, technique: n, courage: n, intelligence: n };
      const { before, after: ninth } = raceUntil((p) => p === 1, { stats, raceResults });
      return Object.values(ninth.log.filter((e) => e.turn === before.turn).at(-1)?.deltas ?? {});
    };
    expect(prize(500)).toEqual([39, 39]);
    for (const got of prize(700)) expect(got).toBeLessThan(39); // past the diminishing returns
  });

  it("Exigente's rivals are stronger than Normal's", () => {
    const rivals = (difficulty: "normal" | "exigente") =>
      ([1, 2, 3] as const).map((stars) => optionalRivalPm(K, { difficulty }, stars));
    expect(rivals("normal")).toEqual([1100, 1150, 1200]);
    expect(rivals("exigente")).toEqual([1358, 1420, 1482]);
  });

  it("fewer stars, weaker rivals", () => {
    const s = toOffer(begin("stars"));
    const total = (stars: 1 | 2 | 3) =>
      optionalRaceSetup(ctx, s, { courseId: "sprint", stars })
        .entries.filter((e) => e.kind === "rival")
        .reduce((a, e) => a + Object.values(e.stats).reduce((x, y) => x + y, 0), 0);
    expect(total(1)).toBeLessThan(total(2));
    expect(total(2)).toBeLessThan(total(3));
    const hard = optionalRaceSetup(
      ctx,
      { ...s, difficulty: "exigente" },
      { courseId: "sprint", stars: 1 },
    )
      .entries.filter((e) => e.kind === "rival")
      .reduce((a, e) => a + Object.values(e.stats).reduce((x, y) => x + y, 0), 0);
    expect(hard).toBeGreaterThan(total(1));
  });

  it("a season that races replays to the same state and the same box", () => {
    const start = startOf("cernicala", { optionalRaces: true });
    let s = startSeason(ctx, "replay", start);
    const inputs: RunInput[] = [start];
    while (s.status === "active") {
      const tired = s.fatigue > 50 || s.injuryTurns > 0;
      const input: RunInput = tired
        ? { kind: "rest" }
        : optionalOffers(ctx, s).length > 0
          ? race(s)
          : { kind: "train:agility" };
      inputs.push(input);
      s = advanceSeason(ctx, s, input);
    }
    expect(s.raceResults.filter((r) => r.optional !== undefined).length).toBeGreaterThan(1);
    const again = replaySeason(ctx, "replay", inputs);
    expect(again).toEqual(s);
    expect(blackBoxFor(ctx, again, inputs)).toEqual(blackBoxFor(ctx, s, inputs));
  });
});
