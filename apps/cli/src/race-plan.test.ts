import { loadSeasonContent } from "@falconess/content";
import type { SeasonState } from "@falconess/schema";
import {
  advanceSeason,
  newSeason,
  optionalOffers,
  RULESET_V5,
  raceStreak,
  type SimContext,
  STAT_ORDER,
  withRepertoire,
} from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { attentivePolicy, REFERENCE_HANGAR } from "./policy.js";
import {
  advanceRacingAtOwnerLevel,
  levelPm,
  planRace,
  RACE_PLANS,
  type RacePlan,
  racingPolicy,
  WINNER_FROM_PM,
} from "./race-plan.js";
import { planRows } from "./race-plan-report.js";

const ctx: SimContext = { ruleset: RULESET_V5, content: loadSeasonContent("v5") };

const begin = (seed: string): SeasonState =>
  newSeason(ctx, seed, {
    ...withRepertoire(ctx, {
      kind: "start",
      falconessId: "peregrina",
      hangar: [...REFERENCE_HANGAR],
      parents: [],
    }),
    optionalRaces: true,
  });

/** Every week that `plan` raced over a few seasons, as she found it; each plan plays once. */
const played = new Map<RacePlan, readonly SeasonState[]>();
function racedWeeks(plan: RacePlan): readonly SeasonState[] {
  const weeks = played.get(plan) ?? [...playWeeks(plan)];
  played.set(plan, weeks);
  return weeks;
}
function* playWeeks(plan: RacePlan): Generator<SeasonState> {
  for (let i = 0; i < 3; i++) {
    let s = begin(`plan-${i}`);
    while (s.status === "active") {
      const input = racingPolicy(ctx, s, plan);
      if (input.kind === "race:optional") yield s;
      s = advanceSeason(ctx, s, input);
    }
  }
}

const month = (turn: number) => Math.floor((turn - 1) / 4);
const mostInAMonth = (weeks: readonly SeasonState[]) => {
  const n = new Map<string, number>();
  for (const s of weeks) {
    const k = `${s.seed}/${month(s.turn)}`;
    n.set(k, (n.get(k) ?? 0) + 1);
  }
  return Math.max(0, ...n.values());
};

describe("race plans (ADR-0045)", { timeout: 30_000 }, () => {
  it("never is the attentive player, week by week", () => {
    let s = begin("same");
    while (s.status === "active") {
      const input = racingPolicy(ctx, s, "never");
      expect(input).toEqual(attentivePolicy(ctx, s));
      s = advanceSeason(ctx, s, input);
    }
  });

  it("monthly races once a month and twice, at most twice", () => {
    expect(mostInAMonth(racedWeeks("monthly"))).toBe(1);
    expect(mostInAMonth(racedWeeks("twice"))).toBe(2);
  });

  it("only always races a third week in a row", () => {
    const longest = (plan: RacePlan) => Math.max(...racedWeeks(plan).map(raceStreak));
    expect(longest("always")).toBeGreaterThanOrEqual(3);
    for (const plan of ["monthly", "twice", "winner"] as const)
      expect(longest(plan)).toBeLessThan(3);
  });

  it("winner races only fields she is well above", () => {
    const weeks = racedWeeks("winner");
    expect(weeks.length).toBeGreaterThan(0);
    for (const s of weeks)
      expect(
        Math.max(...optionalOffers(ctx, s).map((o) => levelPm(ctx, s, o))),
      ).toBeGreaterThanOrEqual(WINNER_FROM_PM);
  });

  it("a plan never races hurt or with an event open", () => {
    const [week] = racedWeeks("always");
    if (!week) throw new Error("no race");
    expect(planRace(ctx, week, "always")).toBeDefined();
    for (const plan of RACE_PLANS) {
      expect(planRace(ctx, { ...week, injuryTurns: 2 }, plan)).toBeUndefined();
      expect(
        planRace(ctx, { ...week, pendingEvent: { eventId: "any", turn: week.turn } }, plan),
      ).toBeUndefined();
    }
  });

  it("the report counts every plan over the same seeds", () => {
    const rows = planRows(ctx, "cernicala", 2, false);
    expect(rows.map((r) => r.plan)).toEqual([...RACE_PLANS]);
    expect(rows[0]).toMatchObject({ runs: 2, raced: 0, won: 0, points: 0 });
    const raced = Object.fromEntries(rows.map((r) => [r.plan, r.raced]));
    expect(raced.monthly).toBeGreaterThan(0);
    expect(raced.always).toBeGreaterThan(raced.monthly ?? 0);
  });

  it("at the owner's level she keeps her real stats plus the prize", () => {
    const [week] = racedWeeks("always");
    if (!week) throw new Error("no race");
    const input = racingPolicy(ctx, week, "always");
    const after = advanceRacingAtOwnerLevel(ctx, week, input, 1200);
    const gains = STAT_ORDER.map((k) => after.stats[k] - week.stats[k]);
    expect(gains.every((g) => g >= 0)).toBe(true);
    expect(gains.filter((g) => g > 0)).toHaveLength(2);
    const same = advanceRacingAtOwnerLevel(ctx, week, input, 1000);
    expect(same).toEqual(advanceSeason(ctx, week, input));
  });
});
