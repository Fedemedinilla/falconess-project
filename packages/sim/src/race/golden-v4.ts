import type { ContentIndex, Course, RaceLog, Slug } from "@falconess/schema";
import { RULESET_V4 } from "../rulesets/index.js";
import { simulateRace } from "./engine.js";
import { PEREGRINA } from "./golden.js";
import { CATALOGUE, equalField, type GoldenV3Scenario, goalFieldV3, SETUPS } from "./golden-v3.js";

/**
 * The golden races of ruleset v4 (ADR-0027): the twelve scenarios of the v3 goldens
 * (`golden-v3.ts`: one per catalogue track around a Falconess at turn 46, and the guardrails'
 * equal field on three tracks), run under ruleset v4 with `detail: "full"` and frozen byte for
 * byte in `tests/golden/v4/<name>.json` (`pnpm golden:update -- --set v4 --yes`, with an ADR).
 * The v3 goldens stay as they are.
 */
export type GoldenV4Scenario = GoldenV3Scenario;

/** The twelve v4 golden races, in file order. */
export const GOLDEN_V4_SCENARIOS: readonly GoldenV4Scenario[] = [
  ...CATALOGUE.map((courseId, k) => {
    const f = SETUPS[k % SETUPS.length] ?? PEREGRINA;
    const name = `v4-${String(k + 1).padStart(2, "0")}-${courseId}-${f.id}`;
    return {
      name,
      courseId,
      seed: `golden-v4/${name}`,
      summary: `generateField at turn 46 around ${f.id} on her signature frame`,
      entries: goalFieldV3(f, RULESET_V4),
    };
  }),
  ...(["sprint", "ridge", "crossing"] as const).map((courseId, k) => {
    const name = `v4-${String(k + 10).padStart(2, "0")}-${courseId}-equal`;
    return {
      name,
      courseId,
      seed: `golden-v4/${name}`,
      summary: "the guardrails' equal field: 2 per position, every wing, letters B",
      entries: equalField,
    };
  }),
];

/** Run a v4 scenario with `detail: "full"`; `courseOf` resolves the catalogue tracks. */
export function runGoldenV4Scenario(
  content: ContentIndex,
  courseOf: (id: Slug) => Course,
  s: GoldenV4Scenario,
): RaceLog {
  const course = courseOf(s.courseId);
  return simulateRace(RULESET_V4, s.entries(content, course, s.seed), course, s.seed, {
    detail: "full",
  });
}
