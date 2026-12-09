import type { BlackBox } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import {
  addBox,
  BOXES_KEY,
  clearBoxes,
  heritable,
  MAX_BOXES,
  readBoxes,
  readHeritableBoxes,
  readPending,
  removeBox,
} from "./boxes";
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

const box = (id: string): BlackBox => ({
  id,
  rulesetVersion: "v3",
  falconessId: "peregrina",
  grade: "B",
  factors: {
    stat: { stat: "agility", stars: 2 },
    aptitude: { kind: "position", key: "closer", letter: "A", stars: 2 },
    skills: [],
    frameAffinity: "koryu",
  },
  seed: "s",
  inputsHash: "h",
});

describe("black boxes in this browser (ADR-0013)", () => {
  it("keeps the newest first, once per id, at most MAX_BOXES", () => {
    const store = memory();
    expect(readBoxes(store)).toEqual([]);
    addBox(box("a"), store);
    addBox(box("b"), store);
    addBox(box("a"), store);
    expect(readBoxes(store).map((b) => b.id)).toEqual(["b", "a"]);
    for (let i = 0; i < MAX_BOXES + 5; i++) addBox(box(`x${i}`), store);
    expect(readBoxes(store)).toHaveLength(MAX_BOXES);
    expect(readPending(store)).toHaveLength(5);
  });
  it("drops what is not a box, and survives a broken store", () => {
    const store = memory();
    store.data.set(BOXES_KEY, JSON.stringify([{ nope: 1 }, box("ok")]));
    expect(readBoxes(store).map((b) => b.id)).toEqual(["ok"]);
    store.data.set(BOXES_KEY, "{not json");
    expect(readBoxes(store)).toEqual([]);
    expect(readBoxes(undefined)).toEqual([]);
  });
});

describe("a full inventory asks, it never drops a box (ADR-0021 §5)", () => {
  const full = (slots = 3) => {
    const store = memory();
    for (let i = 0; i < slots; i++) addBox(box(`k${i}`), store, slots);
    return store;
  };

  it("lets the new box wait apart instead of dropping the oldest", () => {
    const store = full();
    addBox(box("new"), store, 3);
    expect(readBoxes(store).map((b) => b.id)).toEqual(["k2", "k1", "k0"]);
    expect(readPending(store).map((b) => b.id)).toEqual(["new"]);
    addBox(box("new"), store, 3);
    expect(readPending(store)).toHaveLength(1);
  });

  it("moves the waiting box in when one is taken out", () => {
    const store = full();
    addBox(box("new"), store, 3);
    expect(removeBox("k1", store, 3)?.id).toBe("k1");
    expect(readBoxes(store).map((b) => b.id)).toEqual(["new", "k2", "k0"]);
    expect(readPending(store)).toEqual([]);
  });

  it("can break the new box itself", () => {
    const store = full();
    addBox(box("new"), store, 3);
    expect(removeBox("new", store, 3)?.id).toBe("new");
    expect(readBoxes(store)).toHaveLength(3);
    expect(readPending(store)).toEqual([]);
    expect(removeBox("nope", store, 3)).toBeUndefined();
  });

  it("clears the waiting boxes too", () => {
    const store = full();
    addBox(box("new"), store, 3);
    clearBoxes(store);
    expect(readBoxes(store)).toEqual([]);
    expect(readPending(store)).toEqual([]);
  });
});

describe("boxes across rulesets (ADR-0027 decision 6)", () => {
  it("v3 and later leave and inherit boxes; v1 and v2 never did", () => {
    expect(heritable("v1")).toBe(false);
    expect(heritable("v2")).toBe(false);
    expect(heritable("v3")).toBe(true);
    expect(heritable("v4")).toBe(true);
    expect(heritable("v3+tec-t1")).toBe(false);
  });

  it("a v4 season sees every v3 box, and twenty of them fill the slots", () => {
    const store = memory();
    for (let i = 0; i < MAX_BOXES; i++) addBox(box(`v3-${i}`), store);
    const v4 = { ...box("v4-0"), rulesetVersion: "v4" };
    addBox(v4, store);
    expect(readHeritableBoxes(store)).toHaveLength(MAX_BOXES);
    expect(readHeritableBoxes(store).every((b) => b.rulesetVersion === "v3")).toBe(true);
    // the v4 box waits for a slot; taking a v3 box out lets it in
    expect(readPending(store).map((b) => b.id)).toEqual(["v4-0"]);
    removeBox("v3-0", store);
    expect(readHeritableBoxes(store).map((b) => b.id)).toContain("v4-0");
  });
});
