import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ADR0012_E1,
  ALL_GUARDRAIL_IDS,
  adrThresholdNumbers,
  b1Cell,
  b7Outcome,
  cpuFactor,
  crosses,
  e1Outcome,
  GUARDRAIL_IDS,
  type GuardrailSpec,
  guardrailStatus,
  guardrailVerdict,
  specThresholdNumbers,
  wilson95,
} from "./barandas.js";

/**
 * ADR-0010: the machine-checkable gates (`barandas.json`, next to this file) keep the ADR's
 * thresholds and the design document's measurement.
 */
const root = new URL("../../../../", import.meta.url);
const adrFile = new URL("docs/decisions/ADR-0010-barandas-de-balance.md", root);
const designFile = new URL("docs/design/barandas-balance.md", root);
const specFile = new URL("./barandas.json", import.meta.url);

describe("barandas: a B1 cell (ADR-0034)", () => {
  it("a cell inside 15-40 passes, or is fragile when its Wilson interval crosses a bound", () => {
    expect(b1Cell(25, 1600, 15, 40)).toBe("pass");
    expect(b1Cell(15.5, 1600, 15, 40)).toBe("fragile");
    expect(b1Cell(39.5, 1600, 15, 40)).toBe("fragile");
  });

  it("a cell outside 15-40 is fragile while its interval still reaches the bound, and fails past it", () => {
    // 14.5 % of 1600: Wilson [12.9-16.3] reaches 15, so it is noise, not a fail (p16, 3b.2).
    expect(b1Cell(14.5, 1600, 15, 40)).toBe("fragile");
    expect(b1Cell(40.8, 1600, 15, 40)).toBe("fragile");
    // 13 % of 1600: Wilson [11.4-14.7] stays under 15.
    expect(b1Cell(13, 1600, 15, 40)).toBe("fail");
    expect(b1Cell(43, 1600, 15, 40)).toBe("fail");
    // Fewer races widen the interval: 14 % of 200 still reaches 15.
    expect(b1Cell(14, 200, 15, 40)).toBe("fragile");
  });
});

describe("barandas: the verdict rules", () => {
  it("a pass whose interval crosses the threshold is FRÁGIL, and FRÁGIL does not block", () => {
    expect(guardrailStatus({ ok: true, fragile: true })).toBe("FRÁGIL");
    expect(guardrailStatus({ ok: true, fragile: false })).toBe("PASA");
    const v = guardrailVerdict({
      B1: "PASA",
      B2: "FRÁGIL",
      B3: "FRÁGIL",
      B4: "PASA",
      B5: "PASA",
      B6: "FRÁGIL",
      B7: "PASA",
      B8: "PASA",
      E1: "FRÁGIL",
    });
    expect(v).toEqual({
      pass: true,
      exitCode: 0,
      blocking: [],
      fragile: ["B2", "B3", "B6", "E1"],
      reportOnly: [],
    });
  });

  it("a fail is a fail even when marked fragile; a fail, an unmeasured or a missing guardrail blocks", () => {
    expect(guardrailStatus({ ok: false, fragile: true })).toBe("FALLA");
    expect(guardrailStatus({ ok: null, fragile: false })).toBe("SIN DATOS");
    const all = Object.fromEntries(ALL_GUARDRAIL_IDS.map((id) => [id, "PASA" as const]));
    expect(guardrailVerdict(all).exitCode).toBe(0);
    expect(guardrailVerdict({ ...all, B4: "FALLA" })).toMatchObject({
      pass: false,
      exitCode: 1,
      blocking: ["B4"],
    });
    expect(guardrailVerdict({ ...all, B7: "SIN DATOS" }).blocking).toEqual(["B7"]);
    const { B8: _gone, ...seven } = all;
    expect(guardrailVerdict(seven).blocking).toEqual(["B8"]);
    const { E1: _e1, ...eight } = all;
    expect(guardrailVerdict(eight).blocking).toEqual(["E1"]);
  });

  it("a report-only guardrail (B7 on CI's runners, ADR-0023) fails without blocking, but still needs data", () => {
    const all = Object.fromEntries(ALL_GUARDRAIL_IDS.map((id) => [id, "PASA" as const]));
    expect(guardrailVerdict({ ...all, B7: "FALLA" }, ["B7"])).toEqual({
      pass: true,
      exitCode: 0,
      blocking: [],
      fragile: [],
      reportOnly: ["B7"],
    });
    expect(guardrailVerdict({ ...all, B7: "PASA" }, ["B7"]).reportOnly).toEqual([]);
    expect(guardrailVerdict({ ...all, B7: "SIN DATOS" }, ["B7"]).blocking).toEqual(["B7"]);
    expect(guardrailVerdict({ ...all, B4: "FALLA", B7: "FALLA" }, ["B7"])).toMatchObject({
      pass: false,
      blocking: ["B4"],
      reportOnly: ["B7"],
    });
  });

  it("an interval crosses a floor or a ceiling; Wilson brackets the share", () => {
    expect(crosses(14.2, 16.1, 15, 40)).toBe(true);
    expect(crosses(38.5, 40.3, 15, 40)).toBe(true);
    expect(crosses(15.2, 39.9, 15, 40)).toBe(false);
    const [lo, hi] = wilson95(400, 1600);
    expect(lo).toBeLessThan(25);
    expect(hi).toBeGreaterThan(25);
    expect(hi - lo).toBeCloseTo(4.25, 1);
  });

  it("reads the threshold column of an ADR table (names like v2 or p95 are not numbers)", () => {
    const md = [
      "| #   | Baranda | Umbral |",
      "| --- | ------- | ------ |",
      "| B6  | Azar    | σ ≤ 1,05 × la de v2 en cada pista |",
      "| B7  | Rendimiento | `pnpm bench` p95 < 5 ms |",
    ].join("\n");
    expect(adrThresholdNumbers(md)).toEqual({ B6: [1.05], B7: [5] });
  });
});

describe("B7 (ADR-0030): the engine's cost as a ratio against v2", () => {
  /** One bench run: the measured ruleset's and v2's p50 in ms, alternated in the same worker. */
  const run = (v3: number, v2: number) => ({ p50v3: v3, p50v2: v2 });

  it("passes on the median of the runs' p50 ratios, whatever the machine's milliseconds", () => {
    const quiet = [run(3.8, 2.3), run(3.8, 2.31), run(3.79, 2.3), run(3.82, 2.32), run(3.8, 2.29)];
    const o = b7Outcome(quiet, 1.75);
    expect(o.ok).toBe(true);
    expect(o.fragile).toBe(false);
    expect(o.ratio).toBeCloseTo(3.79 / 2.3, 9); // the middle of the five ratios
    // the slow CI runner (×1.8 on both sides) gives the same verdict: 6.8 ms are not a failure
    const slow = quiet.map((r) => run(r.p50v3 * 1.8, r.p50v2 * 1.8));
    expect(b7Outcome(slow, 1.75)).toMatchObject({ ok: true, fragile: false });
    expect(b7Outcome(slow, 1.75).ratio).toBeCloseTo(o.ratio, 9);
  });

  it("fails a ruleset that costs more than the threshold times v2, and a run at it is FRÁGIL", () => {
    expect(b7Outcome([run(4.1, 2.3), run(4.12, 2.3), run(4.08, 2.3)], 1.75).ok).toBe(false);
    const edge = b7Outcome([run(3.8, 2.3), run(4.03, 2.3), run(3.81, 2.3)], 1.75);
    expect(edge).toMatchObject({ ok: true, fragile: true });
    expect(b7Outcome([run(3.5, 2)], 1.75).ok).toBe(true); // 1.75 itself passes
  });

  it("divides each run by the runner CPU's factor (ADR-0031): the 9V45 red of #170 passes", () => {
    // #170 on an AMD EPYC 9V45: 1.87 · 1.87 · 1.89 · 1.86 · 1.89 against v2
    const epyc = [1.87, 1.87, 1.89, 1.86, 1.89].map((r) => run(r * 2, 2));
    expect(b7Outcome(epyc, 1.75)).toMatchObject({ ok: false });
    const o = b7Outcome(epyc, 1.75, 1.13);
    expect(o).toMatchObject({ ok: true, fragile: false });
    expect(o.ratio).toBeCloseTo(1.87 / 1.13, 9);
    expect(o.raw).toBeCloseTo(1.87, 9); // the uncorrected median, for the report
    // a factor below 1 (a CPU where the engine looks cheaper) makes the gate stricter
    expect(b7Outcome([run(3.4, 2)], 1.75, 0.96).ok).toBe(false);
    expect(b7Outcome([run(3.5, 2)], 1.75, 0).ok).toBeNull(); // a broken factor is no measurement
  });

  it("is unmeasured without runs or with a run that has no time", () => {
    expect(b7Outcome([], 1.75).ok).toBeNull();
    expect(b7Outcome([run(3.8, 2.3), run(Number.NaN, 2.3)], 1.75).ok).toBeNull();
    expect(b7Outcome([run(3.8, 0)], 1.75).ok).toBeNull();
  });
});

describe("B7 (ADR-0031): the runner CPU's factor", () => {
  const table = { "AMD EPYC 9V45": 1.13, "Xeon(R) 6975P": 0.96 };
  it("matches the CPU model by a case-insensitive substring, and an unknown CPU gets 1", () => {
    expect(cpuFactor("AMD EPYC 9V45 96-Core Processor", table)).toEqual({
      factor: 1.13,
      match: "AMD EPYC 9V45",
    });
    expect(cpuFactor("Intel(R) Xeon(R) 6975P-C", table)).toEqual({
      factor: 0.96,
      match: "Xeon(R) 6975P",
    });
    expect(cpuFactor("amd epyc 9v45 96-core processor", table).factor).toBe(1.13);
    expect(cpuFactor("AMD EPYC 9V74 80-Core Processor", table)).toEqual({ factor: 1, match: null });
    expect(cpuFactor("", table)).toEqual({ factor: 1, match: null });
  });

  it("keeps barandas.json's table measured and small: every factor within ±20 %", () => {
    const spec = JSON.parse(readFileSync(specFile, "utf8")) as GuardrailSpec;
    const g = spec.guardrails.find((x) => x.id === "B7")?.gate as Record<string, unknown>;
    const f = g.cpuFactors as Record<string, number>;
    // ADR-0035: against the v4 the CPU cancels out (v5/v4 1,04-1,06 on every CPU of ADR-0031's
    // table), so the table starts empty; a CPU that differs enters with its numbers
    expect(f).toEqual({});
    for (const [k, v] of Object.entries(f)) {
      expect(k.length, k).toBeGreaterThan(4);
      expect(v, k).toBeGreaterThanOrEqual(0.8);
      expect(v, k).toBeLessThanOrEqual(1.2);
    }
  });
});

describe("B7 (ADR-0035): the engine's cost against the v4", () => {
  it("measures against the v4 with a ceiling of 1.10", () => {
    const spec = JSON.parse(readFileSync(specFile, "utf8")) as GuardrailSpec;
    const g = spec.guardrails.find((x) => x.id === "B7")?.gate as Record<string, unknown>;
    expect(g.reference).toBe("v4");
    expect(g.maxP50Ratio).toBe(1.1);
    expect(g.maxP50RatioV2).toBeUndefined();
  });

  it("passes the v5 of the activation (1.05 × v4) and fails a regression like F-10.P2 on top", () => {
    const run = (r: number) => ({ p50v3: r * 3.6, p50v2: 3.6 });
    expect(b7Outcome([1.05, 1.05, 1.04, 1.06, 1.05].map(run), 1.1)).toMatchObject({
      ok: true,
      fragile: false,
    });
    // F-10.P2 added ≈ 7 % to the v5: 1.05 × 1.07 ≈ 1.12
    expect(b7Outcome([1.12, 1.12, 1.13].map(run), 1.1).ok).toBe(false);
  });
});

describe("E1 (ADR-0012): Exigente at the owner's level", () => {
  const gate = { minPct: 55, maxPct: 85, seasonsPerBase: 100 };
  const want = { falconess: ["a", "b"], bases: ["x", "y"] };
  const row = (falconess: string, base: string, completed: number, runs = 100) => ({
    falconess,
    base,
    runs,
    completed,
  });
  const rows = (c: number[]) => [
    row("a", "x", c[0] ?? 0),
    row("a", "y", c[1] ?? 0),
    row("b", "x", c[2] ?? 0),
    row("b", "y", c[3] ?? 0),
  ];

  it("passes on the point value inside 55-85 % in every Falconess and base", () => {
    const o = e1Outcome(rows([70, 66, 72, 68]), gate, want);
    expect(o).toMatchObject({ ok: true, fragile: false });
    expect(o.cells.map((c) => c.pct)).toEqual([70, 66, 72, 68]);
  });

  it("fails when one Falconess in one base is under 55 or over 85 (the limits pass)", () => {
    expect(e1Outcome(rows([70, 54, 72, 68]), gate, want).ok).toBe(false);
    expect(e1Outcome(rows([70, 66, 86, 68]), gate, want).ok).toBe(false);
    expect(e1Outcome(rows([55, 85, 70, 70]), gate, want).ok).toBe(true);
  });

  it("a pass whose Wilson interval crosses 55 or 85 is fragile, not a fail", () => {
    const o = e1Outcome(rows([57, 70, 70, 70]), gate, want);
    expect(o).toMatchObject({ ok: true, fragile: true });
    expect(guardrailStatus(o)).toBe("FRÁGIL");
  });

  it("no verdict (SIN DATOS) with a missing cell or fewer seasons than the gate asks", () => {
    expect(e1Outcome(rows([70, 70, 70, 70]).slice(1), gate, want).ok).toBeNull();
    const short = [...rows([70, 70, 70]).slice(0, 3), row("b", "y", 70, 99)];
    expect(e1Outcome(short, gate, want).ok).toBeNull();
    expect(e1Outcome(rows([10, 70, 70, 70]).slice(0, 3), gate, want).ok).toBeNull();
  });
});

describe("barandas.json keeps ADR-0010's thresholds", () => {
  const adr = readFileSync(adrFile, "utf8");
  type Spec = GuardrailSpec & { measurement: Record<string, unknown> };
  const spec = JSON.parse(readFileSync(specFile, "utf8")) as Spec | null;

  it("lists exactly B1-B8 and E1", () => {
    expect(spec?.guardrails.map((g) => g.id)).toEqual([...ALL_GUARDRAIL_IDS]);
  });

  it("E1 keeps ADR-0012's threshold and the method the owner approved (2026-11-28)", () => {
    const e1 = spec?.guardrails.find((g) => g.id === "E1")?.gate;
    expect(e1).toMatchObject({
      difficulty: "exigente",
      minPct: 55,
      maxPct: 85,
      statScalePm: 1200,
      seasonsPerBase: 1000,
      // the five that can be drawn (packages/content/gacha.json), not only the three of ADR-0012
      falconess: ["peregrina", "cernicala", "caracara", "alcotana", "eleonora"],
      parents: {
        peregrina: [
          { stat: "agility", stars: 2 },
          { stat: "stamina", stars: 2 },
        ],
      },
    });
    const adr12 = readFileSync(new URL(ADR0012_E1, root), "utf8").replace(/\s+/g, " ");
    expect(adr12).toContain("entre el 55 y el 85 % de las temporadas pasan todas las metas");
    expect(adr12).toContain("stats × 1,2");
  });

  it("every guardrail's numbers are the ADR table's", () => {
    expect(spec).not.toBeNull();
    if (spec === null) return;
    const fromAdr = adrThresholdNumbers(adr);
    expect(Object.keys(fromAdr).sort()).toEqual([...GUARDRAIL_IDS]);
    expect(specThresholdNumbers(spec)).toEqual(fromAdr);
  });

  it("measures as the design document says (bases, levels, tracks, sizes)", () => {
    const m = spec?.measurement;
    // ADR-0033 §3: the CI measures the v5 since its activation
    expect(m?.ruleset).toBe("v5");
    expect(m?.seedBases).toEqual(["v3a", "v3b"]);
    expect(m?.levels).toEqual([300, 450, 600, 750]);
    expect(m?.tracks).toHaveLength(9);
    expect(m?.tracks).toContain("breakaway");
    expect(m?.minRacesPerCell).toBe(1600);
    expect(m?.minSeasonsPerFalconessPerBase).toBe(1000);
    const doc = readFileSync(designFile, "utf8").replace(/\s+/g, " ");
    expect(doc).toContain("300, 450, 600 y 750");
    expect(doc).toContain("al menos 1600 carreras por celda");
    expect(doc).toContain("1000 temporadas por Falconess y base");
    expect(doc).toContain("las 9 del catálogo v3");
  });
});
