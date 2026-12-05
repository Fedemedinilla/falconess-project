import { loadSeasonContent } from "@falconess/content";
import type { BlackBox, SeasonState } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { ACCOUNT_KEY, addFeathers, localDay, payFinishedSeason, readAccount } from "./account";
import { readEnergy } from "./energy";
import type { KeyValueStore } from "./storage";

function memory(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}
const econ = (() => {
  const a = loadSeasonContent("v3").economy?.account;
  if (!a) throw new Error("no account economy");
  return a;
})();
const ended = (feathers: number) =>
  ({ status: "ended", grade: "B", wallet: { feathers, scrap: 0 } }) as SeasonState;
const box = (id: string) => ({ id, falconessId: "peregrina", grade: "B" }) as BlackBox;
const NOW = new Date(2026, 11, 2, 10).getTime();

describe("the account in this browser (ADR-0021)", () => {
  it("is new when there is none or it cannot be read", () => {
    const store = memory();
    expect(readAccount(store).feathers).toBe(0);
    store.data.set(ACCOUNT_KEY, "{broken");
    expect(readAccount(store).feathers).toBe(0);
    expect(readAccount(undefined).feathers).toBe(0);
  });

  it("loads an account saved with SR seasons, without them (ADR-0026)", () => {
    const store = memory();
    const saved = {
      v: 1,
      feathers: 420,
      credited: ["box-1"],
      firstGrade: ["peregrina"],
      starter: "cernicala",
      owned: { cernicala: 1, eleonora: 3 },
      srSeasons: { eleonora: 2 },
    };
    store.data.set(ACCOUNT_KEY, JSON.stringify(saved));
    const { srSeasons: _, ...rest } = saved;
    expect(readAccount(store)).toEqual(rest);
  });

  it("pays a finished season once, and its bottle goes to the energy", () => {
    const store = memory();
    expect(payFinishedSeason(econ, ended(1300), box("s1"), NOW, store)).toBe(true);
    expect(payFinishedSeason(econ, ended(1300), box("s1"), NOW, store)).toBe(false);
    expect(readAccount(store).feathers).toBe(1300);
    expect(readEnergy(store, NOW).bottles).toBe(econ.bottles.daily);
  });

  it("pays nothing for a season still running", () => {
    const store = memory();
    const active = { ...ended(500), status: "active" } as SeasonState;
    expect(payFinishedSeason(econ, active, box("s1"), NOW, store)).toBe(false);
    expect(readAccount(store).feathers).toBe(0);
  });

  it("adds and takes feathers, never below zero", () => {
    const store = memory();
    expect(addFeathers(300, store).feathers).toBe(300);
    expect(addFeathers(-1000, store).feathers).toBe(0);
  });

  it("names the device's day", () => {
    expect(localDay(NOW)).toBe("2026-12-02");
  });
});
