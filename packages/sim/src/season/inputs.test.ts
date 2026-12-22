import { loadSeasonContent } from "@falconess/content";
import { type BlackBox, RunInput } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../race/golden.js";
import { getRuleset } from "../rulesets/index.js";
import { advanceSeason, goalRaceState, InvalidInputError } from "./advance.js";
import type { SimContext } from "./context.js";
import { goalForTurn } from "./goals.js";
import { stableInputsHash } from "./grade.js";
import { startSeason } from "./start.js";

/**
 * What the reducer does with an input the schema accepts but no screen offers (audit 2026-12-22):
 * a server that replays a season from its inputs gets them from a client it does not trust.
 */
const context = (version: string): SimContext => ({
  ruleset: getRuleset(version),
  content: loadSeasonContent(version),
});
const VERSIONS = ["v1", "v2", "v3", "v4", "v5"] as const;
const start = (extra: { parents?: BlackBox[] } = {}) => ({
  kind: "start" as const,
  falconessId: "peregrina",
  hangar: ["nimbus", "mule"],
  parents: [],
  ...extra,
});

describe.each(VERSIONS)("%s: an outing goes with a crew of the hangar (M3)", (version) => {
  const ctx = context(version);
  const s = startSeason(ctx, "outing", start());

  // `koryu` exists but none of her wings is his; `constructor` is a slug every object answers to
  it.each(["koryu", "nobody", "constructor"])("rejects %s and leaves the state alone", (m) => {
    const before = canonicalJson(s);
    const input = RunInput.parse({ kind: "outing", manufacturer: m });
    expect(() => advanceSeason(ctx, s, input)).toThrow(InvalidInputError);
    expect(canonicalJson(s)).toBe(before);
  });

  it("takes each crew of the hangar, and none named (the wings she wears)", () => {
    for (const id of s.hangar) {
      const m = ctx.content.getFrame(id).manufacturer;
      const t = advanceSeason(ctx, s, { kind: "outing", manufacturer: m });
      expect(t.bond[m], m).toBe(ctx.ruleset.season.bondPerOuting);
    }
    const own = ctx.content.getFrame(s.equippedFrame).manufacturer;
    expect(advanceSeason(ctx, s, { kind: "outing" }).bond).toEqual({
      [own]: ctx.ruleset.season.bondPerOuting,
    });
  });

  it("the rebuild of a goal race rejects what the season rejects", () => {
    let race = s;
    while (!goalForTurn(ctx, race)) race = { ...race, turn: race.turn + 1 };
    const input = { kind: "outing", manufacturer: "koryu" } as const;
    expect(() => goalRaceState(ctx, race, input)).toThrow(InvalidInputError);
  });
});

it.each(VERSIONS)(
  "%s: an option the pending event does not have is an invalid input",
  (version) => {
    const ctx = context(version);
    const s = startSeason(ctx, "event", start());
    const event = [...ctx.content.events.values()].find((e) => !e.auto && e.options.length > 1);
    if (!event) throw new Error("no event with a choice");
    const waiting = { ...s, pendingEvent: { eventId: event.id, turn: s.turn } };
    const choose = (option: number) =>
      advanceSeason(ctx, waiting, RunInput.parse({ kind: "event:choose", option }));
    expect(() => choose(event.options.length)).toThrow(InvalidInputError);
    expect(choose(event.options.length - 1).pendingEvent).toBeUndefined();
  },
);

describe("a stored input goes through `RunInput.parse` before it is replayed (M7)", () => {
  /** The same value with every object's keys the other way round, as a `jsonb` column may do. */
  const reordered = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(reordered);
    if (v === null || typeof v !== "object") return v;
    return Object.fromEntries(
      Object.entries(v)
        .reverse()
        .map(([k, x]) => [k, reordered(x)]),
    );
  };
  const box: BlackBox = {
    id: "b/1",
    rulesetVersion: "v5",
    falconessId: "caracara",
    grade: "A",
    factors: {
      stat: { stat: "stamina", stars: 2 },
      aptitude: { kind: "position", key: "lead", letter: "B", stars: 1 },
      distance: { key: "mile", letter: "A" },
      skills: ["tail-lift"],
      skillStars: [2],
      unique: { skill: "caracara-unique", stars: 1 },
      frameAffinity: "lumiere",
    },
    ancestors: [
      {
        falconessId: "azora",
        factors: {
          stat: { stat: "agility", stars: 1 },
          aptitude: { kind: "position", key: "closer", letter: "C", stars: 2 },
          skills: [],
          frameAffinity: "koryu",
        },
      },
    ],
    charges: 2,
    seed: "b",
    inputsHash: "0",
  };
  const inputs = [
    { ...start({ parents: [box] }), difficulty: "exigente" },
    { kind: "train:agility", position: "lead" },
    { kind: "outing", manufacturer: "altair", position: "pack" },
    { kind: "workshop", ops: [{ op: "equip-frame", frameId: "mule" }, { op: "repair" }] },
    { kind: "event:choose", option: 1 },
  ].map((i) => RunInput.parse(i));

  it("the parse puts the keys back, so the box keeps its id", () => {
    const stored = reordered(inputs) as unknown[];
    expect(JSON.stringify(stored)).not.toBe(JSON.stringify(inputs));
    const read = stored.map((i) => RunInput.parse(i));
    expect(stableInputsHash(read)).toBe(stableInputsHash(inputs));
  });
});
