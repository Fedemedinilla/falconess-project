import { describe, expect, it } from "vitest";
import {
  metres,
  POSITION_CUTS,
  rate,
  runUniqueJob,
  total,
  type UniqueSums,
  variants,
  WING_CUTS,
} from "./measure.js";

describe("the skills the unique report measures", () => {
  const vs = variants();

  it("lists each unique followed by its inherited version, then the generic actives", () => {
    const kinds = vs.map((v) => v.kind);
    expect(kinds.lastIndexOf("inherited")).toBeLessThan(kinds.indexOf("generic"));
    vs.forEach((v, i) => {
      if (v.kind !== "inherited") return;
      const og = vs[i - 1];
      expect(og?.kind).toBe("unique");
      expect(v.of).toBe(og?.id);
      expect(v.owner).toBe(og?.owner);
    });
    expect(vs.filter((v) => v.kind === "unique").length).toBeGreaterThan(0);
    expect(vs.filter((v) => v.kind === "unique").length).toBe(
      vs.filter((v) => v.kind === "inherited").length,
    );
  });

  it("measures every active skill once and no passive", () => {
    const ids = vs.map((v) => v.id);
    expect(new Set(ids).size).toBe(ids.length);
    // the current ruleset's actives (the v5 since ADR-0033): last-gasp is retired there
    expect(ids).toContain("lead-kick");
    expect(ids).not.toContain("last-gasp");
    expect(ids).not.toContain("talon-lock");
  });
});

describe("the skills of a ruleset", () => {
  it("leaves out the skills the ruleset retired (v5, ADR-0028 §7)", () => {
    const v4 = variants(undefined, "v4").map((v) => v.id);
    const v5 = variants(undefined, "v5").map((v) => v.id);
    expect(v4).toContain("iron-wings");
    expect(v5).not.toContain("iron-wings");
    expect(v5).not.toContain("last-gasp");
    expect(v5).toContain("stoop-strike");
  });
});

describe("a paired job on v5", () => {
  // the sprint is shorter than 2000 m: on v5 a lasting skill lasts less than on v4
  const job = { base: "test", track: "sprint", level: 600, k0: 0, k1: 4, ids: ["corner-carver"] };
  const v5 = runUniqueJob({ ...job, ruleset: "v5" });

  it("is a pure function of its JSON and never strays", () => {
    expect(runUniqueJob(JSON.parse(JSON.stringify({ ...job, ruleset: "v5" })))).toEqual(v5);
    expect(v5["stray|corner-carver"] ?? 0).toBe(0);
  });

  it("races the ruleset it names, the skill lasting × length / 2000 m", () => {
    const v4 = runUniqueJob({ ...job, ruleset: "v4" });
    expect(rate(v5, "act", "corner-carver", POSITION_CUTS)).toBeGreaterThan(0);
    expect(metres(v5, "corner-carver", POSITION_CUTS).mean).toBeLessThan(
      metres(v4, "corner-carver", POSITION_CUTS).mean,
    );
  });
});

describe("a paired job", () => {
  // two races of the sprint: the original unique and a skill whose segment the sprint lacks
  const job = {
    base: "test",
    track: "sprint",
    level: 600,
    k0: 0,
    k1: 2,
    ids: ["stoop-strike", "canyon-sense"],
  };
  const sums = runUniqueJob(job);

  it("is a pure function of its JSON", () => {
    expect(runUniqueJob(JSON.parse(JSON.stringify(job)))).toEqual(sums);
  });

  it("counts every pair once under a position and once under a wing", () => {
    for (const id of job.ids) {
      expect(total(sums, "n", id, POSITION_CUTS) + (sums[`dnf|${id}`] ?? 0)).toBe(2);
      expect(total(sums, "n", id, WING_CUTS)).toBe(total(sums, "n", id, POSITION_CUTS));
    }
  });

  it("leaves the race untouched when the skill never fires", () => {
    expect(rate(sums, "act", "canyon-sense", POSITION_CUTS)).toBe(0);
    expect(metres(sums, "canyon-sense", POSITION_CUTS).mean).toBe(0);
    expect(sums["stray|canyon-sense"] ?? 0).toBe(0);
    expect(sums["stray|stoop-strike"] ?? 0).toBe(0);
  });
});

describe("the means of the report", () => {
  it("averages the metres over the cuts with a 95 % half-width", () => {
    const sums: UniqueSums = {
      "n|x|p:lead": 2,
      "m|x|p:lead": 2,
      "m2|x|p:lead": 2,
      "n|x|p:pack": 2,
      "m|x|p:pack": 6,
      "m2|x|p:pack": 18,
    };
    // pairs 1, 1, 3, 3: mean 2, sample variance 4/3
    const m = metres(sums, "x", ["p:lead", "p:pack"]);
    expect(m.n).toBe(4);
    expect(m.mean).toBe(2);
    expect(m.half).toBeCloseTo(1.959964 * Math.sqrt(4 / 3 / 4), 12);
    expect(metres(sums, "y", ["p:lead"])).toEqual({ mean: 0, half: 0, n: 0 });
  });

  it("divides by the pairs, or by the races where it fired", () => {
    const sums: UniqueSums = { "n|x|p:lead": 4, "act|x|p:lead": 2, "held|x|p:lead": 1 };
    expect(rate(sums, "act", "x", ["p:lead"])).toBe(0.5);
    expect(rate(sums, "held", "x", ["p:lead"], "act")).toBe(0.5);
    expect(rate(sums, "held", "y", ["p:lead"], "act")).toBe(0);
  });
});
