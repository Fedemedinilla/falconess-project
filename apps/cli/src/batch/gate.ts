/**
 * What `pnpm sim:batch` decides after the report is written: how it reads another report (the
 * `--baseline` file) and its exit code. Its verdicts are only reported: CI's balance gate is the
 * eight guardrails of race v3 (ADR-0010, `pnpm balance:barandas`), so the gate report of
 * docs/race-engine.md §25.2.1 and `--fail-on-verdict` are gone. Pure: the caller does the IO.
 */
import { BalanceReport } from "@falconess/schema";

export type ReportRead =
  | { readonly ok: true; readonly report: BalanceReport }
  | { readonly ok: false; readonly reason: string };

/**
 * Parse a report file's text. A report from another revision of `BalanceReport` (another
 * `schemaVersion`, a field or enum value this revision does not know) or a broken file is a
 * `reason`, never a throw: a PR that changes the report format must still get its own report.
 */
export function parseReportText(text: string): ReportRead {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (e) {
    return { ok: false, reason: `not JSON (${e instanceof Error ? e.message : String(e)})` };
  }
  const parsed = BalanceReport.safeParse(json);
  if (parsed.success) return { ok: true, report: parsed.data };
  const first = parsed.error.issues[0];
  const where = first && first.path.length > 0 ? `${first.path.join(".")}: ` : "";
  const more = parsed.error.issues.length > 1 ? ` (+${parsed.error.issues.length - 1} more)` : "";
  return {
    ok: false,
    reason: `another report schema or a damaged file: ${where}${first?.message ?? "invalid"}${more}`,
  };
}

export type ExitChecks = {
  /** `--max-wall-ms`: the time budget of docs/race-engine.md 24.4. */
  readonly maxWallMs: number | undefined;
};

export type ExitDecision = {
  readonly code: 0 | 1;
  /** Lines for stderr: the reasons of a non-zero exit. */
  readonly lines: readonly string[];
};

/**
 * Exit code after the report is written: 1 on any DNF (an engine bug, §19) and on a wall time at
 * or over `--max-wall-ms` (24.4). A fail verdict is in the report, not in the exit code.
 */
export function exitDecision(report: BalanceReport, checks: ExitChecks): ExitDecision {
  const lines: string[] = [];
  let code: 0 | 1 = 0;
  const m = report.metadata;
  if (m.dnf > 0) {
    lines.push(`sim:batch: ${m.dnf} DNF results: an engine bug (§19), not balance`);
    code = 1;
  }
  if (checks.maxWallMs !== undefined && m.timing.wallMs >= checks.maxWallMs) {
    lines.push(
      `sim:batch: wall time ${Math.round(m.timing.wallMs)} ms for ${m.races} races is over the ${checks.maxWallMs} ms budget (docs/race-engine.md 24.4)`,
    );
    code = 1;
  }
  return { code, lines };
}
