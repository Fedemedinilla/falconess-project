import type { BlackBox } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { getContent } from "../content/load";
import { WEEK_KEY, WeekStore } from "../mobile/flow/decidedWeek";
import { CARDS_KEY, InspirationStore } from "../mobile/flow/inspirations";
import { CHAT_KEY, createStoryStore, STORY_KEY } from "../mobile/storyModel";
import { ACCOUNT_KEY, addFeathers, readAccount } from "./account";
import { addBox, BOXES_KEY, readBoxes } from "./boxes";
import { GameController } from "./controller";
import { ENERGY_KEY, readEnergy, writeEnergy } from "./energy";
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

  it("an energy that does not parse is copied before a full one is written: its bottles are the player's", () => {
    const store = memory();
    const old = JSON.stringify({ points: 40, at: 0, flasks: 3 });
    store.data.set(ENERGY_KEY, old);
    const e = readEnergy(store, 1000);
    expect(e.bottles).toBe(0);
    writeEnergy(store, e);
    expect(readUnreadable(store)[ENERGY_KEY]).toBe(old);
  });

  it("the scenes seen, unreadable or with a season that does not parse, are copied whole", () => {
    const store = memory();
    const old = JSON.stringify({ v: 2, scenes: ["peregrina-1"] });
    store.data.set(STORY_KEY, old);
    const story = createStoryStore(store);
    expect(story.seenEver().size).toBe(0);
    story.markSeen("7", "peregrina-2");
    expect(readUnreadable(store)[STORY_KEY]).toBe(old);

    const partial = memory();
    const mixed = JSON.stringify({ runs: { "7": ["a"], "8": ["b", 3] }, ever: ["a", "b"] });
    partial.data.set(STORY_KEY, mixed);
    expect([...createStoryStore(partial).seenInRun("7")]).toEqual(["a"]);
    expect(readUnreadable(partial)[STORY_KEY]).toBe(mixed);
  });

  it("the chat topics read, unreadable, are copied before a new list is written", () => {
    const store = memory();
    const old = JSON.stringify({ topics: ["coffee"] });
    store.data.set(CHAT_KEY, old);
    const story = createStoryStore(store);
    expect(story.readTopics().size).toBe(0);
    story.markRead("rain");
    expect(readUnreadable(store)[CHAT_KEY]).toBe(old);
  });

  it("a race week's record that does not parse is copied before the week writes another", () => {
    const store = memory();
    const old = JSON.stringify({ v: 2, phase: "planned", fp: "f", turn: 4 });
    store.data.set(WEEK_KEY, old);
    const weeks = new WeekStore(store);
    expect(weeks.getSnapshot()).toBeUndefined();
    weeks.plan("f", 4, "closer");
    expect(readUnreadable(store)[WEEK_KEY]).toBe(old);
  });

  it("the inheritance cards shown, unreadable, are copied before the store writes its own", () => {
    const store = memory();
    const old = JSON.stringify({ v: 2, seeds: { "7": ["7:start"] } });
    store.data.set(CARDS_KEY, old);
    const cards = new InspirationStore(store);
    expect(cards.shown("7").size).toBe(0);
    cards.markShown("7", "7:24");
    expect(readUnreadable(store)[CARDS_KEY]).toBe(old);
  });

  it("values these stores can read keep nothing apart", () => {
    const store = memory();
    writeEnergy(store, { points: 70, at: 0, bottles: 2 });
    readEnergy(store, 1000);
    const story = createStoryStore(store);
    story.markSeen("7", "peregrina-1");
    story.markRead("rain");
    createStoryStore(store).seenEver();
    createStoryStore(store).readTopics();
    const weeks = new WeekStore(store);
    weeks.plan("f", 4, "closer");
    new WeekStore(store).getSnapshot();
    const cards = new InspirationStore(store);
    cards.markShown("7", "7:start");
    new InspirationStore(store).shown("7");
    expect(store.data.has(UNREADABLE_KEY)).toBe(false);
  });
});
