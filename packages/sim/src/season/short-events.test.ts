import { loadSeasonContent } from "@falconess/content";
import { GameEvent, type RunInput, type SeasonState } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { RULESET_V5 } from "../rulesets/index.js";
import { advanceSeason } from "./advance.js";
import { draft, type SimContext } from "./context.js";
import { eligibleEvents } from "./events.js";
import { optionalOffers } from "./optional.js";
import { withRepertoire } from "./repertoire.js";
import { startSeason } from "./start.js";

/** ADR-0051: the short events, behind the `shortEvents` mark of the start. Fixtures, not content. */
type Start = Extract<RunInput, { kind: "start" }>;

const base = loadSeasonContent("v5");
function contextWith(...events: unknown[]): SimContext {
  const added = events.map((e) => GameEvent.parse(e));
  const all = new Map([...base.events, ...added.map((e) => [e.id, e] as const)]);
  const getEvent = (id: string) => all.get(id) ?? base.getEvent(id);
  return { ruleset: RULESET_V5, content: { ...base, events: all, getEvent } };
}

const event = (id: string, extra: object = {}) => ({
  id,
  version: 1,
  source: { kind: "random" },
  weight: null,
  fixedTurn: 1,
  rulesets: ["v5"],
  short: true,
  textKey: `test.${id}`,
  options: [
    { textKey: "test.a", resultKey: "test.a.end", effects: { stats: { technique: 5 } } },
    { textKey: "test.b", effects: { fatigue: -10 } },
  ],
  ...extra,
});

const START: Start = {
  kind: "start",
  falconessId: "peregrina",
  hangar: ["shiden", "mule", "nimbus", "falke"],
  parents: [],
};
const begin = (ctx: SimContext, extra: Partial<Start> = {}, seed = "short") =>
  startSeason(ctx, seed, { ...withRepertoire(ctx, START), ...extra });
const MARK = { shortEvents: true } as const;

describe("the shortEvents mark (ADR-0051)", () => {
  const ctx = contextWith(event("always"));

  it("a season without the mark replays as if the event did not exist", () => {
    const plain = contextWith();
    const play = (c: SimContext): SeasonState => {
      let s = begin(c);
      for (let i = 0; i < 9; i++) s = advanceSeason(c, s, { kind: "train:technique" });
      return s;
    };
    expect(play(ctx)).toEqual(play(plain));
    expect(begin(ctx)).not.toHaveProperty("shortEvents");
  });

  it("with it the event waits for its choice, and the week closes after it", () => {
    const waiting = advanceSeason(ctx, begin(ctx, MARK), { kind: "rest" });
    expect(waiting.pendingEvent).toEqual({ eventId: "always", turn: 1 });
    expect(waiting.turn).toBe(1);
    const chosen = advanceSeason(ctx, waiting, { kind: "event:choose", option: 0 });
    expect(chosen.turn).toBe(2);
    expect(chosen.stats.technique).toBe(waiting.stats.technique + 5);
  });

  it("logs how the chosen option ends, after the event's text; an option without ending logs none", () => {
    const waiting = advanceSeason(ctx, begin(ctx, MARK), { kind: "rest" });
    const notes = (option: number) => {
      const s = advanceSeason(ctx, waiting, { kind: "event:choose", option });
      return s.log.find((e) => e.event?.id === "always")?.notes ?? [];
    };
    const first = notes(0);
    expect(first[first.indexOf("test.always") + 1]).toBe("test.a.end");
    expect(notes(1)).toContain("test.always");
    expect(notes(1)).not.toContain("test.a.end");
  });

  it("goes last in the start: the box hashes the inputs in the schema's order", () => {
    const start = withRepertoire(ctx, { ...START, ...MARK, leanStats: true });
    expect(Object.keys(start).slice(-2)).toEqual(["leanStats", "shortEvents"]);
  });
});

describe("a short event after a race", () => {
  const after = (result: string, turn: number) =>
    event("after-race", { source: { kind: "race-result", result }, fixedTurn: turn });

  it("waits after an optional race, and the season goes on from it", () => {
    let s = begin(contextWith(), { ...MARK, optionalRaces: true });
    while (optionalOffers(contextWith(), s).length === 0)
      s = advanceSeason(contextWith(), s, { kind: "rest" });
    const courseId = optionalOffers(contextWith(), s)[0]?.courseId ?? "";
    const input = { kind: "race:optional", courseId } as const;
    const outcome = advanceSeason(contextWith(), s, input).raceResults.at(-1)?.place ?? 0;
    const result = outcome === 1 ? "win" : outcome <= 3 ? "podium" : "lose";

    const ctx = contextWith(after(result, s.turn));
    const waiting = advanceSeason(ctx, s, input);
    expect(waiting.pendingEvent?.eventId).toBe("after-race");
    expect(waiting.raceResults).toHaveLength(s.raceResults.length + 1);
    const next = advanceSeason(ctx, waiting, { kind: "event:choose", option: 1 });
    expect(next.status).toBe("active");
    expect(next.turn).toBe(s.turn + 1);
    expect(next.raceResults).toEqual(waiting.raceResults);
    expect(next.fatigue).toBe(Math.max(0, waiting.fatigue - 10));
  });

  it("never comes the week a goal ends the season", () => {
    const ctx = contextWith(event("always"));
    const at = (outcome: "goal-failed" | "lose") =>
      eligibleEvents(ctx, draft({ ...begin(ctx, MARK), lastRace: { turn: 1, outcome } })).story;
    expect(at("lose").map((e) => e.id)).toEqual(["always"]);
    expect(at("goal-failed")).toEqual([]);
  });
});
