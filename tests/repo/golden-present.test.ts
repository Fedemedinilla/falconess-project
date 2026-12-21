import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The golden comparisons skip themselves when their directory is missing
 * (`packages/sim/src/race/golden.test.ts`, `golden-v3.test.ts`, `golden-v4.test.ts`, `golden-v5.test.ts`: `describe.skipIf`), so a moved or
 * deleted directory would leave CI green with no race compared byte for byte. The repository has
 * to carry both, with their files.
 */
const ROOT = process.cwd();

describe("the golden files are in the repository", () => {
  for (const set of ["v1", "v3", "v4", "v5"])
    it(`tests/golden/${set} exists and holds its JSON files`, () => {
      const dir = join(ROOT, "tests/golden", set);
      expect(existsSync(dir), dir).toBe(true);
      const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")) : [];
      expect(files.length, dir).toBeGreaterThan(0);
    });

  it("no test run points the v1 comparisons elsewhere by default", () => {
    // FALCONESS_GOLDEN_DIR is for comparing a candidate by hand, never set in CI
    expect(process.env.FALCONESS_GOLDEN_DIR).toBeUndefined();
  });
});
