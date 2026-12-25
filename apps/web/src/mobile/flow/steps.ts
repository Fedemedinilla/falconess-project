/**
 * What a committed step did, read from its two states. Pure and text-free
 * (flow/imports.test.ts).
 */
import type { RaceResultEntry, SeasonState } from "@falconess/schema";
import type { WeekFxPart } from "../weekFx";

type StepStates = { readonly before: SeasonState; readonly after: SeasonState };

/** The race the step ran, goal or optional, if it ran one: the newest result. */
export function addedRace(step: StepStates): RaceResultEntry | undefined {
  return step.after.raceResults.length > step.before.raceResults.length
    ? step.after.raceResults.at(-1)
    : undefined;
}

/**
 * A goal week's step played its action's effects before the race: the menu shows the race's. An
 * optional race is the whole week (ADR-0045): everything it did shows after it.
 */
export function fxPart(step: StepStates): WeekFxPart {
  const race = addedRace(step);
  return race && !race.optional ? "race" : "all";
}
