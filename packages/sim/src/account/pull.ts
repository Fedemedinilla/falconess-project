import type { AccountState, GachaPool } from "@falconess/schema";
import {
  carrySpark,
  type GachaPull,
  type RarityOf,
  rollGacha,
  sparkExchange,
} from "../gacha/roll.js";
import { grantPulls } from "./account.js";

/** What a pull or a spark exchange did: the account after it and what it gave. */
export type AccountPull = {
  readonly account: AccountState;
  readonly results: readonly GachaPull[];
};

/** The account's spark points on `pool`: its own, or half of another banner's (ADR-0022 §2). */
function sparkOn(account: AccountState, pool: GachaPool): number {
  const s = account.spark;
  if (s === undefined) return 0;
  return s.pool === pool.id ? s.points : carrySpark(s.points);
}

/**
 * `count` pulls of `pool` paid from the account's feathers (etapa 3, paso 6): they draw from
 * `${seed}/${pulls}` (the account's seed and the pulls it made before), so a server can repeat
 * every one; each gives a copy (`grantPulls`) and a spark point. Undefined when `count` is not a
 * positive integer or the feathers do not reach `count × pullCost`. The seed is drawn by the
 * client (the sim has no randomness of its own): an account without one cannot pull.
 */
export function pullFor(
  account: AccountState,
  pool: GachaPool,
  pullCost: number,
  rarityOf: RarityOf,
  count: number,
): AccountPull | undefined {
  if (account.seed === undefined) throw new Error("pullFor: the account has no gacha seed");
  if (!Number.isInteger(count) || count < 1) return undefined;
  const cost = count * pullCost;
  if (account.feathers < cost) return undefined;
  const pulls = account.pulls ?? 0;
  const roll = rollGacha(pool, rarityOf, `${account.seed}/${pulls}`, count, sparkOn(account, pool));
  const next: AccountState = {
    ...grantPulls(account, roll.results),
    feathers: account.feathers - cost,
    pulls: pulls + count,
    spark: { pool: pool.id, points: roll.spark },
  };
  return { account: next, results: roll.results };
}

/**
 * The spark exchanged on `pool` for `itemId` (`sparkExchange`): the item's copy and the points
 * left. Undefined when the account's points on this banner do not reach the price or the item is
 * not on offer; points of another banner do not count until a pull brings their half here.
 */
export function sparkFor(
  account: AccountState,
  pool: GachaPool,
  itemId: string,
  rarityOf: RarityOf,
): AccountPull | undefined {
  if (account.spark?.pool !== pool.id) return undefined;
  const ex = sparkExchange(pool, account.spark.points, itemId, rarityOf);
  if (ex === undefined) return undefined;
  const result: GachaPull = {
    rarity: "SSR",
    itemId: ex.itemId,
    featured: pool.featured.includes(ex.itemId),
  };
  return {
    account: { ...grantPulls(account, [result]), spark: { pool: pool.id, points: ex.spark } },
    results: [result],
  };
}
