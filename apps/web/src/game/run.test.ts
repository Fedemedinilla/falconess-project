import type { RunInput } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { seasonContent } from "../content/load";
import { GameController } from "./controller";
import {
  PASTE_LIMITS,
  parseSavedRun,
  SAVE_SCHEMA_VERSION,
  type SavedRun,
  serializeRun,
} from "./run";
import { type KeyValueStore, RUN_KEY } from "./storage";

const START: RunInput = {
  kind: "start",
  falconessId: "peregrina",
  hangar: ["shiden", "mule", "nimbus", "falke"],
  parents: [],
};
const RUN: SavedRun = {
  schemaVersion: SAVE_SCHEMA_VERSION,
  rulesetVersion: "v1",
  seed: "42",
  inputs: [START, { kind: "train:agility" }, { kind: "workshop", ops: [{ op: "repair" }] }],
};

describe("saved run format", () => {
  it("round-trips through one line of JSON with a fixed field order", () => {
    const text = serializeRun(RUN);
    expect(text).not.toContain("\n");
    expect(text.startsWith('{"schemaVersion":1,"rulesetVersion":"v1","seed":"42","inputs":[')).toBe(
      true,
    );
    expect(parseSavedRun(text, "v1")).toEqual({ ok: true, run: RUN });
  });

  it("accepts the replay line of pnpm play, on the current ruleset", () => {
    const line = `replay: ${JSON.stringify({ seed: "42", inputs: RUN.inputs })}`;
    expect(parseSavedRun(line, "v1")).toEqual({ ok: true, run: RUN });
  });

  it("fills the schema defaults of the inputs (parents)", () => {
    const text = JSON.stringify({
      seed: "7",
      inputs: [{ kind: "start", falconessId: "caracara", hangar: ["mule"] }],
    });
    const parsed = parseSavedRun(text, "v1");
    expect(parsed.ok && parsed.run.inputs[0]).toEqual({
      kind: "start",
      falconessId: "caracara",
      hangar: ["mule"],
      parents: [],
    });
  });

  it("names what is wrong with a bad paste", () => {
    expect(parseSavedRun("{nope", "v1")).toMatchObject({ ok: false, error: "json" });
    expect(parseSavedRun('{"seed":"1","inputs":[]}', "v1")).toMatchObject({
      ok: false,
      error: "format",
    });
    expect(parseSavedRun('{"seed":"1","inputs":[{"kind":"rest"}]}', "v1")).toMatchObject({
      ok: false,
      error: "format",
    });
    expect(
      parseSavedRun(JSON.stringify({ ...RUN, inputs: [START, { kind: "fly" }] }), "v1"),
    ).toMatchObject({ ok: false, error: "format" });
    expect(parseSavedRun(JSON.stringify({ ...RUN, schemaVersion: 2 }), "v1")).toMatchObject({
      ok: false,
      error: "version",
    });
    expect(parseSavedRun(JSON.stringify({ ...RUN, extra: 1 }), "v1")).toMatchObject({
      ok: false,
      error: "format",
    });
  });
});

/**
 * A pasted run is somebody else's text. Thousands of workshop visits replay in quadratic time on
 * the page's thread (3000 froze it 13 s) and a huge seed fills the storage it is kept in, so both
 * are refused before they replay. What this browser stored itself is never refused by size.
 */
describe("a pasted run has a size limit", () => {
  function memory(): KeyValueStore {
    const data = new Map<string, string>();
    return {
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => void data.set(k, v),
      removeItem: (k) => void data.delete(k),
    };
  }
  const visit: RunInput = {
    kind: "workshop:visit",
    ops: [{ op: "equip-frame", frameId: "shiden" }],
  };
  const visits = (n: number) => Array.from({ length: n }, () => visit);
  const pasted = (seed: string, inputs: readonly RunInput[]) =>
    JSON.stringify({ schemaVersion: 1, rulesetVersion: "v3", seed, inputs });
  /** What loading `text` said, and whether anything was stored. */
  function load(text: string) {
    const store = memory();
    const game = new GameController(seasonContent, store);
    const ok = game.loadText(text);
    return { ok, error: game.getSnapshot().error?.kind, stored: store.getItem(RUN_KEY) !== null };
  }
  const refused = { ok: false, error: "load-format", stored: false };

  it("refuses more inputs than a season can use, and stores nothing", () => {
    expect(load(pasted("1", [START, ...visits(PASTE_LIMITS.inputs)]))).toEqual(refused);
  });

  it("refuses a seed longer than the page takes", () => {
    expect(load(pasted("x".repeat(PASTE_LIMITS.seed + 1), [START]))).toEqual(refused);
  });

  it("refuses a text too long before reading it as JSON", () => {
    expect(load("x".repeat(PASTE_LIMITS.chars + 1))).toEqual(refused);
  });

  it("loads a run at the limits", () => {
    const text = pasted("x".repeat(PASTE_LIMITS.seed), [START, ...visits(20), { kind: "rest" }]);
    expect(load(text)).toEqual({ ok: true, error: undefined, stored: true });
  });

  it("a run this browser stored is read whatever its size", () => {
    const store = memory();
    store.setItem(RUN_KEY, pasted("x".repeat(PASTE_LIMITS.seed + 1), [START, { kind: "rest" }]));
    expect(new GameController(seasonContent, store).continueSaved()).toBe(true);
  });
});
