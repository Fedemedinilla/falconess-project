/**
 * The eight balance guardrails of ADR-0010 (docs/design/barandas-balance.md): the verdict rules
 * shared by the measurement harness (`.work/design7/harness/barandas.ts`, later `sim:batch` and
 * `sim:season-batch`) and the reader of the ADR's threshold table, so the machine-checkable gates
 * (`barandas.json`) cannot drift from the decision silently. Pure functions, no I/O.
 */

/** ADR-0010's eight guardrails, the rows of its threshold table. */
export const GUARDRAIL_IDS = ["B1", "B2", "B3", "B4", "B5", "B6", "B7", "B8"] as const;
export type GuardrailId = (typeof GUARDRAIL_IDS)[number];

/** Every guardrail the command decides on: ADR-0010's eight and ADR-0012's E1 (Exigente). */
export const ALL_GUARDRAIL_IDS = [...GUARDRAIL_IDS, "E1"] as const;
export type AnyGuardrailId = (typeof ALL_GUARDRAIL_IDS)[number];

/** PASA, FALLA, FRÁGIL (passes, but the interval crosses the threshold) or SIN DATOS. */
export type GuardrailStatus = "PASA" | "FALLA" | "FRÁGIL" | "SIN DATOS";

/** A measured guardrail: `ok` null = it could not be measured. */
export type GuardrailOutcome = { ok: boolean | null; fragile: boolean };

/**
 * A guardrail's status: a fail is a fail whatever its interval; a pass whose interval crosses the
 * threshold is FRÁGIL; a guardrail that could not be measured is SIN DATOS.
 */
export function guardrailStatus(o: GuardrailOutcome): GuardrailStatus {
  if (o.ok === null) return "SIN DATOS";
  if (!o.ok) return "FALLA";
  return o.fragile ? "FRÁGIL" : "PASA";
}

/**
 * ADR-0010 §2: a change goes in only if the eight pass (and E1, ADR-0012). FRÁGIL passes (it is noted, not blocking);
 * FALLA blocks, and so does SIN DATOS (an unmeasured guardrail cannot be said to pass) or a
 * guardrail missing from the list. A `reportOnly` guardrail that fails is listed and does not block
 * (a guardrail whose threshold an ADR is moving); with no data it blocks.
 */
export function guardrailVerdict(
  statuses: Partial<Record<AnyGuardrailId, GuardrailStatus>>,
  reportOnly: readonly AnyGuardrailId[] = [],
): {
  pass: boolean;
  exitCode: 0 | 1;
  blocking: AnyGuardrailId[];
  fragile: AnyGuardrailId[];
  reportOnly: AnyGuardrailId[];
} {
  const lifted = (id: AnyGuardrailId) => reportOnly.includes(id) && statuses[id] === "FALLA";
  const blocking = ALL_GUARDRAIL_IDS.filter((id) => {
    const s = statuses[id];
    return !lifted(id) && (s === undefined || s === "FALLA" || s === "SIN DATOS");
  });
  const fragile = ALL_GUARDRAIL_IDS.filter((id) => statuses[id] === "FRÁGIL");
  const pass = blocking.length === 0;
  return {
    pass,
    exitCode: pass ? 0 : 1,
    blocking,
    fragile,
    reportOnly: ALL_GUARDRAIL_IDS.filter(lifted),
  };
}

/** Wilson 95 % interval of k successes in n, in percent. */
export function wilson95(k: number, n: number): [number, number] {
  if (n <= 0) return [0, 100];
  const z = 1.959964;
  const p = k / n;
  const d = 1 + (z * z) / n;
  const c = (p + (z * z) / (2 * n)) / d;
  const h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [100 * Math.max(0, c - h), 100 * Math.min(1, c + h)];
}

/** Whether a passing value's interval [lo, hi] crosses a lower (`min`) or upper (`max`) threshold. */
export function crosses(lo: number, hi: number, min?: number, max?: number): boolean {
  return (min !== undefined && lo < min) || (max !== undefined && hi > max);
}

/**
 * One B1 cell (ADR-0034): `v` % of `n` races. Inside [min, max] it passes, or is fragile when its
 * Wilson interval crosses a bound; outside it is fragile while the interval still reaches the bound
 * (the miss is within the measure's noise) and fails only past it.
 */
export function b1Cell(
  v: number,
  n: number,
  min: number,
  max: number,
): "pass" | "fragile" | "fail" {
  const [lo, hi] = wilson95((v / 100) * n, n);
  if (v < min) return hi >= min ? "fragile" : "fail";
  if (v > max) return lo <= max ? "fragile" : "fail";
  return crosses(lo, hi, min, max) ? "fragile" : "pass";
}

/**
 * The numbers of each guardrail's threshold column in ADR-0010's table (`| B1 | name | threshold |`).
 * A number glued to a letter (v2, p95) is a name, not a threshold; a decimal comma is read as a
 * point (1,05 → 1.05).
 */
export function adrThresholdNumbers(markdown: string): Partial<Record<GuardrailId, number[]>> {
  const out: Partial<Record<GuardrailId, number[]>> = {};
  for (const line of markdown.split("\n")) {
    const cells = line.split("|").map((c) => c.trim());
    const id = GUARDRAIL_IDS.find((g) => g === cells[1]);
    if (id === undefined || cells.length < 5) continue;
    const text = cells[3] ?? "";
    const nums = [...text.matchAll(/(?<![\p{L}\d.,])\d+(?:,\d+)?(?![\p{L}\d])/gu)].map((m) =>
      Number(m[0].replace(",", ".")),
    );
    out[id] = [...new Set(nums)].sort((a, b) => a - b);
  }
  return out;
}

/** The parts of `barandas.json` whose numbers ADR-0010's table states. */
export type GuardrailSpec = {
  measurement: { levels: number[]; tracks: string[] };
  guardrails: { id: string; gate: Record<string, unknown> }[];
};

const num = (g: Record<string, unknown>, k: string): number => {
  const v = g[k];
  if (typeof v !== "number") throw new Error(`barandas.json: gate.${k} is not a number`);
  return v;
};

/**
 * The numbers each guardrail of `barandas.json` must share with ADR-0010's table: B1 its floor,
 * ceiling, 9 tracks and 4 levels; B2 one home within 2 points; B3 22-28 % at its levels; B4 60 %
 * and 12 points; B5 the +100; B6 1.05; B7 1.10 × v4 (ADR-0035); B8 0 bytes.
 */
export function specThresholdNumbers(spec: GuardrailSpec): Partial<Record<GuardrailId, number[]>> {
  const gate = (id: GuardrailId) => {
    const g = spec.guardrails.find((x) => x.id === id);
    if (g === undefined) throw new Error(`barandas.json: ${id} is missing`);
    return g.gate;
  };
  const levels = (g: Record<string, unknown>) => {
    const v = g.levels;
    if (!Array.isArray(v) || v.some((x) => typeof x !== "number")) throw new Error("levels");
    return v.map(Number);
  };
  const b1 = gate("B1");
  const b2 = gate("B2");
  const b3 = gate("B3");
  const b4 = gate("B4");
  const sets: Record<GuardrailId, number[]> = {
    B1: [
      num(b1, "minPct"),
      num(b1, "maxPct"),
      spec.measurement.tracks.length,
      spec.measurement.levels.length,
    ],
    B2: [num(b2, "minHomesPerLevel"), num(b2, "homeGapPts")],
    B3: [num(b3, "minPct"), num(b3, "maxPct"), ...levels(b3)],
    B4: [num(b4, "wilsonLowMinPct"), num(b4, "maxSpreadPts")],
    B5: [num(gate("B5"), "bumpPts")],
    B6: [num(gate("B6"), "maxSigmaRatioV2")],
    B7: [num(gate("B7"), "maxP50Ratio")],
    B8: [num(gate("B8"), "maxDiffBytes")],
  };
  const out: Partial<Record<GuardrailId, number[]>> = {};
  for (const id of GUARDRAIL_IDS) out[id] = [...new Set(sets[id])].sort((a, b) => a - b);
  return out;
}

/** One E1 cell: a Falconess's Exigente seasons in one seed base. */
export type E1Row = { falconess: string; base: string; runs: number; completed: number };

/** The E1 cell's numbers and its own verdict. */
export type E1Cell = E1Row & { pct: number; lo: number; hi: number; ok: boolean; fragile: boolean };

/**
 * One B7 bench run: the p50 in ms of the measured ruleset and of the reference (`p50v2`: the v2
 * until ADR-0035, the v4 since), alternated in one worker.
 */
export type B7Run = { p50v3: number; p50v2: number };

/**
 * B7 (ADR-0031): the factor of the runner's CPU, from `barandas.json`'s `cpuFactors` (the first key
 * found in the model name, case ignored). It is how much that CPU's p50 ratio against v2 differs
 * from the reference CPUs', measured in CI; an unknown CPU gets 1.
 */
export function cpuFactor(
  model: string,
  table: Readonly<Record<string, number>>,
): { factor: number; match: string | null } {
  const m = model.toLowerCase();
  for (const [k, factor] of Object.entries(table))
    if (k !== "" && m.includes(k.toLowerCase())) return { factor, match: k };
  return { factor: 1, match: null };
}

/**
 * B7 (ADR-0030, ADR-0035): what the engine costs against the reference ruleset (the v4), not the
 * machine's milliseconds. Each run gives
 * the ratio of the two p50s, measured in the same worker so a slow or busy machine slows both,
 * divided by the runner CPU's factor (ADR-0031: on some CPUs the engine costs more against v2,
 * always); B7 passes when the median is at most `maxRatio`, and a run at or past it marks the pass
 * FRÁGIL. A run without a time (or a v2 at 0, or no usable factor) leaves B7 unmeasured (`ok` null).
 */
export function b7Outcome(
  runs: readonly B7Run[],
  maxRatio: number,
  factor = 1,
): GuardrailOutcome & { ratio: number; raw: number; ratios: number[] } {
  const raws = runs.map((r) => r.p50v3 / r.p50v2);
  const ratios = raws.map((x) => x / factor);
  const median = (a: readonly number[]) => {
    const s = [...a].sort((x, y) => x - y);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? (s[m] ?? Number.NaN) : ((s[m - 1] ?? 0) + (s[m] ?? 0)) / 2;
  };
  if (
    ratios.length === 0 ||
    !(factor > 0) ||
    !Number.isFinite(factor) ||
    ratios.some((x) => !Number.isFinite(x))
  )
    return { ok: null, fragile: false, ratio: Number.NaN, raw: Number.NaN, ratios };
  const ratio = median(ratios);
  const ok = ratio <= maxRatio;
  return { ok, fragile: ok && ratios.some((x) => x >= maxRatio), ratio, raw: median(raws), ratios };
}

/**
 * E1 (ADR-0012 §4, method approved by the owner on 2026-11-28): the share of Exigente seasons
 * that pass every goal is within [minPct, maxPct] in every Falconess and seed base, on the point
 * value (the limits pass). As every guardrail (barandas-balance.md §3), the Wilson 95 % interval
 * only marks a pass FRÁGIL. A missing cell, or one with fewer seasons than the gate asks, leaves
 * E1 unmeasured (`ok` null): it cannot be said to pass.
 */
export function e1Outcome(
  rows: readonly E1Row[],
  gate: { minPct: number; maxPct: number; seasonsPerBase: number },
  want: { falconess: readonly string[]; bases: readonly string[] },
): GuardrailOutcome & { cells: E1Cell[] } {
  const cells: E1Cell[] = [];
  let measured = true;
  for (const falconess of want.falconess)
    for (const base of want.bases) {
      const r = rows.find((x) => x.falconess === falconess && x.base === base);
      if (r === undefined || r.runs < gate.seasonsPerBase) {
        measured = false;
        continue;
      }
      const pct = (100 * r.completed) / r.runs;
      const [lo, hi] = wilson95(r.completed, r.runs);
      const ok = pct >= gate.minPct && pct <= gate.maxPct;
      cells.push({
        ...r,
        pct,
        lo,
        hi,
        ok,
        fragile: ok && crosses(lo, hi, gate.minPct, gate.maxPct),
      });
    }
  if (!measured) return { ok: null, fragile: false, cells };
  const ok = cells.every((c) => c.ok);
  return { ok, fragile: ok && cells.some((c) => c.fragile), cells };
}

/** The ADR that owns E1 (its threshold and, since 2026-11-28, its method). */
export const ADR0012_E1 = "docs/decisions/ADR-0012-dificultades-y-copa.md";

/**
 * The ruleset `balance:barandas` measures (F-10.0): `--ruleset` when given, else `barandas.json`'s
 * `measurement.ruleset`. Only a flight ruleset (v3 or later) that `exists`: v2 is B6's reference
 * and v1 has no flight. The gates stay the same; B8 does not depend on it (it pins v1-v3).
 */
export function measuredRuleset(
  specRuleset: string,
  flag: string,
  exists: (version: string) => boolean,
): string {
  const rs = flag === "" ? specRuleset : flag;
  const n = /^v(\d+)$/.exec(rs);
  if (n === null || Number(n[1]) < 3 || !exists(rs))
    throw new Error(`--ruleset: "${rs}" is not a known flight ruleset (v3 or later)`);
  return rs;
}

/** The label suffix of a run on a ruleset other than `barandas.json`'s, so reports do not clash. */
export function rulesetLabelSuffix(specRuleset: string, rs: string): string {
  return rs === specRuleset ? "" : `-${rs}`;
}
