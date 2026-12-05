import { loadSeasonContent } from "@falconess/content";
import { GachaPool, type Rarity } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { carrySpark, rarityOfContent, rollGacha, sparkExchange, topRarity } from "./roll.js";

const content = loadSeasonContent("v3");
const frameRarity = (id: string): Rarity | undefined => content.frames.get(id)?.rarity;
const poolOf = (id: string): GachaPool => {
  const p = content.economy?.pools.find((x) => x.id === id);
  if (!p) throw new Error(`no pool ${id}`);
  return p;
};
/** A banner like ADR-0021 asks for: 1 % top rarity, half of it on the featured. */
const banner = GachaPool.parse({
  id: "test-banner",
  version: 1,
  kind: "falconess",
  rates: { SSR: 10, SR: 90, R: 900 },
  pity: 150,
  items: ["peregrina", "cernicala", "caracara"],
  featured: ["peregrina"],
  featuredSharePm: 500,
});
const noRarity = (): Rarity | undefined => undefined;

/** Wilson score interval at 99.9 % (z = 3.2905) for k successes in n trials. */
function wilson(k: number, n: number): [number, number] {
  const z = 3.2905;
  const p = k / n;
  const d = 1 + (z * z) / n;
  const c = (p + (z * z) / (2 * n)) / d;
  const h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [c - h, c + h];
}
const inside = (k: number, n: number, pm: number) => {
  // a rate of zero or one is exact: Wilson's bounds at k = 0 or n miss it by a rounding error
  if (pm === 0) return k === 0;
  if (pm === 1000) return k === n;
  const [lo, hi] = wilson(k, n);
  return lo <= pm / 1000 && pm / 1000 <= hi;
};

describe("rollGacha (E2)", () => {
  it("100 000 pulls land inside the 99.9 % interval of every published rate and featured share", () => {
    const n = 100_000;
    const cases: [GachaPool, (id: string) => Rarity | undefined][] = [
      [banner, noRarity],
      [poolOf("falconess-standard"), rarityOfContent(content)],
      [poolOf("frames-standard"), frameRarity],
    ];
    for (const [pool, rarityOf] of cases) {
      const { results } = rollGacha(pool, rarityOf, "rates-42", n, 0);
      expect(results).toHaveLength(n);
      for (const [rarity, pm] of Object.entries(pool.rates)) {
        const k = results.filter((r) => r.rarity === rarity).length;
        expect(inside(k, n, pm), `${pool.id} ${rarity}: ${k}/${n} vs ${pm}‰`).toBe(true);
      }
      const top = results.filter((r) => r.rarity === topRarity(pool));
      const featured = top.filter((r) => r.featured);
      if (pool.featured.length > 0 && pool.featuredSharePm !== undefined) {
        const share = pool.featuredSharePm;
        expect(inside(featured.length, top.length, share), `${pool.id} featured`).toBe(true);
        expect(featured.every((r) => r.itemId === "peregrina")).toBe(true);
        expect(top.filter((r) => !r.featured).every((r) => r.itemId !== "peregrina")).toBe(true);
      } else expect(featured).toHaveLength(0);
    }
  });

  it("each rarity spreads evenly over its items", () => {
    const pool = poolOf("falconess-standard");
    const rarity = rarityOfContent(content);
    const { results } = rollGacha(pool, rarity, "even-7", 100_000, 0);
    for (const r of ["SSR"] as const) {
      const ids = pool.items.filter((id) => rarity(id) === r);
      const of = results.filter((x) => x.rarity === r);
      for (const id of ids) {
        const k = of.filter((x) => x.itemId === id).length;
        expect(inside(k, of.length, 1000 / ids.length), `${id} ${k}`).toBe(true);
      }
    }
  });

  it("an item only comes with its own rarity; a rarity the pool has no item for gives none", () => {
    const { results } = rollGacha(poolOf("frames-standard"), frameRarity, "frames-1", 5000, 0);
    for (const r of results)
      if (r.itemId === undefined) expect(r.rarity).toBe("R");
      else expect(frameRarity(r.itemId)).toBe(r.rarity);
    // the falconess pool (ADR-0026 §7): every pull brings a Falconess, all of one rarity
    const rarity = rarityOfContent(content);
    const f = rollGacha(poolOf("falconess-standard"), rarity, "f-1", 2000, 0).results;
    for (const r of f) {
      expect(r.itemId).toBeDefined();
      expect(r.itemId && rarity(r.itemId)).toBe("SSR");
    }
  });

  it("the same seed gives the same pulls; another seed, others", () => {
    const a = rollGacha(banner, noRarity, "seed-a", 500, 3);
    expect(rollGacha(banner, noRarity, "seed-a", 500, 3)).toEqual(a);
    expect(rollGacha(banner, noRarity, "seed-b", 500, 3).results).not.toEqual(a.results);
  });

  it("the spark points cap at the pool's price: with the spark full, pulls add none (ADR-0022 §2)", () => {
    expect(rollGacha(banner, noRarity, "s", 10, 145).spark).toBe(150);
    expect(rollGacha(banner, noRarity, "s", 1, 150).spark).toBe(150);
    expect(rollGacha(banner, noRarity, "s", 300, 0).spark).toBe(banner.pity);
  });

  it("each pull adds one spark point, and nothing else does", () => {
    expect(rollGacha(banner, noRarity, "s", 10, 0).spark).toBe(10);
    expect(rollGacha(banner, noRarity, "s", 1, 149).spark).toBe(150);
    expect(rollGacha(banner, noRarity, "s", 0, 7)).toEqual({ results: [], spark: 7 });
    expect(() => rollGacha(banner, noRarity, "s", -1, 0)).toThrow();
  });
});

describe("carrySpark (ADR-0022 §2)", () => {
  it("passes half the points, rounded down, to the next banner", () => {
    expect([140, 75, 1, 0].map(carrySpark)).toEqual([70, 37, 0, 0]);
  });
});

describe("rarityOfContent: an item's rarity comes from the content", () => {
  it("reads every Falconess as SSR (ADR-0026 §1) and a frame's own rarity", () => {
    const rarity = rarityOfContent(content);
    for (const id of content.falconess.keys()) expect(rarity(id), id).toBe("SSR");
    expect(rarity("shiden")).toBe(frameRarity("shiden"));
    expect(rarity("no-such-thing")).toBeUndefined();
  });
});

describe("sparkExchange (hard spark, no soft pity)", () => {
  it("trades `pity` points for a featured item, never below it", () => {
    expect(sparkExchange(banner, 149)).toBeUndefined();
    expect(sparkExchange(banner, 150)).toEqual({ itemId: "peregrina", spark: 0 });
    expect(sparkExchange(banner, 340)).toEqual({ itemId: "peregrina", spark: 190 });
  });

  it("takes any top-rarity item of the pool, featured or not (ADR-0022 §2)", () => {
    expect(sparkExchange(banner, 150, "cernicala")).toEqual({ itemId: "cernicala", spark: 0 });
    expect(sparkExchange(banner, 150, "caracara")).toEqual({ itemId: "caracara", spark: 0 });
    expect(sparkExchange(banner, 150, "eleonora")).toBeUndefined();
    const std = poolOf("falconess-standard");
    expect(sparkExchange(std, std.pity, "cernicala")).toEqual({ itemId: "cernicala", spark: 0 });
    const frames = poolOf("frames-standard");
    expect(sparkExchange(frames, frames.pity, "falke", frameRarity)).toBeUndefined();
    expect(sparkExchange(frames, frames.pity, "shiden", frameRarity)?.itemId).toBe("shiden");
  });

  it("no run needs more pulls than the spark to get the featured", () => {
    for (let s = 0; s < 200; s++) {
      let spark = 0;
      let got = false;
      let pulls = 0;
      while (!got) {
        const r = rollGacha(banner, noRarity, `run-${s}/${pulls}`, 1, spark);
        spark = r.spark;
        pulls += 1;
        got = r.results.some((x) => x.featured) || sparkExchange(banner, spark) !== undefined;
      }
      expect(pulls).toBeLessThanOrEqual(banner.pity);
    }
  });
});
