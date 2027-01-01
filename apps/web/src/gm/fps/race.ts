import {
  FLIGHT_PHASE,
  flightModel,
  positionAt,
  presentationClock,
  rowAtTime,
  skillMoments,
} from "@falconess/race-view";
import { pageLabels } from "../../race/RaceReplay";
import { reducedMotion } from "../../ui/useMedia";
import { sprintDemo } from "../demo";
import { PART, type Part } from "./frames";

/** Seconds of race kept after a measurement, so it does not start over in the middle. */
const SPARE_S = 3;

/** The race, always the same one: the Demo's that Peregrina wins, `demo-sprint-7100`. */
export function theRace() {
  const { name, log, player } = sprintDemo();
  const model = flightModel(log);
  const her = model?.tracks[player];
  if (model === null || her === undefined) return undefined;
  // from the log: her dive with its surge, and the rest of the final up to her finish
  const parts = Array.from({ length: model.rows + 1 }, (_, row): Part => {
    const phase = her.phase[row];
    if (phase === FLIGHT_PHASE.dive || phase === FLIGHT_PHASE.surge) return PART.dive;
    const final = positionAt(her, row) >= model.finalStartMm && row <= her.finishRow;
    return final ? PART.home : PART.rest;
  });
  /** The row that leaves `ms` of race, and a little more, up to the end. */
  const startRow = (ms: number, rowsPerSecond: number) => {
    const clock = presentationClock(model, {
      lane: player,
      playerLane: player,
      skills: skillMoments(log, pageLabels().skillTier),
      pace: "normal",
      speed: 1,
      slow: true,
      reduced: reducedMotion(),
      rowsPerSecond,
    });
    return Math.floor(rowAtTime(clock, clock.duration - ms / 1000 - SPARE_S));
  };
  return { name, log, rows: model.rows, parts, startRow };
}
export type Race = NonNullable<ReturnType<typeof theRace>>;
