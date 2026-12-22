import { loadSeasonContent } from "@falconess/content";
import type { RaceLog } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { RULESET_V2, RULESET_V4, RULESET_V5, type Ruleset } from "../rulesets/index.js";
import { simulateRace, simulateRaceReversed } from "./engine.js";
import { buildCourseGeometry } from "./geometry.js";
import { canonicalJson } from "./golden.js";
import { GOLDEN_V5_SCENARIOS } from "./golden-v5.js";
import { createRaceArena } from "./state.js";

/**
 * How a race is run never changes it (P1 and P7 of docs/race-engine.md 24.2), on the ruleset the
 * game plays. engine.test.ts and state.test.ts prove it on the v1 family, where nobody flies: the
 * columns of flight, lines and dirty air are never read there. The guardrails run v2 to v5 through
 * one shared arena (apps/cli/src/balance/field.ts), so a column that the reset forgets would make
 * B1-B6 depend on the order of the races. Audit of 2026-12-22.
 */
const content = loadSeasonContent("v5");

/** What the detail mode may drop: the flight plan of each runner, only written with "full". */
const derivedWithoutPlan = (log: RaceLog) => log.derived.map(({ flightPlan: _, ...rest }) => rest);

describe("a v5 race does not depend on how it is run", () => {
  // one arena for the whole file, as in a guardrails run
  const arena = createRaceArena();
  for (const s of GOLDEN_V5_SCENARIOS)
    describe(s.name, () => {
      const course = content.getCourse(s.courseId);
      const entries = s.entries(content, course, s.seed);
      const run = (opts?: Parameters<typeof simulateRace>[4]) =>
        simulateRace(RULESET_V5, entries, course, s.seed, opts);

      it("a used arena, a cached geometry, the entry order", () => {
        const before = JSON.stringify([entries, course]);
        const fresh = canonicalJson(run());
        // what the arena held before: a race under each engine the guardrails share it with
        const others: readonly Ruleset[] = [RULESET_V2, RULESET_V4];
        for (const R of others)
          simulateRace(R, entries, course, `${s.seed}/before`, { arena, detail: "results" });
        const geometry = buildCourseGeometry(RULESET_V5, course);
        const reversed = [...entries].reverse();
        const reused = simulateRace(RULESET_V5, reversed, course, s.seed, { arena, geometry });
        expect(canonicalJson(reused) === fresh).toBe(true);
        // and it never writes on its entries or its course
        expect(JSON.stringify([entries, course])).toBe(before);
      });

      it("the order the lanes are updated in", () => {
        const b = simulateRaceReversed(RULESET_V5, entries, course, s.seed);
        expect(JSON.stringify(b.results)).toBe(JSON.stringify(run().results));
      });

      it("the detail mode: the same results and derived, but for the flight plan", () => {
        const full = run();
        const lean = run({ detail: "results" });
        expect(JSON.stringify(lean.results)).toBe(JSON.stringify(full.results));
        expect(lean.derived.every((d) => d.flightPlan === undefined)).toBe(true);
        expect(JSON.stringify(derivedWithoutPlan(lean))).toBe(
          JSON.stringify(derivedWithoutPlan(full)),
        );
      });
    });
});
