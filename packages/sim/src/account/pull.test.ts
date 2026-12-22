import { loadSeasonContent } from "@falconess/content";
import { AccountState, type GachaPool } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { rarityOfContent, rollGacha } from "../gacha/roll.js";
import { NEW_ACCOUNT } from "./account.js";
import { pullFor, sparkFor } from "./pull.js";

const content = loadSeasonContent("v5");
const rarityOf = rarityOfContent(content);
const found = content.economy?.pools.find((p) => p.id === "falconess-standard");
if (!found) throw new Error("no falconess-standard pool");
const pool: GachaPool = found;
const COST = 1800;
const rich = (feathers: number): AccountState => ({
  ...NEW_ACCOUNT,
  feathers,
  seed: "seed-1",
  starter: "peregrina",
  owned: { peregrina: 1 },
});

describe("pulling from the account (etapa 3, paso 6)", () => {
  it("pays the price, counts the pulls, grants copies and adds spark points", () => {
    const r = pullFor(rich(COST * 10 + 5), pool, COST, rarityOf, 10);
    if (!r) throw new Error("ten pulls are affordable");
    expect(r.results).toHaveLength(10);
    expect(r.account.feathers).toBe(5);
    expect(r.account.pulls).toBe(10);
    expect(r.account.spark).toEqual({ pool: pool.id, points: 10 });
    const copies = Object.values(r.account.owned).reduce((a, b) => a + b, 0);
    expect(copies).toBe(11);
    expect(AccountState.parse(r.account)).toEqual(r.account);
  });

  it("draws from the seed and the pull count, so the same history gives the same pulls", () => {
    const first = pullFor(rich(COST * 2), pool, COST, rarityOf, 1);
    if (!first) throw new Error("affordable");
    const second = pullFor(first.account, pool, COST, rarityOf, 1);
    if (!second) throw new Error("affordable");
    expect(first.results).toEqual(rollGacha(pool, rarityOf, "seed-1/0", 1, 0).results);
    expect(second.results).toEqual(rollGacha(pool, rarityOf, "seed-1/1", 1, 1).results);
    expect(pullFor(rich(COST * 2), pool, COST, rarityOf, 1)).toEqual(first);
  });

  it("refuses what the feathers do not reach, a bad count, and an account without a seed", () => {
    expect(pullFor(rich(COST - 1), pool, COST, rarityOf, 1)).toBeUndefined();
    expect(pullFor(rich(COST * 9), pool, COST, rarityOf, 10)).toBeUndefined();
    expect(pullFor(rich(COST), pool, COST, rarityOf, 0)).toBeUndefined();
    expect(pullFor(rich(COST), pool, COST, rarityOf, 1.5)).toBeUndefined();
    expect(() => pullFor({ ...NEW_ACCOUNT, feathers: COST }, pool, COST, rarityOf, 1)).toThrow();
  });

  it("a spark from another banner passes half its points (ADR-0022 §2)", () => {
    const old = { ...rich(COST), spark: { pool: "an-old-banner", points: 21 } };
    const r = pullFor(old, pool, COST, rarityOf, 1);
    expect(r?.account.spark).toEqual({ pool: pool.id, points: 11 });
  });

  it("the spark buys the chosen Falconess and spends its price", () => {
    const full = { ...rich(0), spark: { pool: pool.id, points: pool.pity } };
    const r = sparkFor(full, pool, "eleonora", rarityOf);
    expect(r?.account.owned).toEqual({ peregrina: 1, eleonora: 1 });
    expect(r?.account.spark).toEqual({ pool: pool.id, points: 0 });
    expect(
      sparkFor(
        { ...full, spark: { pool: pool.id, points: pool.pity - 1 } },
        pool,
        "eleonora",
        rarityOf,
      ),
    ).toBeUndefined();
    expect(
      sparkFor(
        { ...full, spark: { pool: "an-old-banner", points: 200 } },
        pool,
        "eleonora",
        rarityOf,
      ),
    ).toBeUndefined();
    expect(sparkFor(full, pool, "lanaria", rarityOf)).toBeUndefined();
  });
});
