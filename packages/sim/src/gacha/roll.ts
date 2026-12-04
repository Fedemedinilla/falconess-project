import { Rng } from "@falconess/rng";
import type { ContentIndex, GachaPool, Rarity } from "@falconess/schema";

/**
 * The gacha, pure (docs/design/economia-roadmap.md, E2): the server can run the same pulls from the
 * same seed. Rates are the pool's published per-mille `rates`, with no soft pity: the only ceiling
 * is the hard spark (`sparkExchange`), so the published table is the whole truth.
 */

/** Rarities from the lowest to the highest. */
const RARITIES: readonly Rarity[] = ["R", "SR", "SSR"];

/**
 * An item's rarity, from the content (a frame's `rarity`). An item it does not know (a Falconess)
 * counts as the pool's top rarity.
 */
export type RarityOf = (itemId: string) => Rarity | undefined;

/**
 * Rarities from the content (ADR-0022 §1): a Falconess's `rarity` (none is SSR, the principals) and
 * a frame's. An id the content does not have is undefined.
 */
export function rarityOfContent(content: Pick<ContentIndex, "falconess" | "frames">): RarityOf {
  return (id) => {
    const f = content.falconess.get(id);
    if (f !== undefined) return f.rarity ?? "SSR";
    return content.frames.get(id)?.rarity;
  };
}

export type GachaPull = {
  readonly rarity: Rarity;
  /**
   * The item it gives. Missing when the pool has no item of that rarity: a non-top pull of the
   * Falconess pool has no prize yet (ADR-0021, an open question for the owner).
   */
  readonly itemId?: string;
  /** It came from the featured share. */
  readonly featured: boolean;
};

export type GachaRoll = {
  readonly results: readonly GachaPull[];
  /** The account's spark points after the pulls: one per pull, up to the pool's price. */
  readonly spark: number;
};

/** The highest rarity the pool can give (a rate above zero). */
export function topRarity(pool: GachaPool): Rarity {
  for (let i = RARITIES.length - 1; i >= 0; i--) {
    const r = RARITIES[i] as Rarity;
    if ((pool.rates[r] ?? 0) > 0) return r;
  }
  throw new Error(`pool ${pool.id} has no rates`);
}

/** The pool's items of `rarity`; an item `rarityOf` does not know counts as the top rarity. */
function itemsOf(pool: GachaPool, rarityOf: RarityOf, rarity: Rarity): string[] {
  const top = topRarity(pool);
  return pool.items.filter((id) => (rarityOf(id) ?? top) === rarity);
}

/**
 * `pulls` pulls of `pool` from their own stream (`${seed}/gacha`), so a roll never moves a season's
 * draws. Each pull draws its rarity by `rates`; a top-rarity pull lands on a featured item with
 * probability `featuredSharePm` (evenly among `featured`), else evenly among the other items of that
 * rarity, so the featured share is exactly the published one. Each pull adds one spark point, and
 * the points cap at the spark's price (`pool.pity`, ADR-0022 §2): with the spark full, pulls add none
 * until it is exchanged.
 */
export function rollGacha(
  pool: GachaPool,
  rarityOf: RarityOf,
  seed: string,
  pulls: number,
  spark: number,
): GachaRoll {
  if (!Number.isInteger(pulls) || pulls < 0) throw new Error(`rollGacha: bad pulls ${pulls}`);
  const rng = new Rng(`${seed}/gacha`);
  const weights = RARITIES.map((r) => pool.rates[r] ?? 0);
  const top = topRarity(pool);
  const byRarity = new Map(RARITIES.map((r) => [r, itemsOf(pool, rarityOf, r)]));
  const featured = pool.featured;
  const share = featured.length > 0 ? (pool.featuredSharePm ?? 0) : 0;
  const topRest = (byRarity.get(top) ?? []).filter((id) => !featured.includes(id));
  const results: GachaPull[] = [];
  for (let i = 0; i < pulls; i++) {
    const rarity = RARITIES[rng.pickWeighted("gacha", weights)] as Rarity;
    if (rarity === top && rng.chancePermille("gacha", share)) {
      const itemId = featured[rng.nextInt("gacha", featured.length)] as string;
      results.push({ rarity, itemId, featured: true });
      continue;
    }
    const all = byRarity.get(rarity) ?? [];
    const from = rarity === top && topRest.length > 0 ? topRest : all;
    const itemId = from.length > 0 ? from[rng.nextInt("gacha", from.length)] : undefined;
    results.push(
      itemId === undefined ? { rarity, featured: false } : { rarity, itemId, featured: false },
    );
  }
  return { results, spark: Math.max(spark, Math.min(pool.pity, spark + pulls)) };
}

/**
 * The hard spark (Umamusume's): `pool.pity` spark points buy any top-rarity item of the pool, the
 * featured or any other (ADR-0022 §2); without a choice, the first featured, else the first of the
 * top rarity. `pity` keeps its name; here it is the spark's price in points, not a pull counter that
 * raises rates. Undefined when the points do not reach it or the item is not on offer.
 */
export function sparkExchange(
  pool: GachaPool,
  spark: number,
  itemId?: string,
  rarityOf: RarityOf = () => undefined,
): { readonly itemId: string; readonly spark: number } | undefined {
  if (spark < pool.pity) return undefined;
  const top = topRarity(pool);
  const offer = [
    ...pool.featured,
    ...itemsOf(pool, rarityOf, top).filter((id) => !pool.featured.includes(id)),
  ];
  const chosen = itemId ?? offer[0];
  if (chosen === undefined || !offer.includes(chosen)) return undefined;
  return { itemId: chosen, spark: spark - pool.pity };
}

/**
 * The spark points that pass to the next banner (ADR-0022 §2): half, rounded down. The rest are
 * lost when the banner ends.
 */
export function carrySpark(points: number): number {
  return Math.floor(Math.max(0, points) / 2);
}
