import { loadSeasonContent } from "@falconess/content";
import { AccountState, type BlackBox, type SeasonState } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import {
  ACCOUNT_KEY,
  addFeathers,
  localDay,
  payFinishedSeason,
  readAccount,
  settleSeason,
  writeAccount,
} from "./account";
import { addBox, readBoxes, readPending, removeBox } from "./boxes";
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

/** A store that keeps reading what it holds and takes nothing more (`full`), like a full one. */
function filling() {
  const store = memory();
  const gate = { full: false };
  const setItem = store.setItem;
  store.setItem = (k, v) => {
    if (gate.full) throw new DOMException("full", "QuotaExceededError");
    setItem(k, v);
  };
  return { store, gate };
}
const wholeBox = (id: string): BlackBox => ({
  id,
  rulesetVersion: "v5",
  falconessId: "peregrina",
  grade: "B",
  factors: {
    stat: { stat: "agility", stars: 2 },
    aptitude: { kind: "position", key: "closer", letter: "A", stars: 2 },
    skills: [],
    frameAffinity: "koryu",
  },
  seed: id,
  inputsHash: "h",
  charges: 2,
});
const ids = (boxes: readonly BlackBox[]) => boxes.map((b) => b.id);

describe("a finished season settles once", () => {
  it("keeps its box and pays its feathers, and opening it again does nothing", () => {
    const store = memory();
    settleSeason(econ, ended(96), wholeBox("s1"), NOW, store, 20);
    settleSeason(econ, ended(96), wholeBox("s1"), NOW, store, 20);
    expect(ids(readBoxes(store))).toEqual(["s1"]);
    expect(readAccount(store).feathers).toBe(96);
  });

  it("a box already dismantled does not come back when the season is opened again", () => {
    const store = memory();
    settleSeason(econ, ended(96), wholeBox("s1"), NOW, store, 20);
    expect(removeBox("s1", store, 20)?.id).toBe("s1");
    settleSeason(econ, ended(96), wholeBox("s1"), NOW, store, 20);
    expect(ids(readBoxes(store))).toEqual([]);
  });

  it("nor does it wait again with the inventory full, which would stop the next season", () => {
    const store = memory();
    for (let i = 0; i < 20; i++) addBox(wholeBox(`kept-${i}`), store, 20);
    settleSeason(econ, ended(96), wholeBox("s1"), NOW, store, 20);
    expect(ids(readPending(store))).toEqual(["s1"]);
    removeBox("s1", store, 20);
    settleSeason(econ, ended(96), wholeBox("s1"), NOW, store, 20);
    expect(ids(readPending(store))).toEqual([]);
  });

  it("a box the browser could not keep is not given up: the season settles when there is room", () => {
    const { store, gate } = filling();
    gate.full = true;
    settleSeason(econ, ended(96), wholeBox("s1"), NOW, store, 20);
    expect(readAccount(store).credited).toEqual([]);
    gate.full = false;
    settleSeason(econ, ended(96), wholeBox("s1"), NOW, store, 20);
    expect(ids(readBoxes(store))).toEqual(["s1"]);
    expect(readAccount(store).feathers).toBe(96);
  });
});

describe("the page never writes an account it cannot read back", () => {
  const good = { v: 1, credited: [], firstGrade: [], owned: { peregrina: 1 } } as const;
  const top = Number.MAX_SAFE_INTEGER;
  const account = (over: object) => ({ ...good, credited: [], firstGrade: [], ...over });

  it("refuses one its own schema refuses, and the good one stays", () => {
    const store = memory();
    const a = account({ feathers: 1800, starter: "peregrina", pulls: top });
    const kept = AccountState.parse(a);
    expect(writeAccount(store, kept)).toBe(true);
    expect(writeAccount(store, { ...kept, pulls: top + 1 })).toBe(false);
    expect(readAccount(store)).toEqual(kept);
  });

  it("feathers past the largest number stop there", () => {
    const store = memory();
    writeAccount(store, AccountState.parse(account({ feathers: top, starter: "peregrina" })));
    expect(addFeathers(1, store).feathers).toBe(top);
    expect(readAccount(store).starter).toBe("peregrina");
  });

  it("does not write over an account it cannot read when its copy did not fit", () => {
    const { store, gate } = filling();
    const old = JSON.stringify({ ...good, feathers: 900, gems: 3 });
    store.data.set(ACCOUNT_KEY, old);
    gate.full = true;
    expect(readAccount(store).feathers).toBe(0);
    // the new account is shorter, so a full browser would still take it
    const set = store.setItem;
    store.setItem = (k, v) => (k === ACCOUNT_KEY ? void store.data.set(k, v) : set(k, v));
    addFeathers(10, store);
    expect(store.data.get(ACCOUNT_KEY)).toBe(old);
  });
});
