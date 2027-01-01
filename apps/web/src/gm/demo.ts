import { demoRace } from "@falconess/race-view";
import {
  CURRENT_RULESET,
  freezeEntry,
  generateField,
  neutralFixtureEntry,
  simulateRace,
} from "@falconess/sim";
import { simContext } from "../content/load";

const engine = { freezeEntry, generateField, neutralFixtureEntry, simulateRace };

/** The Demo's race with a seed: Peregrina in the Sprint. She wins with the first one, 7100. */
export const sprintDemo = (seed = 7100) =>
  demoRace(engine, simContext(CURRENT_RULESET.version), "peregrina", "sprint", seed);
