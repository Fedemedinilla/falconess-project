import type { BlackBox } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { getContent } from "../content/load";
import { ACCOUNT_KEY, addFeathers, readAccount } from "./account";
import { addBox, BOXES_KEY, readBoxes } from "./boxes";
import { GameController } from "./controller";
import { HISTORY_KEY, readHistory } from "./history";
import type { KeyValueStore } from "./storage";
import { RUN_KEY, readUnreadable, UNREADABLE_KEY } from "./storage";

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

/**
 * What the player kept is never lost to a format the game no longer reads (a field added or
 * removed without a migration): its text is copied apart before anything writes over it.
 */
describe("an unreadable stored value is kept apart", () => {
  it("an account that does not parse is copied before a new one is written", () => {
    const store = memory();
    const old = JSON.stringify({ v: 1, feathers: 900, credited: [], firstGrade: [], gems: 3 });
    store.data.set(ACCOUNT_KEY, old);
    expect(readAccount(store).feathers).toBe(0);
    addFeathers(10, store);
    expect(readUnreadable(store)[ACCOUNT_KEY]).toBe(old);
  });

  it("a box list with a box that does not parse is copied whole, the good boxes still read", () => {
    const store = memory();
    const old = JSON.stringify([box("a"), { id: "b", broken: true }]);
    store.data.set(BOXES_KEY, old);
    expect(readBoxes(store).map((b) => b.id)).toEqual(["a"]);
    addBox(box("c"), store);
    expect(readUnreadable(store)[BOXES_KEY]).toBe(old);
    expect(readBoxes(store).map((b) => b.id)).toEqual(["c", "a"]);
  });

  it("keeps the first copy of each key, and nothing for values that read", () => {
    const store = memory();
    store.data.set(ACCOUNT_KEY, "{broken");
    readAccount(store);
    store.data.set(ACCOUNT_KEY, "{broken again");
    readAccount(store);
    expect(readUnreadable(store)).toEqual({ [ACCOUNT_KEY]: "{broken" });
    const clean = memory();
    addFeathers(5, clean);
    readAccount(clean);
    addBox(box("a"), clean);
    readBoxes(clean);
    expect(clean.data.has(UNREADABLE_KEY)).toBe(false);
  });

  it("a season in play that does not parse is copied before it can be written over", () => {
    const store = memory();
    const old = JSON.stringify({ schemaVersion: 1, rulesetVersion: "v3", seed: "s", inputs: 7 });
    store.data.set(RUN_KEY, old);
    const game = new GameController(getContent(), store);
    expect(game.savedRun()).toBeUndefined();
    expect(readUnreadable(store)[RUN_KEY]).toBe(old);
  });

  it("a history with an entry that does not parse is copied whole", () => {
    const store = memory();
    const old = JSON.stringify([{ seed: "x" }]);
    store.data.set(HISTORY_KEY, old);
    expect(readHistory(store)).toEqual([]);
    expect(readUnreadable(store)[HISTORY_KEY]).toBe(old);
  });
});
