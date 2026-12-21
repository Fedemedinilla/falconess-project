import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * A test left out stays in sight (audit of 2026-12-05, PR «tests saltados»): nothing focused, no
 * skip for good, and every conditional skip or todo is listed in KNOWN with what keeps it honest,
 * so a new one fails here until it is added with its guard. A skip that hides a missing file is
 * how 13 v3 golden files went unchecked with CI green (#95).
 */

const ROOT = join(import.meta.dirname, "../..");
const TEST_FILE = /\.(?:test|spec|bench)\.(?:ts|tsx|mts)$/;
const SKIP_DIRS = new Set([
  "node_modules",
  "dist",
  "dist-gm",
  "dist-artifact",
  "dist-demo",
  ".work",
]);

/** Every test, spec and bench file of the workspace. */
function testFiles(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith(".") || SKIP_DIRS.has(e.name)) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...testFiles(p));
    else if (TEST_FILE.test(e.name)) out.push(p);
  }
  return out;
}

/** The code of a file without its comments (a doc that names `describe.skipIf` is not a skip). */
function code(file: string): string {
  return readFileSync(file, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
}

/** A focused test, or one skipped whatever happens (a title or `true` first, or no argument). */
const FORBIDDEN: readonly RegExp[] = [
  /\.only\s*\(/,
  /\.(?:skip|fixme)\s*\(\s*(?:\)|true\b|["'`])/,
  /\bx(?:it|test|describe)\s*\(/,
];
/** A skip that depends on something, or a test written down for later. */
const CONDITIONAL = /\.(?:skipIf|runIf|skip|fixme|todo)\s*\(/g;

/** Every conditional skip and todo, by file: how many, and what keeps it honest. */
const KNOWN: Record<string, { count: number; guard: string }> = {
  "packages/sim/src/race/golden.test.ts": {
    count: 1,
    guard: "tests/repo/golden-present.test.ts requires tests/golden/v1 (#95)",
  },
  "packages/sim/src/race/golden-v3.test.ts": {
    count: 1,
    guard: "tests/repo/golden-present.test.ts requires tests/golden/v3 (#95)",
  },
  "packages/sim/src/race/golden-v4.test.ts": {
    count: 1,
    guard: "tests/repo/golden-present.test.ts requires tests/golden/v4 (#95)",
  },
  "packages/sim/src/race/golden-v5.test.ts": {
    count: 1,
    guard: "tests/repo/golden-present.test.ts requires tests/golden/v5 (ADR-0033 §2)",
  },
  "apps/web/src/mobile/flow/walk-v2.test.ts": {
    count: 1,
    guard: "CI's verify job runs `pnpm test` with FLOW_WALKS=all (tests/repo/ci.test.ts)",
  },
  "apps/web/e2e/week.spec.ts": {
    count: 2,
    guard: "skipped only while no event of the kind plays on the season's ruleset (`eventsOn`)",
  },
  "packages/sim/tests/economy.test.ts": {
    count: 1,
    guard: "BRIEF §9 invariant 5, deferred with multiplayer (ADR-0001)",
  },
};

describe("tests left out", () => {
  const files = ["apps", "packages", "tests"].flatMap((d) => testFiles(join(ROOT, d)));

  it("finds the test files", () => {
    expect(files.length).toBeGreaterThan(100);
    expect(files.map((f) => relative(ROOT, f))).toContain("tests/repo/skips.test.ts");
  });

  it("has no focused test and no test skipped for good", () => {
    const found: string[] = [];
    for (const f of files) {
      const lines = code(f).split("\n");
      lines.forEach((line, i) => {
        if (FORBIDDEN.some((re) => re.test(line)))
          found.push(`${relative(ROOT, f)}:${i + 1}: ${line.trim()}`);
      });
    }
    expect(found).toEqual([]);
  });

  it("runs in CI the walks that FLOW_WALKS gates (walk-v2 skips without it)", () => {
    const ci = readFileSync(join(ROOT, ".github/workflows/ci.yml"), "utf8");
    const verify = ci.slice(ci.indexOf("\n  verify:"), ci.indexOf("\n  bench:"));
    expect(verify).toMatch(/\n {6}- run: pnpm test\n {8}env:\n {10}FLOW_WALKS: all\n/);
  });

  it("lists every conditional skip and todo with its guard", () => {
    const seen: Record<string, number> = {};
    for (const f of files) {
      const n = code(f).match(CONDITIONAL)?.length ?? 0;
      if (n > 0) seen[relative(ROOT, f)] = n;
    }
    const known = Object.fromEntries(Object.entries(KNOWN).map(([f, k]) => [f, k.count]));
    expect(seen).toEqual(known);
  });
});
