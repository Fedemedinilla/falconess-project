import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * CI gates that docs/race-engine.md requires (22, 24.3, 24.4). The race benchmark asserts the p95
 * budget (packages/sim/bench/race.bench.ts) only when `pnpm bench` runs, so CI must run it, in a
 * job of its own whose only failure mode is that gate.
 */
const ROOT = process.cwd();
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");

/** The `run:` commands of each job of a workflow (single-line `run:` steps only). */
function jobRuns(workflow: string): Map<string, string[]> {
  const jobs = new Map<string, string[]>();
  const lines = workflow.split("\n");
  let current: string[] | null = null;
  for (const line of lines.slice(lines.indexOf("jobs:") + 1)) {
    const job = /^ {2}([\w-]+):\s*$/.exec(line);
    if (job?.[1] !== undefined) {
      current = [];
      jobs.set(job[1], current);
      continue;
    }
    const run = /^\s+(?:- )?run:\s*(\S.*)$/.exec(line);
    if (run?.[1] !== undefined) current?.push(run[1].trim());
  }
  return jobs;
}

const CI = jobRuns(read(".github/workflows/ci.yml"));

/** The step that names the runner's CPU: GitHub's runners come in two speeds, ×1.8 apart. */
const RUNNER_CPU = 'echo "Runner CPU ·';

describe("CI workflow", () => {
  it("runs on pull requests and on every push to their base, playtest-ui, and to main", () => {
    // a PR is checked against the base of its own run: PRs merged one after another were never
    // checked together until a push run, and only the base's caches reach every PR (pnpm, Chromium)
    const workflow = read(".github/workflows/ci.yml");
    const on = workflow.slice(workflow.indexOf("\non:"), workflow.indexOf("\npermissions:"));
    expect(on).toMatch(/\n {2}pull_request:/);
    const branches = /\n {2}push:\n {4}branches: \[([^\]]*)\]/.exec(on)?.[1] ?? "";
    expect(branches.split(",").map((b) => b.trim())).toEqual(
      expect.arrayContaining(["main", "playtest-ui"]),
    );
  });

  it("runs lint, typecheck, test and content validation", () => {
    const verify = CI.get("verify") ?? [];
    for (const cmd of ["pnpm lint", "pnpm typecheck", "pnpm test", "pnpm content:validate"])
      expect(verify).toContain(cmd);
  });

  it("runs the race benchmark, whose canyon p95 must stay under 5 ms (spec 22: CI fails above it)", () => {
    expect([...CI.values()].flat()).toContain("pnpm bench");
  });

  it("gives the benchmark its own job that runs nothing else but the install (and names its CPU)", () => {
    const bench = CI.get("bench") ?? [];
    expect(
      bench.filter((cmd) => !cmd.startsWith("pnpm install") && !cmd.startsWith(RUNNER_CPU)),
    ).toEqual(["pnpm bench"]);
    expect(CI.get("verify")).not.toContain("pnpm bench");
  });

  it("names the runner's CPU in every job whose result depends on time", () => {
    for (const job of ["verify", "bench", "batch-smoke", "e2e"])
      expect(
        (CI.get(job) ?? []).some((cmd) => cmd.startsWith(RUNNER_CPU)),
        job,
      ).toBe(true);
  });

  it("has the bench write its numbers to the job summary before the gate", () => {
    const bench = read("packages/sim/bench/race.bench.ts");
    expect(bench).toContain("GITHUB_STEP_SUMMARY");
    expect(bench.indexOf("jobSummary(rows)")).toBeLessThan(
      bench.indexOf("toBeLessThan(BUDGET_MS)"),
    );
  });

  it("runs the 1000-race batch smoke in a job of its own, with CI's margin: 12 s, not 6 (24.4, ADR-0023)", () => {
    const smoke = [...CI.entries()].filter(([, runs]) =>
      runs.some((cmd) => cmd.startsWith("pnpm sim:batch")),
    );
    expect(smoke.map(([job]) => job)).toEqual(["batch-smoke"]);
    const cmd = smoke[0]?.[1].find((c) => c.startsWith("pnpm sim:batch")) ?? "";
    expect(cmd).toMatch(/--runs 1000\b/);
    expect(cmd).toMatch(/--max-wall-ms 12000\b/);
  });

  it("gives the bench CI's margin: its p95 gate at 10 ms on GitHub's runners, 5 ms elsewhere (ADR-0023)", () => {
    const workflow = read(".github/workflows/ci.yml");
    const bench = workflow.slice(
      workflow.indexOf("\n  bench:"),
      workflow.indexOf("\n  batch-smoke:"),
    );
    expect(bench).toMatch(/BENCH_BUDGET_MS: "10"/);
    expect(read("packages/sim/bench/race.bench.ts")).toMatch(/BENCH_BUDGET_MS/);
  });

  it("keeps the balance workflow", () => {
    expect(existsSync(join(ROOT, ".github/workflows/balance.yml"))).toBe(true);
    expect(read(".github/workflows/balance.yml")).toContain("pnpm balance:barandas");
  });
});

describe("balance workflow: the eight guardrails of race v3 (ADR-0010)", () => {
  const balance = read(".github/workflows/balance.yml");
  const lines = balance.split("\n");
  const runs = [...jobRuns(balance).values()].flat();

  /** The `paths:` entries of one trigger (`pull_request` or `push`). */
  function paths(trigger: string): string[] {
    const start = lines.indexOf(`  ${trigger}:`);
    const out: string[] = [];
    for (const line of lines.slice(start + 1)) {
      if (/^ {2}\S/.test(line)) break;
      const entry = /^ {6}- "([^"]+)"$/.exec(line);
      if (entry?.[1] !== undefined) out.push(entry[1]);
    }
    return out;
  }

  it("runs on every PR and push that touches an input of the guardrails, on the PRs' base too", () => {
    const inputs = [
      "packages/sim/**",
      "packages/content/**",
      "packages/rng/**",
      "packages/schema/src/**",
      "apps/cli/src/balance/**",
      "apps/cli/src/balance-barandas.ts",
      "apps/cli/src/policy.ts",
      ".github/workflows/balance.yml",
    ];
    for (const trigger of ["pull_request", "push"])
      expect(paths(trigger)).toEqual(expect.arrayContaining(inputs));
    expect(paths("push")).toEqual(paths("pull_request"));
    expect(balance).toMatch(/branches: \[[^\]]*playtest-ui[^\]]*\]/);
  });

  it("skips a change to text, scenes or chat alone: no guardrail reads them", () => {
    for (const dir of ["text", "story", "chat"]) {
      expect(existsSync(join(ROOT, "packages/content", dir))).toBe(true);
      for (const trigger of ["pull_request", "push"]) {
        const list = paths(trigger);
        // a negative pattern only excludes what a positive one before it matched
        expect(list.indexOf(`!packages/content/${dir}/**`)).toBeGreaterThan(
          list.indexOf("packages/content/**"),
        );
        expect(list.indexOf("packages/content/**")).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("measures the guardrails in full, not the old S1-S8 metrics, and fails when one fails", () => {
    const cmd = runs.filter((r) => r.startsWith("pnpm balance:barandas"));
    expect(cmd.length).toBeGreaterThan(0);
    for (const c of cmd) expect(c).not.toContain("--quick");
    expect(runs.some((r) => r.startsWith("pnpm sim:batch"))).toBe(false);
    expect(balance).not.toContain("--fail-on-verdict");
    expect(balance).not.toContain("continue-on-error: true\n        run: pnpm balance:barandas");
  });

  it("reports B7 without gating it: CI's runners are not a quiet machine (ADR-0023)", () => {
    for (const c of runs.filter((r) => r.startsWith("pnpm balance:barandas")))
      expect(c).toMatch(/--report-only B7\b/);
  });

  it("lets the label balance-adr report without failing (an ADR moves a threshold)", () => {
    expect(balance).toContain("contains(github.event.pull_request.labels.*.name, 'balance-adr')");
    expect(balance).toMatch(/types: \[[^\]]*labeled[^\]]*unlabeled/);
  });

  it("keeps the measurement cache between runs and names the runner's CPU", () => {
    expect(balance).toContain("actions/cache/restore@v4");
    expect(balance).toContain("actions/cache/save@v4");
    expect(balance).toContain("out/barandas/cache");
    expect(runs.some((cmd) => cmd.startsWith(RUNNER_CPU))).toBe(true);
  });
});
