import type { Rng } from "@falconess/rng";
import type { RaceLog, RunInput, SeasonState } from "@falconess/schema";
import { changeFatigue, type Draft, draft, note, rngForInput, type SimContext } from "./context.js";
import { resolveEvent, rollEvent } from "./events.js";
import { seasonFeathers } from "./feathers.js";
import { goalForTurn, inputPosition, runGoalRace } from "./goals.js";
import { gradeFor } from "./grade.js";
import { hangarManufacturers, rollCrewPresence } from "./hangar.js";
import { inspire } from "./inheritance.js";
import { offerOf, runOptionalRace } from "./optional.js";
import { actionBlock } from "./rules.js";
import { applyOuting, applyRest, applyTraining } from "./training.js";
import { applyWorkshop, applyWorkshopVisit } from "./workshop.js";

export class InvalidInputError extends Error {}

/** What a caller can ask of `advanceSeason` besides the next state. */
export type AdvanceOptions = {
  /**
   * Receives the log of the input's race, goal or optional, if it runs one, run with detail "full"
   * (P7: the same state as without it): a viewer keeps it instead of running the race again
   * (ADR-0017, open decision 6). Called once in a race week, after the season has read the log
   * (even when the week then waits on an event); never in a week without a race. It must not throw.
   */
  readonly onGoalRace?: (log: RaceLog) => void;
};

function endSeason(ctx: SimContext, d: Draft, reason: "completed" | "goal-failed"): void {
  d.status = "ended";
  d.endReason = reason;
  d.grade = gradeFor(ctx, d);
  const reward = seasonFeathers(ctx, d.grade);
  d.wallet.feathers += reward;
  note(d, reason === "goal-failed" ? "log.goal.failed" : "log.season.end");
}

/**
 * Close the turn: race if due (in the position the week's input chose, ADR-0008), roll an event,
 * and either wait for the choice or move on.
 */
function closeTurn(
  ctx: SimContext,
  d: Draft,
  rng: Rng,
  input: RunInput,
  options: AdvanceOptions,
): void {
  const outcome =
    input.kind === "race:optional"
      ? runOptionalRace(ctx, d, input, rng, options.onGoalRace)
      : runGoalRace(ctx, d, inputPosition(input), options.onGoalRace);
  rollEvent(ctx, d, rng);
  if (d.pendingEvent) return; // the next input must be event:choose; the turn advances after it
  finishTurn(ctx, d, rng, outcome === "goal-failed");
}

function finishTurn(ctx: SimContext, d: Draft, rng: Rng, goalFailed: boolean): void {
  if (goalFailed) {
    endSeason(ctx, d, "goal-failed");
    return;
  }
  if (d.turn >= ctx.ruleset.season.turns) {
    endSeason(ctx, d, "completed");
    return;
  }
  d.turn += 1;
  delete d.lastRace;
  rollCrewPresence(ctx, d, rng);
  inspire(ctx, d);
}

/**
 * A state is only ever advanced by the ruleset it was started on (ADR-0006 D1): a saved v1 run
 * replays under v1 forever, and a context of another version is a caller's bug, not a rule.
 */
function checkRuleset(ctx: SimContext, state: SeasonState): void {
  if (state.rulesetVersion !== ctx.ruleset.version)
    throw new Error(
      `the state was played on ruleset ${state.rulesetVersion}, not ${ctx.ruleset.version}: use getRuleset(state.rulesetVersion)`,
    );
}

/**
 * The season reducer: pure, deterministic, `advanceSeason(ctx, state, input) → state'`.
 * The RNG for this step is derived from the seed and the number of inputs applied so far.
 */
export function advanceSeason(
  ctx: SimContext,
  state: SeasonState,
  input: RunInput,
  options: AdvanceOptions = {},
): SeasonState {
  checkRuleset(ctx, state);
  if (state.status === "ended") throw new InvalidInputError("season has ended");
  if (input.kind === "start") throw new InvalidInputError("season already started");
  if (input.kind === "workshop:visit") return visitWorkshop(ctx, state, input);
  const d = draft(state);
  const rng = rngForInput(d.seed, d.inputsApplied);
  d.inputsApplied += 1;

  if (d.pendingEvent) {
    if (input.kind !== "event:choose")
      throw new InvalidInputError("an event is pending: expected event:choose");
    if (ctx.content.getEvent(d.pendingEvent.eventId).options[input.option] === undefined)
      throw new InvalidInputError(`event ${d.pendingEvent.eventId} has no option ${input.option}`);
    resolveEvent(ctx, d, input.option, rng);
    const goalFailed = d.lastRace?.turn === d.turn && d.lastRace.outcome === "goal-failed";
    finishTurn(ctx, d, rng, goalFailed);
    return d;
  }
  if (input.kind === "event:choose") throw new InvalidInputError("no event is pending");
  checkPosition(ctx, d, input);
  checkCrew(ctx, d, input);
  checkOffer(ctx, d, input);

  applyAction(ctx, d, input, rng);
  closeTurn(ctx, d, rng, input, options);
  return d;
}

/**
 * ADR-0018: a workshop visit is no week. It takes no Rng and is not counted in `inputsApplied`, so
 * the week's draws (`seed/inputsApplied`) are the same with or without it; only a ruleset with
 * `workshopVisit` takes it, and an event pending waits for its choice as for any other input.
 */
function visitWorkshop(
  ctx: SimContext,
  state: SeasonState,
  input: Extract<RunInput, { kind: "workshop:visit" }>,
): SeasonState {
  if (!ctx.ruleset.season.workshopVisit)
    throw new InvalidInputError(`ruleset ${ctx.ruleset.version} has no workshop visit`);
  if (state.pendingEvent) throw new InvalidInputError("an event is pending: expected event:choose");
  const d = draft(state);
  applyWorkshopVisit(ctx, d, input);
  return d;
}

type ActionInput = Exclude<
  RunInput,
  { kind: "start" } | { kind: "event:choose" } | { kind: "workshop:visit" }
>;

/** A race position belongs to a goal race week (ADR-0008): any other week rejects it. */
function checkPosition(ctx: SimContext, s: SeasonState, input: RunInput): void {
  if (input.kind === "race:optional") return;
  if (inputPosition(input) !== undefined && !goalForTurn(ctx, s))
    throw new InvalidInputError(
      `turn ${s.turn} has no goal race: a position is only for a race week`,
    );
}

/** ADR-0045: an optional race is one the week offers, and an injured week cannot race it. */
function checkOffer(ctx: SimContext, s: SeasonState, input: RunInput): void {
  if (input.kind !== "race:optional") return;
  if (offerOf(ctx, s, input) === undefined)
    throw new InvalidInputError(
      `turn ${s.turn} does not offer an optional race on ${input.courseId}`,
    );
  if (actionBlock(ctx.ruleset, s, input.kind) === "injured")
    throw new InvalidInputError("she is injured: no optional race this week");
}

/** An outing goes with a crew of her hangar; any other name would earn a bond from nowhere. */
function checkCrew(ctx: SimContext, s: SeasonState, input: RunInput): void {
  if (input.kind !== "outing" || input.manufacturer === undefined) return;
  if (!hangarManufacturers(ctx, s).includes(input.manufacturer))
    throw new InvalidInputError(`outing: no wings of "${input.manufacturer}" in her hangar`);
}

/**
 * The turn's action: an injured turn rests whatever the input (recovering `−fatigueCost.rest`, no
 * draw); in v1 a training at `forcedRestAt` or more rests instead (`actionBlock`).
 */
function applyAction(ctx: SimContext, d: Draft, input: ActionInput, rng: Rng): void {
  d.log.push({ turn: d.turn, input, notes: [], deltas: {} });
  const block = actionBlock(ctx.ruleset, d, input.kind);

  if (block === "injured") {
    d.injuryTurns -= 1;
    note(d, "log.injured");
    changeFatigue(ctx, d, ctx.ruleset.season.fatigueCost.rest);
    return;
  }

  const forcedRest = block === "forced-rest";

  switch (input.kind) {
    case "train:agility":
    case "train:stamina":
    case "train:technique":
    case "train:risk-flight":
    case "train:simulator":
      if (forcedRest) applyRest(ctx, d, rng, true);
      else applyTraining(ctx, d, input.kind, rng);
      break;
    case "rest":
      applyRest(ctx, d, rng, false);
      break;
    case "outing":
      applyOuting(ctx, d, input.manufacturer);
      break;
    case "workshop":
      applyWorkshop(ctx, d, input.ops, rng);
      break;
    case "race:optional":
      break; // the race is the week: `closeTurn` runs it where a goal race runs
  }
}

/**
 * The state the race (goal or optional) of `advanceSeason(ctx, state, input)` runs on: `input` applied by the
 * same code with the same per-input Rng, stopped before the race. With `goalRaceSetup` or `optionalRaceSetup` it lets a
 * viewer rebuild that race exactly (docs/race-engine.md 21.2: the race takes no season draw).
 * Undefined when the input runs no race (an event choice, an ended season, no goal this turn).
 */
export function goalRaceState(
  ctx: SimContext,
  state: SeasonState,
  input: RunInput,
): SeasonState | undefined {
  checkRuleset(ctx, state);
  if (state.status === "ended" || state.pendingEvent) return undefined;
  if (input.kind === "start" || input.kind === "event:choose" || input.kind === "workshop:visit")
    return undefined;
  const d = draft(state);
  checkPosition(ctx, d, input); // the season rejects it, so the rebuild does too
  checkCrew(ctx, d, input);
  checkOffer(ctx, d, input);
  if (input.kind !== "race:optional" && !goalForTurn(ctx, d)) return undefined;
  const rng = rngForInput(d.seed, d.inputsApplied);
  d.inputsApplied += 1;
  applyAction(ctx, d, input, rng);
  return d;
}
