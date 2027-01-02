import type { DemoRace } from "@falconess/race-view";
import won from "./demo-sprint-7100.json?raw";
import lost from "./demo-sprint-19028.json?raw";

/**
 * The Demo's two races, recorded (`docs/design/carrera-grafica.md` §9): Peregrina in the Sprint of
 * the v5, one she wins from the back and one she loses by a hundredth. They are read, never run:
 * the balance can move on and these stay (`apps/web/scripts/demo-races.ts` recorded them).
 */
const read = (text: string): (() => DemoRace) => {
  let race: DemoRace | undefined;
  return () => {
    race ??= JSON.parse(text) as DemoRace;
    return race;
  };
};

/** By their seed: 7100, the one she wins, and 19028, the one she loses. */
export const DEMO_RACES: Readonly<Record<7100 | 19028, () => DemoRace>> = {
  7100: read(won),
  19028: read(lost),
};
