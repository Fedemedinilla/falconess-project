import { createHash } from "node:crypto";
import { loadCatalogueCourses, loadContent } from "@falconess/content";
import { describe, expect, it } from "vitest";
import { RULESET_V5 } from "../rulesets/index.js";
import { simulateRace } from "./engine.js";
import { canonicalJson } from "./golden.js";
import { GOLDEN_V4_SCENARIOS } from "./golden-v4.js";

/**
 * Until the v5 has golden files (F-10.9), this digest pins its full logs: the twelve golden
 * scenarios of the v4 run under ruleset v5 with `detail: "full"`. A speed-up of the engine
 * (F-10 step 5, runnerTick) must leave it as it is. A balance change of the v5 moves it on
 * purpose: then write the new value in the same PR, next to its guardrail report.
 */
// F-10 step 3a (ADR-0029 §P6): the stalk pace and the hold's hpPm moved it on purpose.
// F-10 paso 3b.2 (ADR-0032 §5): the lead and pack pace moved it on purpose (it runs the shared
// tracks, not the v5's own).
const V5_DIGEST = "d4a1bad4a27b8b91";

const content = loadContent();
const catalogue = new Map(loadCatalogueCourses().map((c) => [c.id, c]));
const courseOf = (id: string) => catalogue.get(id) ?? content.getCourse(id);

function digest(): string {
  const h = createHash("sha256");
  for (const s of GOLDEN_V4_SCENARIOS) {
    const course = courseOf(s.courseId);
    const seed = s.seed.replace("golden-v4/", "digest-v5/");
    const log = simulateRace(RULESET_V5, s.entries(content, course, seed), course, seed, {
      detail: "full",
    });
    expect(log.rulesetVersion).toBe("v5");
    h.update(canonicalJson(log));
  }
  return h.digest("hex").slice(0, 16);
}

describe("v5 full logs (F-10 step 5)", () => {
  it("match the pinned digest", () => {
    expect(digest()).toBe(V5_DIGEST);
  });
});
