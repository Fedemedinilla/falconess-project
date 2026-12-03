import { loadSeasonContent } from "@falconess/content";
import { AccountState, type BlackBox } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import {
  addSrSeason,
  dismantleValue,
  grantPulls,
  NEW_ACCOUNT,
  paySeason,
  srLevel,
  ssrCosmeticLevel,
} from "./account.js";

const econ = (() => {
  const a = loadSeasonContent("v3").economy?.account;
  if (!a) throw new Error("the economy has no account section");
  return a;
})();
const season = (id: string, grade: "B" | "S" | "SS" = "B", falconessId = "peregrina") => ({
  id,
  falconessId,
  grade,
  feathers: 1200,
});

describe("paying a finished season into the account (ADR-0021)", () => {
  it("adds its feathers and the day's bottle", () => {
    const r = paySeason(econ, NEW_ACCOUNT, season("s1"), "2026-12-02");
    expect(r.paid).toBe(true);
    expect(r.account.feathers).toBe(1200);
    expect(r.bottles).toBe(econ.bottles.daily);
    expect(AccountState.parse(r.account)).toEqual(r.account);
  });

  it("keeps the gacha's fields: starter, copies, SR seasons and spark (ADR-0022)", () => {
    const before: AccountState = {
      ...NEW_ACCOUNT,
      starter: "cernicala",
      owned: { cernicala: 2, eleonora: 1 },
      srSeasons: { eleonora: 3 },
      spark: { pool: "falconess-standard", points: 40 },
    };
    const { account } = paySeason(econ, before, season("s1"), "2026-12-02");
    expect(account).toMatchObject({
      starter: "cernicala",
      owned: { cernicala: 2, eleonora: 1 },
      srSeasons: { eleonora: 3 },
      spark: { pool: "falconess-standard", points: 40 },
    });
  });

  it("pays a season once: the same id again changes nothing", () => {
    const once = paySeason(econ, NEW_ACCOUNT, season("s1"), "2026-12-02");
    const twice = paySeason(econ, once.account, season("s1"), "2026-12-03");
    expect(twice).toEqual({ account: once.account, bottles: 0, paid: false });
  });

  it("gives the daily bottle for the first season of each day only", () => {
    const a = paySeason(econ, NEW_ACCOUNT, season("s1"), "2026-12-02");
    const b = paySeason(econ, a.account, season("s2"), "2026-12-02");
    const c = paySeason(econ, b.account, season("s3"), "2026-12-03");
    expect([a.bottles, b.bottles, c.bottles]).toEqual([1, 0, 1]);
    expect(c.account.feathers).toBe(3600);
  });

  it("gives the first-grade bottle once per principal, from her first S", () => {
    const a = paySeason(econ, NEW_ACCOUNT, season("s1", "S"), "2026-12-02");
    expect(a.bottles).toBe(econ.bottles.daily + econ.bottles.firstGradeBottles);
    const b = paySeason(econ, a.account, season("s2", "SS"), "2026-12-02");
    expect(b.bottles).toBe(0);
    const c = paySeason(econ, b.account, season("s3", "SS", "caracara"), "2026-12-02");
    expect(c.bottles).toBe(econ.bottles.firstGradeBottles);
    expect(c.account.firstGrade).toEqual(["peregrina", "caracara"]);
  });

  it("remembers at most 50 paid seasons", () => {
    let acc = NEW_ACCOUNT;
    for (let i = 0; i < 60; i++) acc = paySeason(econ, acc, season(`s${i}`), "2026-12-02").account;
    expect(acc.credited).toHaveLength(50);
    expect(acc.credited[0]).toBe("s59");
  });
});

describe("dismantling a box (ADR-0021)", () => {
  const box = (grade: BlackBox["grade"], charges?: number) =>
    ({ grade, ...(charges === undefined ? {} : { charges }) }) as BlackBox;

  it("gives its grade's rate for each charge left", () => {
    expect(dismantleValue(econ, box("B", 2))).toBe(2 * econ.dismantlePerCharge.B);
    expect(dismantleValue(econ, box("B", 1))).toBe(econ.dismantlePerCharge.B);
    expect(dismantleValue(econ, box("B", 0))).toBe(0);
  });

  it("counts a box from before charges as new", () => {
    expect(dismantleValue(econ, box("A"))).toBe(2 * econ.dismantlePerCharge.A);
  });

  it("pays more for a better box", () => {
    const grades = ["C", "B", "A", "S", "SS"] as const;
    const v = grades.map((g) => dismantleValue(econ, box(g, 2)));
    expect([...v].sort((x, y) => x - y)).toEqual(v);
  });
});

describe("copies and levels (ADR-0022 §4)", () => {
  const levels = (() => {
    if (!econ.levels) throw new Error("the account section has no levels");
    return econ.levels;
  })();
  const own = (owned: Record<string, number>, srSeasons: Record<string, number> = {}) => ({
    ...NEW_ACCOUNT,
    owned,
    srSeasons,
  });

  it("grantPulls adds one copy per Falconess pulled, and skips a pull with nothing", () => {
    const a = grantPulls(own({ eleonora: 1 }), [
      { itemId: "eleonora" },
      { itemId: "peregrina" },
      {},
      { itemId: "eleonora" },
    ]);
    expect(a.owned).toEqual({ eleonora: 3, peregrina: 1 });
    expect(AccountState.parse(a)).toEqual(a);
    expect(grantPulls(NEW_ACCOUNT, []).owned).toEqual({});
  });

  it("an SR's level counts her extra copies plus her completed seasons: 0/2/5/10/20", () => {
    const at = (copies: number, seasons: number) =>
      srLevel(levels, own(copies > 0 ? { mixta: copies } : {}, { mixta: seasons }), "mixta");
    expect(at(0, 0)).toBe(1);
    expect(at(1, 0)).toBe(1);
    expect(at(2, 0)).toBe(1); // one extra copy: 1 point
    expect(at(3, 0)).toBe(2); // two extra: 2 points
    expect(at(1, 2)).toBe(2); // two seasons count as two copies
    expect(at(3, 3)).toBe(3); // 5 points
    expect(at(6, 4)).toBe(3); // 9 points
    expect(at(6, 5)).toBe(4); // 10 points
    expect(at(11, 9)).toBe(4); // 19 points
    expect(at(12, 9)).toBe(5); // 20 points
    expect(at(40, 40)).toBe(5); // the top is 5
  });

  it("an SSR's cosmetic level: 2, 3 and 4 with 1, 3 and 5 extra copies; 0 when not owned", () => {
    const lv = (copies: number) =>
      ssrCosmeticLevel(levels, own(copies > 0 ? { caracara: copies } : {}), "caracara");
    expect([0, 1, 2, 3, 4, 5, 6, 7, 20].map(lv)).toEqual([0, 1, 2, 2, 3, 3, 4, 4, 4]);
  });

  it("only a completed season (week 48) adds to an SR's seasons", () => {
    const a = addSrSeason(NEW_ACCOUNT, "mixta", true);
    expect(a.srSeasons).toEqual({ mixta: 1 });
    expect(addSrSeason(a, "mixta", false)).toBe(a);
    expect(addSrSeason(a, "mixta", true).srSeasons).toEqual({ mixta: 2 });
  });
});
