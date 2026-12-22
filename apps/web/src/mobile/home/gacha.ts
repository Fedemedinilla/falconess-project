import type { AccountState, GachaPool } from "@falconess/schema";
import { type RarityOf, topRarity } from "@falconess/sim";

/** An item's chance in one pull, in percent, as the pool publishes it (`rollGacha`'s rules). */
export type GachaOdds = { readonly id: string; readonly percent: number };

/**
 * Each item's chance in one pull (etapa 3, paso 6), shown before pulling: its rarity's rate, split
 * evenly among that rarity's items; at the top rarity the featured take `featuredSharePm` of it and
 * the rest share the remainder, as `rollGacha` draws. The odds of an even banner are equal.
 */
export function gachaOdds(pool: GachaPool, rarityOf: RarityOf): GachaOdds[] {
  const top = topRarity(pool);
  const rarity = (id: string) => rarityOf(id) ?? top;
  const featured = pool.featured;
  const topRest = pool.items.filter((id) => rarity(id) === top && !featured.includes(id));
  // with no other item at the top rarity the featured take all of it, whatever the share says
  const share =
    featured.length === 0 ? 0 : topRest.length === 0 ? 1000 : (pool.featuredSharePm ?? 0);
  return pool.items.map((id) => {
    const r = rarity(id);
    const rate = (pool.rates[r] ?? 0) / 10;
    if (r === top && featured.includes(id))
      return { id, percent: (rate * share) / 1000 / featured.length };
    if (r === top && topRest.length > 0)
      return { id, percent: (rate * (1000 - share)) / 1000 / topRest.length };
    const same = pool.items.filter((i) => rarity(i) === r).length;
    return { id, percent: rate / same };
  });
}

/** The account with its gacha seed, drawn once (the sim has no randomness of its own). */
export function withSeed(
  account: AccountState,
  bytes: () => Uint8Array = randomBytes,
): AccountState {
  if (account.seed !== undefined) return account;
  const seed = [...bytes()].map((b) => b.toString(16).padStart(2, "0")).join("");
  return { ...account, seed };
}

function randomBytes(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(8));
}

/** Which pulls of a roll are a Falconess the account did not have before (the first of each). */
export function newOnes(before: AccountState, ids: readonly (string | undefined)[]): boolean[] {
  const seen = new Set<string>();
  return ids.map((id) => {
    if (id === undefined || (before.owned[id] ?? 0) > 0 || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}
