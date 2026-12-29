import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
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

  it("runs in full on every push that touches an input of the guardrails, on the PRs' base too", () => {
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
    expect(paths("push")).toEqual(expect.arrayContaining(inputs));
    expect(balance).toMatch(/branches: \[[^\]]*playtest-ui[^\]]*\]/);
  });

  it("starts on every PR (no paths: a check that never starts stays pending) and runs only with the label balance", () => {
    // 2026-12-11 (CI minutes): a PR runs the full guardrails only when labeled `balance` (or
    // `balance-adr`); otherwise the job is skipped by its `if:`, which a required check counts as passed
    expect(paths("pull_request")).toEqual([]);
    const job = balance.slice(balance.indexOf("\n  barandas:"));
    const cond = /\n {4}if: >-\n((?: {6}.*\n)+)/.exec(job)?.[1] ?? "";
    expect(cond).toContain("github.event_name != 'pull_request'");
    expect(cond).toContain("contains(github.event.pull_request.labels.*.name, 'balance')");
    expect(cond).toContain("contains(github.event.pull_request.labels.*.name, 'balance-adr')");
    // another label being added or removed does not re-run it
    expect(cond).toContain("github.event.label.name == 'balance'");
  });

  it("never lets an event for another label cancel a full run in progress", () => {
    const group = /concurrency:\n {2}group: (.*)\n/.exec(balance)?.[1] ?? "";
    expect(group).toContain("github.event.label.name");
    expect(group).toContain("github.run_id");
  });

  it("skips a change to text, scenes or chat alone: no guardrail reads them", () => {
    for (const dir of ["text", "story", "chat"]) {
      expect(existsSync(join(ROOT, "packages/content", dir))).toBe(true);
      for (const trigger of ["push"]) {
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

  it("gates B7 on CI's runners too: its ratio against v2 does not depend on the machine (ADR-0030)", () => {
    const barandas = runs.filter((r) => r.startsWith("pnpm balance:barandas"));
    expect(barandas.length).toBeGreaterThan(0);
    for (const c of barandas) expect(c).not.toMatch(/--report-only\S*\s+\S*B7\b/);
  });

  it("lets the label balance-adr report without failing (an ADR moves a threshold)", () => {
    expect(balance).toContain("contains(github.event.pull_request.labels.*.name, 'balance-adr')");
    expect(balance).toMatch(/types: \[[^\]]*labeled[^\]]*unlabeled/);
  });

  it("keeps the measurement cache between runs and names the runner's CPU", () => {
    expect(balance).toContain("uses: actions/cache/restore@");
    expect(balance).toContain("uses: actions/cache/save@");
    expect(balance).toContain("out/barandas/cache");
    expect(runs.some((cmd) => cmd.startsWith(RUNNER_CPU))).toBe(true);
  });
});

/** Every workflow of the repository. */
const WORKFLOWS = ["ci.yml", "balance.yml", "demo.yml", "audit.yml"].map((name) => ({
  name,
  text: read(`.github/workflows/${name}`),
}));

describe("actions pinned by commit (owner 2026-12-28)", () => {
  // a tag can be moved to other code; a commit cannot. The comment says which version it is
  it.each(WORKFLOWS)("$name names every action by its SHA, with its version", ({ text }) => {
    const uses = [...text.matchAll(/^\s*(?:- )?uses:\s*(.+)$/gm)].map((m) => m[1] ?? "");
    expect(uses.length).toBeGreaterThan(0);
    expect(uses.filter((u) => !/^[\w./-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/.test(u))).toEqual([]);
  });
});

describe("CI minutes (2026-12-11): the heavy jobs run less often, no check is switched off", () => {
  const workflow = read(".github/workflows/ci.yml");
  /** The text of one job of ci.yml, up to the next job. */
  const job = (name: string) => {
    const start = workflow.indexOf(`\n  ${name}:`);
    const next = workflow.slice(start + 1).search(/\n {2}[\w-]+:\s*\n/);
    return next < 0 ? workflow.slice(start) : workflow.slice(start, start + 1 + next);
  };

  it("keeps no artifact more than 14 days", () => {
    for (const { name, text } of WORKFLOWS) {
      const uploads = text.split("actions/upload-artifact@").length - 1;
      const days = [...text.matchAll(/retention-days: (\d+)/g)].map((m) => Number(m[1]));
      expect(days.length, name).toBe(uploads);
      for (const d of days) expect(d, name).toBeLessThanOrEqual(14);
    }
  });

  it("always runs verify: lint, typecheck, the tests (purity and goldens included) and content", () => {
    expect(job("verify")).not.toMatch(/\n {4}if:/);
    expect(job("verify")).not.toMatch(/\n {4}needs:/);
    expect(job("barandas-quick")).not.toMatch(/\n {4}if:/);
  });

  it("runs bench and batch-smoke on a PR only when it touches the engine's packages, always on push", () => {
    for (const name of ["bench", "batch-smoke"]) {
      const text = job(name);
      expect(text, name).toMatch(/\n {4}needs: verify\n/);
      expect(text, name).toContain(
        "!cancelled() && (github.event_name != 'pull_request' || needs.verify.outputs.sim != 'false') }}",
      );
    }
  });

  it("runs e2e on a PR only when it touches what the page is built from, always on push", () => {
    const text = job("e2e");
    expect(text).toMatch(/\n {4}needs: verify\n/);
    expect(text).toContain(
      "!cancelled() && (github.event_name != 'pull_request' || needs.verify.outputs.web != 'false') }}",
    );
  });

  it("has verify publish which conditional jobs a PR needs", () => {
    const text = job("verify");
    expect(text).toMatch(/sim: \$\{\{ steps\.paths\.outputs\.sim \}\}/);
    expect(text).toMatch(/web: \$\{\{ steps\.paths\.outputs\.web \}\}/);
    expect(text).toContain("bash .github/scripts/ci-paths.sh");
  });

  it("publishes the demo only when the page or what it is built from changes", () => {
    const demo = read(".github/workflows/demo.yml");
    const push = demo.slice(demo.indexOf("\n  push:"), demo.indexOf("\n  workflow_dispatch:"));
    for (const path of [
      "apps/web/**",
      "packages/**",
      "pnpm-lock.yaml",
      ".github/workflows/demo.yml",
    ])
      expect(push).toContain(`"${path}"`);
    expect(push).not.toContain("docs/");
  });
});

describe("ci-paths.sh: which conditional jobs a PR's changed files need", () => {
  const run = (files: string[], labels = "") =>
    execFileSync("bash", [join(ROOT, ".github/scripts/ci-paths.sh")], {
      input: files.map((f) => `${f}\n`).join(""),
      env: { ...process.env, LABELS: labels },
      encoding: "utf8",
    });

  it("runs nothing extra for docs, the roadmap or the repo tests", () => {
    const out = run([
      "docs/traspaso/ACTUAL.md",
      "tests/repo/purity.test.ts",
      "apps/cli/src/names.ts",
    ]);
    expect(out).toContain("sim=false\n");
    expect(out).toContain("web=false\n");
  });

  it("runs bench, batch-smoke and e2e for the engine, its schema and its content", () => {
    for (const f of [
      "packages/sim/src/race/engine.ts",
      "packages/schema/src/index.ts",
      "packages/content/skills/x.json",
    ]) {
      const out = run([f]);
      expect(out, f).toContain("sim=true\n");
      expect(out, f).toContain("web=true\n");
    }
  });

  it("runs e2e but not the speed jobs for the page alone", () => {
    const out = run(["apps/web/src/app/App.tsx"]);
    expect(out).toContain("sim=false\n");
    expect(out).toContain("web=true\n");
  });

  it("runs everything when the list is empty (the listing failed) or when CI itself changes", () => {
    for (const files of [[], [".github/workflows/ci.yml"], [".github/scripts/ci-paths.sh"]]) {
      const out = run(files);
      expect(out).toContain("sim=true\n");
      expect(out).toContain("web=true\n");
    }
  });

  it("reminds a PR that touches the guardrails' inputs without the label balance", () => {
    expect(run(["packages/sim/src/x.ts"])).toContain("::notice");
    expect(run(["packages/sim/src/x.ts"], "balance")).not.toContain("::notice");
    expect(run(["packages/content/text/es.json"])).not.toContain("::notice");
    expect(run(["apps/cli/src/policy.ts"])).toContain("::notice");
  });
});

describe("the weekly audit (owner 2026-12-28)", () => {
  const audit = read(".github/workflows/audit.yml");

  it("runs once a week, checks the dependencies and pnpm, and installs nothing", () => {
    expect(audit).toMatch(/\n {2}schedule:\n(?: {4}#.*\n)* {4}- cron: "\d+ \d+ \* \* \d"/);
    expect(jobRuns(audit).get("audit")).toEqual([
      "pnpm audit",
      "bash .github/scripts/pnpm-advisories.sh",
    ]);
  });

  it("only reads the repository, with no secrets", () => {
    expect(audit.match(/permissions:\n(?: +\S.*\n)+/g)).toEqual([
      "permissions:\n  contents: read\n",
    ]);
    expect(audit).not.toMatch(/\{\{[^}]*(?:secrets|github\.token)/);
    expect(audit).toContain("persist-credentials: false");
  });

  /** Runs the pnpm check with a `curl` that answers from here: `pinned` for the pinned version. */
  function check(control: string, pinned: string, curlExit = 0) {
    const dir = mkdtempSync(join(tmpdir(), "falconess-audit-"));
    try {
      const curl = [
        "#!/usr/bin/env bash",
        `case "$*" in *10.28.0*) echo '${control}' ;; *) echo '${pinned}' ;; esac`,
        `exit ${curlExit}`,
      ].join("\n");
      writeFileSync(join(dir, "curl"), curl, { mode: 0o755 });
      const out = spawnSync("bash", [".github/scripts/pnpm-advisories.sh"], {
        cwd: ROOT,
        env: { ...process.env, PATH: `${dir}${delimiter}${process.env.PATH ?? ""}` },
        encoding: "utf8",
      });
      return { status: out.status, stdout: out.stdout };
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  const ADVISORY =
    '{"pnpm":[{"severity":"high","vulnerable_versions":"<99.0.0","title":"bad","url":"https://example.com/a"}]}';

  it("passes when the pinned pnpm has no advisory", () => {
    const out = check(ADVISORY, "{}");
    expect(out.stdout).toContain("no known advisories");
    expect(out.status).toBe(0);
  });

  it("fails and names the advisory when the pinned pnpm has one", () => {
    const out = check(ADVISORY, ADVISORY);
    expect(out.stdout).toContain("high  <99.0.0  bad  https://example.com/a");
    expect(out.status).toBe(1);
  });

  it("fails when it could not look: no answer, or an answer that lost the known advisories", () => {
    expect(check(ADVISORY, "{}", 22).status).not.toBe(0);
    expect(check("{}", "{}").status).toBe(1);
  });
});
