import { loadContent } from "@falconess/content";
import type { GachaPool } from "@falconess/schema";
import { NEW_ACCOUNT, rarityOfContent } from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { gachaOdds, newOnes, withSeed } from "./gacha";

const content = loadContent();
const rarityOf = rarityOfContent(content);
const found = content.economy?.pools.find((p) => p.id === "falconess-standard");
if (!found) throw new Error("no falconess-standard pool");
const pool: GachaPool = found;

describe("the gacha tab (etapa 3, paso 6)", () => {
  it("shows the launch banner even: the five at 20 % each", () => {
    expect(gachaOdds(pool, rarityOf)).toEqual(pool.items.map((id) => ({ id, percent: 20 })));
  });

  it("splits a featured share as rollGacha draws it", () => {
    const odds = gachaOdds({ ...pool, featured: ["eleonora"], featuredSharePm: 500 }, rarityOf);
    expect(odds.find((o) => o.id === "eleonora")?.percent).toBe(50);
    expect(odds.find((o) => o.id === "peregrina")?.percent).toBe(12.5);
    expect(odds.reduce((a, o) => a + o.percent, 0)).toBeCloseTo(100);
  });

  it("publishes what rollGacha draws when every item is featured: no rest to share with", () => {
    const items = ["peregrina", "eleonora"];
    const odds = gachaOdds({ ...pool, items, featured: items, featuredSharePm: 500 }, rarityOf);
    expect(odds.map((o) => o.percent)).toEqual([50, 50]);
  });

  it("draws the seed once, in hex, and keeps one already there", () => {
    const a = withSeed(NEW_ACCOUNT, () => new Uint8Array([0, 15, 255]));
    expect(a.seed).toBe("000fff");
    expect(withSeed(a, () => new Uint8Array([1]))).toBe(a);
  });

  it("marks as new only the first copy of one the account did not have", () => {
    const before = { ...NEW_ACCOUNT, owned: { peregrina: 1 } };
    expect(newOnes(before, ["peregrina", "eleonora", "eleonora", undefined])).toEqual([
      false,
      true,
      false,
      false,
    ]);
  });
});
