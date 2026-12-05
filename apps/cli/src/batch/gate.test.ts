import type { BalanceCell, BalanceMetric, BalanceReport } from "@falconess/schema";
import { BalanceReport as ReportSchema } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { exitDecision, parseReportText } from "./gate.js";

// The S3 signature band of §25.2 (0.85-0.90): the deadlock scenario of review finding T2.
const BAND = { min: 0.85, max: 0.9 };

const cell = (
  id: string,
  value: number,
  verdict: BalanceCell["verdict"],
  target: BalanceCell["target"] = BAND,
  halfWidth = 0.02,
): BalanceCell => ({
  id,
  value,
  interval: { lo: value - halfWidth, hi: value + halfWidth, method: "share-ratio" },
  target,
  verdict,
  n: 150,
});

const m3 = (cells: BalanceCell[]): BalanceMetric => ({
  id: "m3-signature",
  number: 3,
  scenario: "S3",
  title: "Generic vs signature",
  unit: "ratio",
  targetText: "0.85-0.90",
  verdict: cells.some((c) => c.verdict === "fail") ? "fail" : "pass",
  cells,
  notes: [],
});

function report(
  metrics: BalanceMetric[],
  over: { profile?: "pr" | "full"; dnf?: number; wallMs?: number; scenarios?: string[] } = {},
): BalanceReport {
  const verdicts = metrics.map((m) => m.verdict);
  return ReportSchema.parse({
    kind: "falconess-balance-report",
    schemaVersion: 1,
    metadata: {
      rulesetVersion: "v1",
      engine: "v1",
      seasonEngine: "v1",
      profile: over.profile ?? "pr",
      runs: 10_000,
      plannedRaces: 10_000,
      races: 10_000,
      seedBase: "",
      seedPattern: "<profile>/<scenario>/<course>/<cell>/<k>",
      scenarios: over.scenarios ?? ["S3"],
      budget: [],
      dnf: over.dnf ?? 0,
      timing: {
        races: 10_000,
        engineMs: 1,
        msPerRace: 0.0001,
        seasons: 0,
        seasonMs: 0,
        wallMs: over.wallMs ?? 6_800,
        workers: 4,
      },
    },
    verdict: verdicts.includes("fail") ? "fail" : "pass",
    metrics,
    diagnostics: [],
  });
}

// a report whose metric 3 fails in every peregrina cell (ratios 0.14-1.34)
const failing = report([
  m3([
    cell("peregrina/sprint", 1.34, "fail"),
    cell("peregrina/ridge", 0.14, "fail"),
    cell("peregrina/canyon", 0.6, "fail"),
    cell("caracara/sprint", 0.87, "pass"),
  ]),
]);

describe("exitDecision", () => {
  const checks = { maxWallMs: undefined };

  it("reads a fail verdict as a report, not as an exit: the guardrails decide (ADR-0010)", () => {
    expect(failing.verdict).toBe("fail");
    expect(exitDecision(failing, checks)).toStrictEqual({ code: 0, lines: [] });
  });

  it("fails on a DNF and on the wall-time budget", () => {
    expect(exitDecision(report([], { dnf: 2 }), checks).code).toBe(1);
    expect(exitDecision(report([], { dnf: 2 }), checks).lines[0]).toMatch(/2 DNF results/);
    // 24.4: --runs 10000 under 60 s, --runs 1000 under 6 s
    const slow = report([], { wallMs: 68_000 });
    expect(exitDecision(slow, { maxWallMs: 60_000 }).code).toBe(1);
    expect(exitDecision(slow, { maxWallMs: 60_000 }).lines[0]).toMatch(
      /68000 ms .* over the 60000 ms budget/,
    );
    expect(exitDecision(report([], { wallMs: 6_800 }), { maxWallMs: 60_000 }).code).toBe(0);
    expect(exitDecision(report([], { wallMs: 6_000 }), { maxWallMs: 6_000 }).code).toBe(1);
  });
});

describe("parseReportText (finding T3)", () => {
  const text = JSON.stringify(passing());
  function passing(): BalanceReport {
    return report([m3([cell("peregrina/sprint", 0.88, "pass")])]);
  }

  it("reads a report of this revision", () => {
    const r = parseReportText(text);
    expect(r.ok && r.report.verdict).toBe("pass");
  });

  it("returns a reason for a report of another schema revision, never throws", () => {
    const json = JSON.parse(text);
    const extra = parseReportText(
      JSON.stringify({ ...json, metadata: { ...json.metadata, gitSha: "abc" } }),
    );
    expect(extra.ok).toBe(false);
    if (!extra.ok) expect(extra.reason).toMatch(/another report schema.*metadata.*gitSha/);
    const v2 = parseReportText(JSON.stringify({ ...json, schemaVersion: 2 }));
    expect(v2.ok).toBe(false);
    if (!v2.ok) expect(v2.reason).toMatch(/schemaVersion/);
    const broken = parseReportText("{");
    expect(broken.ok).toBe(false);
    if (!broken.ok) expect(broken.reason).toMatch(/not JSON/);
  });
});
