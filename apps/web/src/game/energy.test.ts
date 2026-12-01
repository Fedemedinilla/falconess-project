import { describe, expect, it } from "vitest";
import {
  advanceClock,
  BOTTLE_POINTS,
  clearEnergy,
  drinkBottle,
  ENERGY_KEY,
  ENERGY_MAX,
  energyNow,
  REGEN_MS,
  readEnergy,
  SEASON_COST,
  spendForSeason,
  writeEnergy,
} from "./energy";
import type { KeyValueStore } from "./storage";

const memory = (): KeyValueStore => {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  };
};

describe("energy (flujo-de-juego §4, temporada-de-farmeo §5)", () => {
  it("starts full, and a principal's season costs 30: three in a row leave 10", () => {
    let e = energyNow(undefined, 0);
    expect(e.points).toBe(ENERGY_MAX);
    for (let i = 0; i < 3; i++) {
      const next = spendForSeason(e, 0);
      if (!next) throw new Error("could not start");
      e = next;
    }
    expect(e.points).toBe(ENERGY_MAX - 3 * SEASON_COST);
    expect(spendForSeason(e, 0)).toBeUndefined();
  });

  it("comes back one point per REGEN_MS up to the cap, never past it by itself", () => {
    const low = { points: 10, at: 0, bottles: 0 };
    expect(energyNow(low, 5 * REGEN_MS).points).toBe(15);
    expect(energyNow(low, 5 * REGEN_MS + REGEN_MS - 1).points).toBe(15);
    expect(energyNow(low, 1000 * REGEN_MS).points).toBe(ENERGY_MAX);
  });

  it("keeps the part of a point already earned when it is spent", () => {
    const e = energyNow({ points: 40, at: 0, bottles: 0 }, REGEN_MS / 2);
    const after = spendForSeason(e, REGEN_MS / 2);
    expect(after && energyNow(after, REGEN_MS).points).toBe(11);
  });

  it("a bottle adds 30 and can pass the cap; above it, time adds nothing", () => {
    const full = { points: ENERGY_MAX, at: 0, bottles: 2 };
    const one = drinkBottle(full, 0);
    expect(one?.points).toBe(ENERGY_MAX + BOTTLE_POINTS);
    expect(one?.bottles).toBe(1);
    expect(one && energyNow(one, 100 * REGEN_MS).points).toBe(ENERGY_MAX + BOTTLE_POINTS);
    expect(drinkBottle({ points: 0, at: 0, bottles: 0 }, 0)).toBeUndefined();
  });

  it("lives in falconess.juego.energia, and a broken value reads as full", () => {
    const kv = memory();
    expect(readEnergy(kv, 0).points).toBe(ENERGY_MAX);
    writeEnergy(kv, { points: 25, at: 7, bottles: 3 });
    expect(readEnergy(kv, 7)).toEqual({ points: 25, at: 7, bottles: 3 });
    kv.setItem(ENERGY_KEY, "{oops");
    expect(readEnergy(kv, 0).points).toBe(ENERGY_MAX);
  });
});

describe("the game-master build's clock (ADR-0021)", () => {
  it("advancing an hour gives back six points, never past the cap", () => {
    const e = { points: 10, at: 0, bottles: 0 };
    expect(advanceClock(e, 60 * 60 * 1000, 0).points).toBe(10 + (60 * 60 * 1000) / REGEN_MS);
    expect(advanceClock(e, 100 * 60 * 60 * 1000, 0).points).toBe(ENERGY_MAX);
    expect(advanceClock(e, -5, 0)).toEqual(e);
  });

  it("clearing it reads full again", () => {
    const store = memory();
    writeEnergy(store, { points: 0, at: 0, bottles: 3 });
    clearEnergy(store);
    expect(readEnergy(store, 0)).toEqual({ points: ENERGY_MAX, at: 0, bottles: 0 });
  });
});
