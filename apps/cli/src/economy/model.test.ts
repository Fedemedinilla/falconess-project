import { describe, expect, it } from "vitest";
import { paramsFrom, profilesFrom } from "./econ-sim.js";
import {
  type EconParams,
  gini,
  PROFILES,
  type Profile,
  pearson,
  percentile,
  runPopulation,
  simulateAgent,
} from "./model.js";

const params = (minutes = 20, extra: Record<string, string> = {}): EconParams =>
  paramsFrom(extra, minutes);
const profile = (id: string): Profile => {
  const p = PROFILES.find((x) => x.id === id);
  if (!p) throw new Error(id);
  return p;
};

describe("the economy simulator's model (E0)", () => {
  it("is deterministic: the same seed gives the same player, another seed another", () => {
    const p = params();
    const a = simulateAgent(p, profile("delfin"), "det-1");
    expect(simulateAgent(p, profile("delfin"), "det-1")).toEqual(a);
    expect(simulateAgent(p, profile("delfin"), "det-2")).not.toEqual(a);
    expect(runPopulation(p, PROFILES, 3, "pop")).toEqual(runPopulation(p, PROFILES, 3, "pop"));
  });

  it("reads the pool's rarities from the content (ADR-0026 §1): every Falconess is the top", () => {
    const p = params();
    expect(p.rarityOf("eleonora")).toBe("SSR");
    expect(p.rarityOf("peregrina")).toBe("SSR");
  });

  it("conserves the feathers: earned − spent = balance, for every profile and length", () => {
    for (const minutes of [10, 40])
      for (const prof of PROFILES)
        for (let i = 0; i < 5; i++) {
          const r = simulateAgent(params(minutes), prof, `cons-${i}`);
          expect(r.earnedSeasons + r.earnedDismantle - r.spent, prof.id).toBe(r.balance);
          expect(r.balance).toBeGreaterThanOrEqual(0);
          expect(r.spent).toBe(r.pulls * params(minutes).economy.pullCost);
        }
  });

  it("never lets the energy go negative, and never plays more than time or energy allow", () => {
    const p = params(10);
    for (const prof of PROFILES) {
      const r = simulateAgent(p, prof, "energy");
      expect(r.minEnergy, prof.id).toBeGreaterThanOrEqual(0);
      expect(r.seasons).toBeLessThanOrEqual(
        Math.floor(prof.playMinutesPerDay / p.seasonMinutes) * p.days,
      );
      // energy: the full bar, 144 points a day of regeneration, and the bottles drunk
      const points = p.energy.max + (p.days * 1440) / p.energy.regenMinutes;
      const bottles = r.bottlesEarned + r.bottlesBought;
      expect(r.seasons * p.energy.seasonCost).toBeLessThanOrEqual(
        points + bottles * p.energy.bottlePoints,
      );
    }
  });

  it("buys bottles only up to the daily cap, and a free player none", () => {
    const p = params(10, { "bought-bottles": "1" });
    expect(simulateAgent(p, profile("ballena"), "cap").bottlesBought).toBeLessThanOrEqual(p.days);
    expect(simulateAgent(p, profile("gratis-activo"), "cap").bottlesBought).toBe(0);
  });

  it("keeps at most `boxSlots` boxes and dismantles the rest", () => {
    const p = params(10);
    const r = simulateAgent(p, profile("bot"), "slots");
    expect(r.kept).toHaveLength(p.economy.account.boxSlots);
    expect(r.dismantled).toBe(r.boxes - p.economy.account.boxSlots);
  });

  it("carries half the spark to the next banner, rounded down (ADR-0022 §2, ADR-0026 §7)", () => {
    const p = params(20, { days: "180" });
    const carried = new Set<string>();
    for (const prof of PROFILES)
      for (const seed of ["carry-1", "carry-2"]) {
        const r = simulateAgent(p, prof, seed);
        expect(r.sparkStart[0]).toBe(0);
        for (let b = 0; b + 1 < r.sparkStart.length; b++) {
          expect(r.sparkStart[b + 1]).toBe(Math.floor((r.sparkEnd[b] ?? 0) / 2));
          if ((r.sparkEnd[b] ?? 0) >= 2) carried.add(prof.id);
        }
        // the carried points are the ones she pulls with: every pull adds one, every exchange
        // takes the pity, and nothing else moves the spark inside a banner
        const moved = r.sparkEnd.reduce((a, end, b) => a + end - (r.sparkStart[b] ?? 0), 0);
        expect(moved).toBe(r.pulls - p.pool.pity * r.sparkExchanges);
      }
    // not vacuous: banners with points to carry, in more than one profile
    expect(carried.size).toBeGreaterThanOrEqual(2);
  });

  it("a player who pulls until the featured stops pulling once she has it", () => {
    const r = simulateAgent(
      params(20, { featured: "peregrina" }),
      profile("gratis-activo"),
      "stop",
    );
    expect(r.featuredDay.every((d) => d !== null)).toBe(true);
    expect(r.pulls).toBeLessThanOrEqual(2 * params().pool.pity);
  });
});

describe("the even launch banner (ADR-0026 §7, §8)", () => {
  const even = (extra: Record<string, string> = {}) =>
    params(10, { featured: "none", days: "168", ...extra });

  it("--pulls makes every profile pull that way", () => {
    expect(profilesFrom({}).map((p) => p.pulls)).toContain("until-featured");
    expect(profilesFrom({ pulls: "all" }).every((p) => p.pulls === "all")).toBe(true);
    expect(() => profilesFrom({ pulls: "some" })).toThrow();
  });

  it("reads the pool's own featured by default: none on the launch banner", () => {
    expect(params().pool.featured).toEqual([]);
    expect(params(20, { featured: "eleonora" }).pool.featured).toEqual(["eleonora"]);
  });

  it("every player starts with one starter, and her copies add up to her pulls and exchanges", () => {
    const p = even();
    for (const prof of PROFILES)
      for (const seed of ["own-1", "own-2", "own-3"]) {
        const r = simulateAgent(p, prof, seed);
        expect(p.starters).toContain(r.starter);
        expect(p.pool.items).toContain(r.favorite);
        expect(r.copies[r.starter]).toBeGreaterThanOrEqual(1);
        const total = Object.values(r.copies).reduce((a, b) => a + b, 0);
        expect(total, prof.id).toBe(1 + r.pulls + r.sparkExchanges);
      }
  });

  it("a collector stops once she owns all five and never trades a full spark for a copy", () => {
    let completed = 0;
    for (const seed of ["col-1", "col-2", "col-3", "col-4"]) {
      const r = simulateAgent(even(), profile("gratis-activo"), seed);
      if (r.completeDay === null) {
        expect(Object.values(r.copies).some((c) => c === 0)).toBe(true);
        continue;
      }
      completed += 1;
      expect(Object.values(r.copies).every((c) => c >= 1)).toBe(true);
      // she stops at the pull that completes her five: a longer run pulls no more
      const again = simulateAgent(even({ days: "336" }), profile("gratis-activo"), seed);
      expect(again.pulls).toBe(r.pulls);
    }
    expect(completed).toBeGreaterThan(0);
  });

  it("a level's day is the day her favorite has that many extra copies, in order", () => {
    const p = even({ "extra-copies": "1,3,5" });
    let reached = 0;
    for (const seed of ["lv-1", "lv-2", "lv-3"]) {
      const r = simulateAgent(p, profile("ballena"), seed);
      const extra = (r.copies[r.favorite] ?? 0) - 1;
      p.extraCopies.forEach((need, i) => {
        expect(r.levelDay[i] !== null, `${seed} N${i + 2}`).toBe(extra >= need);
        if (r.levelDay[i] !== null) reached += 1;
      });
      for (let i = 1; i < r.levelDay.length; i++)
        if (r.levelDay[i] !== null)
          expect(r.levelDay[i] as number).toBeGreaterThanOrEqual(r.levelDay[i - 1] as number);
    }
    expect(reached).toBeGreaterThan(0);
  });
});

describe("the report's statistics", () => {
  it("percentile counts null (never) above every day", () => {
    expect(percentile([3, 1, 2, null], 500)).toBe(2);
    expect(percentile([3, 1, 2, null], 900)).toBeNull();
    expect(percentile([], 500)).toBeNull();
  });

  it("gini: 0 for equal shares, (n−1)/n when one has everything, weights as copies", () => {
    expect(gini([5, 5, 5], [1, 1, 1])).toBe(0);
    expect(gini([0, 0, 0, 12], [1, 1, 1, 1])).toBeCloseTo(0.75);
    expect(gini([0, 12], [3, 1])).toBeCloseTo(gini([0, 0, 0, 12], [1, 1, 1, 1]));
  });

  it("pearson: ±1 on a line, 0 without variation", () => {
    expect(pearson([1, 2, 3], [2, 4, 6])).toBeCloseTo(1);
    expect(pearson([1, 2, 3], [3, 2, 1])).toBeCloseTo(-1);
    expect(pearson([1, 1, 1], [1, 2, 3])).toBe(0);
  });
});
