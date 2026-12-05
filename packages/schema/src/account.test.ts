import { describe, expect, it } from "vitest";
import { AccountState } from "./account.js";
import { AccountEconomy } from "./gacha.js";

/** An account saved before the gacha fields (ADR-0022): it has to load as it was, plus defaults. */
const OLD = { v: 1, feathers: 340, credited: ["box-1"], dailyDay: "2026-12-01", firstGrade: [] };

describe("AccountState: the gacha's fields are additive (ADR-0022)", () => {
  it("an account saved before them loads, with nothing owned and no spark", () => {
    const a = AccountState.parse(OLD);
    expect(a).toEqual({ ...OLD, owned: {}, srSeasons: {} });
    expect(a.starter).toBeUndefined();
    expect(a.spark).toBeUndefined();
  });

  it("keeps the starter, the copies, the SR seasons and the banner's spark", () => {
    const full = {
      ...OLD,
      starter: "cernicala",
      owned: { cernicala: 1, eleonora: 4 },
      srSeasons: { eleonora: 2 },
      spark: { pool: "falconess-standard", points: 75 },
    };
    expect(AccountState.parse(full)).toEqual(full);
  });

  it("rejects a copy count below one, a negative season count and a spark above any price", () => {
    const bad = [
      { ...OLD, owned: { eleonora: 0 } },
      { ...OLD, srSeasons: { eleonora: -1 } },
      { ...OLD, spark: { pool: "falconess-standard", points: -1 } },
      { ...OLD, spark: { pool: "falconess-standard", points: 201 } },
      { ...OLD, starter: "Not A Slug" },
    ];
    for (const b of bad) expect(AccountState.safeParse(b).success, JSON.stringify(b)).toBe(false);
  });
});

describe("AccountEconomy.levels (ADR-0022 §4)", () => {
  const base = {
    dismantlePerCharge: { G: 0, F: 1, E: 3, D: 5, C: 6, B: 8, A: 10, S: 11, SS: 13 },
    boxSlots: 20,
    bottles: { daily: 1, firstGrade: "S", firstGradeBottles: 1 },
  };
  it("is optional, and takes rising thresholds that start at zero", () => {
    expect(AccountEconomy.safeParse(base).success).toBe(true);
    const levels = { srPoints: [0, 2, 5, 10, 20], ssrExtraCopies: [1, 3, 5] };
    expect(AccountEconomy.parse({ ...base, levels }).levels).toEqual(levels);
  });

  it("rejects thresholds that do not rise or an SR table that does not start at zero", () => {
    for (const levels of [
      { srPoints: [1, 2, 5, 10, 20], ssrExtraCopies: [1, 3, 5] },
      { srPoints: [0, 5, 5, 10, 20], ssrExtraCopies: [1, 3, 5] },
      { srPoints: [0, 2, 5, 10, 20], ssrExtraCopies: [3, 1, 5] },
      { srPoints: [0, 2, 5, 10, 20], ssrExtraCopies: [0, 3, 5] },
    ])
      expect(AccountEconomy.safeParse({ ...base, levels }).success, JSON.stringify(levels)).toBe(
        false,
      );
  });
});

describe("AccountLevels.srGrowthPm (docs/formulas.md, «Nivel de una SR»)", () => {
  const base = {
    dismantlePerCharge: { G: 0, F: 1, E: 3, D: 5, C: 6, B: 8, A: 10, S: 11, SS: 13 },
    boxSlots: 20,
    bottles: { daily: 1, firstGrade: "S", firstGradeBottles: 1 },
  };
  const srPoints = [0, 2, 5, 10, 20];
  const ssrExtraCopies = [1, 3, 5];
  it("takes one entry per SR level that starts at 0 and never falls", () => {
    for (const srGrowthPm of [
      [0, 10, 20, 30, 40],
      [0, 0, 10, 10, 40],
    ])
      expect(
        AccountEconomy.safeParse({ ...base, levels: { srPoints, ssrExtraCopies, srGrowthPm } })
          .success,
      ).toBe(true);
  });

  it("rejects a table that starts above 0, falls, or has another length than srPoints", () => {
    for (const srGrowthPm of [
      [5, 10, 20, 30, 40],
      [0, 20, 10, 30, 40],
      [0, 10, 20, 30],
      [0, 10, 20, 30, 40, 50],
    ])
      expect(
        AccountEconomy.safeParse({ ...base, levels: { srPoints, ssrExtraCopies, srGrowthPm } })
          .success,
        JSON.stringify(srGrowthPm),
      ).toBe(false);
  });
});
