import type { ContentIndex, Course, RaceLog, Slug } from "@falconess/schema";
import { RULESET_V5 } from "../rulesets/index.js";
import { simulateRace } from "./engine.js";
import { PEREGRINA } from "./golden.js";
import { CATALOGUE, equalField, type GoldenV3Scenario, goalFieldV3, SETUPS } from "./golden-v3.js";

/**
 * The golden races of ruleset v5 (ADR-0033 §2): the twelve scenarios of the v3 and v4 goldens
 * (one per catalogue track around a Falconess at turn 46, and the guardrails' equal field on
 * three tracks), run under ruleset v5 with `detail: "full"` on the v5's season content, so its
 * own tracks (ADR-0032) race, and frozen byte for byte in `tests/golden/v5/<name>.json`
 * (`pnpm golden:update -- --set v5 --yes`, with an ADR). The v3 and v4 goldens stay as they are.
 */
export type GoldenV5Scenario = GoldenV3Scenario;

/** The twelve v5 golden races, in file order. */
export const GOLDEN_V5_SCENARIOS: readonly GoldenV5Scenario[] = [
  ...CATALOGUE.map((courseId, k) => {
    const f = SETUPS[k % SETUPS.length] ?? PEREGRINA;
    const name = `v5-${String(k + 1).padStart(2, "0")}-${courseId}-${f.id}`;
    return {
      name,
      courseId,
      seed: `golden-v5/${name}`,
      summary: `generateField at turn 46 around ${f.id} on her signature frame`,
      entries: goalFieldV3(f, RULESET_V5),
    };
  }),
  ...(["sprint", "ridge", "crossing"] as const).map((courseId, k) => {
    const name = `v5-${String(k + 10).padStart(2, "0")}-${courseId}-equal`;
    return {
      name,
      courseId,
      seed: `golden-v5/${name}`,
      summary: "the guardrails' equal field: 2 per position, every wing, letters B",
      entries: equalField,
    };
  }),
];

/**
 * Run a v5 scenario with `detail: "full"`. `content` is the v5's season content and `courseOf`
 * resolves its tracks, the v5's own versions first (`loadSeasonContent("v5").getCourse`).
 */
export function runGoldenV5Scenario(
  content: ContentIndex,
  courseOf: (id: Slug) => Course,
  s: GoldenV5Scenario,
): RaceLog {
  const course = courseOf(s.courseId);
  return simulateRace(RULESET_V5, s.entries(content, course, s.seed), course, s.seed, {
    detail: "full",
  });
}
