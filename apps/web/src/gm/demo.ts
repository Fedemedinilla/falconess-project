import { type DemoRace, demoRace } from "@falconess/race-view";
import {
  CURRENT_RULESET,
  freezeEntry,
  generateField,
  neutralFixtureEntry,
  simulateRace,
} from "@falconess/sim";
import { simContext } from "../content/load";
import { DEMO_RACES } from "../race/demo";

const engine = { freezeEntry, generateField, neutralFixtureEntry, simulateRace };

/**
 * Peregrina in the Sprint. The Demo's two, 7100 (she wins) and 19028 (she loses), are the recorded
 * ones; any other seed runs the same recipe with today's content.
 */
export const sprintDemo = (seed = 7100): DemoRace =>
  seed === 7100 || seed === 19028
    ? DEMO_RACES[seed]()
    : demoRace(engine, simContext(CURRENT_RULESET.version), "peregrina", "sprint", seed);
