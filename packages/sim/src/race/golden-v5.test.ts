import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCalendar, loadSeasonContent } from "@falconess/content";
import { RaceLog } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { canonicalJson, goldenDiffHint } from "./golden.js";
import { GOLDEN_V5_SCENARIOS, runGoldenV5Scenario } from "./golden-v5.js";

/**
 * The v5 golden logs (ADR-0033 §2): each scenario of `golden-v5.ts` runs with detail "full" on
 * the v5's season content (its own tracks, ADR-0032) and its canonical JSON must equal
 * `tests/golden/v5/<name>.json` byte for byte. The lead writes them with
 * `pnpm golden:update -- --set v5 --yes` and an ADR.
 */
const content = loadSeasonContent("v5");
const courseOf = (id: string) => content.getCourse(id);
const DIR = fileURLToPath(new URL("../../../../tests/golden/v5/", import.meta.url));
const run = (s: (typeof GOLDEN_V5_SCENARIOS)[number]) =>
  canonicalJson(runGoldenV5Scenario(content, courseOf, s));

describe("v5 golden scenarios (ADR-0033 §2)", () => {
  it("are twelve, one per catalogue track plus three equal fields, with unique seeds", () => {
    expect(GOLDEN_V5_SCENARIOS).toHaveLength(12);
    const names = GOLDEN_V5_SCENARIOS.map((s) => s.name);
    expect([...names].sort()).toEqual(names);
    expect(new Set(GOLDEN_V5_SCENARIOS.map((s) => s.seed)).size).toBe(12);
    for (const id of loadCalendar("v5").catalogue)
      expect(GOLDEN_V5_SCENARIOS.some((s) => s.courseId === id)).toBe(true);
  });

  it("race the v5's own tracks where it has them", () => {
    const own = new Map((loadCalendar("v5").courses ?? []).map((c) => [c.id, c.version]));
    expect(own.size).toBeGreaterThan(0);
    for (const s of GOLDEN_V5_SCENARIOS) {
      const log = RaceLog.parse(JSON.parse(run(s)));
      expect(log.rulesetVersion).toBe("v5");
      expect(log.courseVersion).toBe(own.get(s.courseId) ?? courseOf(s.courseId).version);
    }
  });

  it("log flight and skills", () => {
    const kinds = new Set<string>();
    for (const s of GOLDEN_V5_SCENARIOS)
      for (const e of RaceLog.parse(JSON.parse(run(s))).events ?? []) kinds.add(e.kind);
    for (const k of ["takeoff", "diveStart", "dive", "touchdown", "lineSwitch", "hpHit"])
      expect(kinds, k).toContain(k);
  });

  it("run twice to the same bytes", () => {
    for (const s of GOLDEN_V5_SCENARIOS) expect(run(s)).toBe(run(s));
  });

  describe.skipIf(!existsSync(DIR))("match tests/golden/v5 byte for byte", () => {
    it("has a file for every scenario and no stale file", () => {
      const files = readdirSync(DIR)
        .filter((f) => f.endsWith(".json"))
        .sort();
      expect(files).toEqual(GOLDEN_V5_SCENARIOS.map((s) => `${s.name}.json`).sort());
    });
    for (const s of GOLDEN_V5_SCENARIOS)
      it(s.name, () => {
        const want = readFileSync(join(DIR, `${s.name}.json`), "utf8");
        const got = run(s);
        if (got !== want) expect.fail(`${s.name}: ${goldenDiffHint(want, got)}`);
      });
  });
});
