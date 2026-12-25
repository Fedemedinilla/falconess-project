import type {
  Position,
  RaceLog,
  RaceOutcome,
  RaceResult,
  RaceResultEntry,
  RunInput,
  SeasonGoal,
  SeasonState,
} from "@falconess/schema";
import { simulateRace } from "../race/engine.js";
import { type GoalRaceSetup, goalRaceSetup, PLAYER_RUNNER_ID } from "../race/field.js";
import { flightOf } from "../race/flight.js";
import { changeMood, type Draft, note, type SimContext } from "./context.js";
import { seasonGoalsOf } from "./difficulty.js";
import { raceLossCostsMood } from "./rules.js";

/** The goal race of the state's turn, if any. */
export function goalForTurn(
  ctx: SimContext,
  s: Pick<SeasonState, "falconessId" | "turn" | "difficulty">,
): SeasonGoal | undefined {
  return seasonGoalsOf(ctx, s).find((g) => g.turn === s.turn);
}

/**
 * The race position a week's input chose (ADR-0008); undefined when it chose none (her wings'
 * default) or the input cannot carry one (`start`, `event:choose`).
 */
export function inputPosition(input: RunInput): Position | undefined {
  return "position" in input ? input.position : undefined;
}

/**
 * Run a week's race and write its result down: the place (a DNF is last with `maxTicks`), the
 * position she ran and the wear of the wings (ADR-0003 D35). `full` keeps the whole log (P7: the
 * same places, times and durability as "results"). What a race pays is its caller's.
 */
export function recordRace(
  ctx: SimContext,
  d: Draft,
  setup: GoalRaceSetup,
  full: boolean,
): { log: RaceLog; entry: RaceResultEntry } {
  const { course, raceSeed, entries } = setup;
  const log = simulateRace(ctx.ruleset, entries, course, raceSeed, {
    detail: full ? "full" : "results",
  });
  const me: RaceResult | undefined = log.results.find((r) => r.runnerId === PLAYER_RUNNER_ID);
  const player = entries.find((e) => e.runnerId === PLAYER_RUNNER_ID);
  if (!me || !player) throw new Error(`race ${raceSeed}: no result for the player`);
  const entry: RaceResultEntry = {
    courseId: course.id,
    turn: d.turn,
    place: me.dnf ? entries.length : me.place,
    fieldSize: entries.length,
    timeTicks: me.dnf || me.timeTicks === null ? log.maxTicks : me.timeTicks,
    frameId: d.equippedFrame,
    position: player.position,
    engine: "v1",
  };
  d.raceResults.push(entry);
  // ADR-0011: wings never wear in v3; the race runs on the neutral profile, so its durability is
  // not the frame's and the season keeps the frame's own
  if (flightOf(ctx.ruleset)?.noWear !== true)
    d.frameDurability[d.equippedFrame] = Math.floor(me.durabilityEnd / 1000);
  return { log, entry };
}

/**
 * Run this turn's goal race (if any) on the race engine (docs/race-engine.md 21.2): the field of
 * `goalRaceSetup` with the player in `position` (absent = her wings' default, ADR-0008), seed
 * `${seed}/race/${turn}`, `detail: "results"` (or "full" with `onLog`). Takes no draw from the season's per-input Rng.
 * Records the result with the position she ran (a DNF is last place with `maxTicks`), pays scrap
 * and (v3) skill points by place, persists the equipped frame's durability (ADR-0003 D35) and maps the outcome. Returns
 * the outcome, or undefined when no race was due. With `onLog` the race runs with detail "full"
 * and its log goes to `onLog` (P7: the same places, times and durability as "results") once the
 * season has read it, so a caller that changes the log cannot change the state.
 */
export function runGoalRace(
  ctx: SimContext,
  d: Draft,
  position?: Position,
  onLog?: (log: RaceLog) => void,
): RaceOutcome | undefined {
  const goal = goalForTurn(ctx, d);
  if (!goal) return undefined;
  const { course, raceSeed, entries } = goalRaceSetup(ctx, d, goal, position);
  const { log, entry } = recordRace(ctx, d, { course, raceSeed, entries }, onLog !== undefined);
  const { place } = entry;
  // owner 2026-11-13: v3 has no scrap (nothing in its season spends it)
  if (flightOf(ctx.ruleset) === null)
    d.wallet.scrap += ctx.ruleset.season.scrapByPlace[place - 1] ?? 10;
  d.skillPoints += ctx.ruleset.season.skillPointsByPlace?.[place - 1] ?? 0;
  note(d, "log.race");

  const outcome: RaceOutcome =
    place > goal.minPlace ? "goal-failed" : place === 1 ? "win" : place <= 3 ? "podium" : "lose";
  d.lastRace = { turn: d.turn, outcome };
  if (raceLossCostsMood(ctx.ruleset, place)) changeMood(d, -1, "race-loss");
  onLog?.(log);
  return outcome;
}
