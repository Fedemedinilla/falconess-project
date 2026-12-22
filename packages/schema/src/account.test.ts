import { describe, expect, it } from "vitest";
import { AccountState } from "./account.js";
import { AccountEconomy } from "./gacha.js";

/** An account saved before the gacha fields (ADR-0022): it has to load as it was, plus defaults. */
const OLD = { v: 1, feathers: 340, credited: ["box-1"], dailyDay: "2026-12-01", firstGrade: [] };

describe("AccountState: the gacha's fields are additive (ADR-0022)", () => {
  it("an account saved before them loads, with nothing owned and no spark", () => {
    const a = AccountState.parse(OLD);
    expect(a).toEqual({ ...OLD, owned: {} });
    expect(a.starter).toBeUndefined();
    expect(a.spark).toBeUndefined();
    expect(a.seed).toBeUndefined();
    expect(a.pulls).toBeUndefined();
  });

  it("keeps the starter, the copies and the banner's spark", () => {
    const full = {
      ...OLD,
      starter: "cernicala",
      owned: { cernicala: 1, eleonora: 4 },
      spark: { pool: "falconess-standard", points: 75 },
      seed: "a1b2c3d4e5f6",
      pulls: 12,
    };
    expect(AccountState.parse(full)).toEqual(full);
  });

  it("rejects a copy count below one and a spark above any price", () => {
    const bad = [
      { ...OLD, owned: { eleonora: 0 } },
      { ...OLD, spark: { pool: "falconess-standard", points: -1 } },
      { ...OLD, spark: { pool: "falconess-standard", points: 201 } },
      { ...OLD, starter: "Not A Slug" },
      { ...OLD, seed: "" },
      { ...OLD, pulls: -1 },
      { ...OLD, pulls: 1.5 },
    ];
    for (const b of bad) expect(AccountState.safeParse(b).success, JSON.stringify(b)).toBe(false);
  });
});

describe("AccountState without SR seasons (ADR-0026)", () => {
  it("has no `srSeasons`: the browser's reader drops it from accounts saved before", () => {
    expect(AccountState.safeParse({ ...OLD, srSeasons: { eleonora: 2 } }).success).toBe(false);
  });
});

describe("AccountEconomy (ADR-0026)", () => {
  const base = {
    dismantlePerCharge: { G: 0, F: 1, E: 3, D: 5, C: 6, B: 8, A: 10, S: 11, SS: 13 },
    boxSlots: 20,
    bottles: { daily: 1, firstGrade: "S", firstGradeBottles: 1 },
  };
  it("takes the cosmetic thresholds alone: no SR points, no SR growth", () => {
    const levels = { ssrExtraCopies: [1, 3, 5] };
    expect(AccountEconomy.parse({ ...base, levels }).levels).toEqual(levels);
    for (const extra of [{ srPoints: [0, 2, 5, 10, 20] }, { srGrowthPm: [0, 8, 15, 23, 30] }])
      expect(
        AccountEconomy.safeParse({ ...base, levels: { ...levels, ...extra } }).success,
        JSON.stringify(extra),
      ).toBe(false);
  });

  it("rejects cosmetic thresholds that do not rise or start below one", () => {
    for (const ssrExtraCopies of [
      [3, 1, 5],
      [0, 3, 5],
    ])
      expect(AccountEconomy.safeParse({ ...base, levels: { ssrExtraCopies } }).success).toBe(false);
  });

  it("takes the starters: one to five different Falconess (ADR-0026 §8)", () => {
    const starters = ["peregrina", "cernicala", "caracara"];
    expect(AccountEconomy.parse({ ...base, starters }).starters).toEqual(starters);
    for (const bad of [[], ["peregrina", "peregrina"], ["Not A Slug"]])
      expect(
        AccountEconomy.safeParse({ ...base, starters: bad }).success,
        JSON.stringify(bad),
      ).toBe(false);
  });
});
