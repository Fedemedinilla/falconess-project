import type { RunInput } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { seasonContent } from "../content/load";
import { GameController } from "./controller";
import {
  entrySave,
  exportFileName,
  HISTORY_KEY,
  MAX_SEASONS,
  putHistory,
  readHistory,
  type SeasonEntry,
} from "./history";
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

const save = (seed: string) =>
  JSON.stringify({
    schemaVersion: 1,
    rulesetVersion: "v3",
    seed,
    inputs: [{ kind: "start", falconessId: "peregrina", hangar: ["shiden"], parents: [] }],
  });
const entry = (seed: string, turn = 1): SeasonEntry => ({
  seed,
  falconessId: "peregrina",
  difficulty: "normal",
  turn,
  status: "active",
  updatedAt: "2026-11-11T10:00:00.000Z",
  save: save(seed),
});

describe("this browser's seasons (export, owner 2026-11-11)", () => {
  it("keeps one entry per seed, the newest first, at most MAX_SEASONS", () => {
    const store = memory();
    putHistory(store, entry("a"));
    putHistory(store, entry("b"));
    putHistory(store, entry("a", 12));
    expect(readHistory(store).map((e) => [e.seed, e.turn])).toEqual([
      ["a", 12],
      ["b", 1],
    ]);
    for (let i = 0; i < MAX_SEASONS + 3; i++) putHistory(store, entry(`x${i}`));
    expect(readHistory(store)).toHaveLength(MAX_SEASONS);
  });
  it("reads back the save, drops what is not an entry, and names the file", () => {
    const store = memory();
    store.data.set(HISTORY_KEY, JSON.stringify([{ nope: 1 }, entry("ok")]));
    const [only] = readHistory(store);
    expect(only?.seed).toBe("ok");
    expect(only && entrySave(only)?.seed).toBe("ok");
    store.data.set(HISTORY_KEY, "{broken");
    expect(readHistory(store)).toEqual([]);
    expect(exportFileName({ falconessId: "peregrina", turn: 48, seed: "265138" })).toBe(
      "falconess-peregrina-s48-265138.json",
    );
  });
});

/**
 * A seed can come back: a run shared and played another way, or two Falconess compared on the same
 * one. Only the season in play replaces its own entry.
 */
describe("two seasons of the same seed are both kept", () => {
  const hangar = ["shiden", "mule", "nimbus", "falke"];
  // what `game.start` saves on the v5: with her repertoire's marks (ADR-0042, ADR-0043, ADR-0045)
  const start: RunInput = {
    kind: "start",
    falconessId: "peregrina",
    hangar,
    parents: [],
    repertoire: true,
    bondByPosition: true,
    optionalRaces: true,
    leanStats: true,
    shortEvents: true,
    rivalHints: true,
    wideRepertoire: true,
  };
  const own: readonly RunInput[] = [
    start,
    { kind: "train:agility" },
    { kind: "rest" },
    { kind: "train:stamina" },
  ];
  const pasted = (inputs: readonly RunInput[]) =>
    JSON.stringify({ schemaVersion: 1, rulesetVersion: "v5", seed: "42", inputs });
  const kept = (game: GameController) => game.history().map((e) => entrySave(e)?.inputs ?? []);

  /** `own` played week by week on `store`. */
  function played(store: KeyValueStore): GameController {
    const game = new GameController(seasonContent, store);
    expect(game.start("peregrina", hangar, "42")).toBe(true);
    for (const input of own.slice(1)) {
      expect(game.getSnapshot().run?.state.pendingEvent).toBeUndefined();
      expect(game.act(input)).toBe(true);
    }
    return game;
  }

  it("playing on replaces the season's own entry, after a reload and an undo too", () => {
    const store = memory();
    expect(kept(played(store))).toEqual([own]);
    const later = new GameController(seasonContent, store);
    expect(later.continueSaved()).toBe(true);
    expect(kept(later)).toEqual([own]);
    expect(later.undoLast()).toBe(true);
    expect(kept(later)).toEqual([own.slice(0, 3)]);
    expect(later.act({ kind: "rest" })).toBe(true);
    expect(kept(later)).toEqual([[...own.slice(0, 3), { kind: "rest" }]]);
  });

  it("a pasted run played another way does not erase one's own", () => {
    const game = played(memory());
    expect(game.loadText(pasted([start, { kind: "rest" }]))).toBe(true);
    expect(kept(game)).toEqual([[start, { kind: "rest" }], own]);
  });

  it("nor does the same season cut short", () => {
    const game = played(memory());
    expect(game.loadText(pasted(own.slice(0, 2)))).toBe(true);
    expect(kept(game)).toContainEqual(own);
  });

  it("nor another Falconess started on the same seed", () => {
    const game = played(memory());
    expect(game.start("cernicala", hangar, "42")).toBe(true);
    expect(game.history().map((e) => e.falconessId)).toEqual(["cernicala", "peregrina"]);
  });
});
