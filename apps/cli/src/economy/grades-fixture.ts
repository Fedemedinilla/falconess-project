/**
 * Rewrites `grades.json`, the grade distributions `pnpm econ:sim` draws seasons from:
 * `pnpm exec tsx apps/cli/src/economy/grades-fixture.ts -- --runs 200`. It plays the same seasons
 * as `pnpm sim:season-batch -- --runs 200 [--policy stat-baja]` (seeds `batch-<i>`, the reference
 * hangar, the current ruleset) and keeps each Falconess's grade counts per policy.
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Grade } from "@falconess/schema";
import { argRuleset, argString, parseArgs, seasonContext } from "../args.js";
import { POLICIES, REFERENCE_HANGAR } from "../policy.js";
import { runSeasonBatch } from "../season-batch.js";
import { GRADES, type GradeFixture } from "./model.js";

const FIXTURE_POLICIES = ["referencia", "stat-baja"] as const;

const args = parseArgs(process.argv.slice(2));
const runs = Number.parseInt(argString(args, "runs", "200"), 10);
const ctx = seasonContext(argRuleset(args));
const fixture: GradeFixture = {
  command: `pnpm sim:season-batch -- --runs ${runs} [--policy stat-baja]`,
  ruleset: ctx.ruleset.version,
  runs,
  policies: {},
};
for (const policy of FIXTURE_POLICIES) {
  const per: Record<string, Record<Grade, number>> = {};
  for (const id of ctx.content.falconess.keys()) {
    const s = runSeasonBatch(ctx, id, runs, REFERENCE_HANGAR, POLICIES[policy], "batch");
    per[id] = Object.fromEntries(GRADES.map((g) => [g, s.grades[g] ?? 0])) as Record<Grade, number>;
  }
  fixture.policies[policy] = per;
}
const out = fileURLToPath(new URL("./grades.json", import.meta.url));
writeFileSync(out, `${JSON.stringify(fixture, null, 2)}\n`);
console.log(`wrote ${out}`);
