import { describe, expect, it } from "vitest";
import { simContext } from "../../content/load";
import { creationCode, readCreationCode } from "./code";
import { inheritanceOf, seasonOf } from "./creation";
import { BUDGET, breed, PEREGRINAS, THREE, trained, WRITTEN } from "./examples";

/** The breeds of the PvP report, raised with today's stats (ADR-0046, ADR-0049). */
const ctx = simContext("v5");
const sum = (v: readonly number[]) => v.reduce((a, b) => a + b, 0);
const ALL = [...PEREGRINAS, ...THREE];

describe("the breeds of the PvP report", () => {
  it("all spend the same training", () => {
    for (const b of ALL) {
      expect(sum(b.stats), b.name).toBe(WRITTEN);
      expect(sum(trained(b)), b.name).toBe(BUDGET);
    }
  });

  it("each one keeps how her training was written", () => {
    for (const b of ALL)
      trained(b).forEach((v, i) => {
        expect(Math.abs(v - ((b.stats[i] ?? 0) * BUDGET) / WRITTEN), b.name).toBeLessThanOrEqual(
          15,
        );
      });
  });

  it("her boxes give what the season gives: 14 a star", () => {
    const [first] = PEREGRINAS;
    if (first === undefined) throw new Error("no breed");
    const her = breed(ctx, first);
    expect(seasonOf(ctx, her).leanStats).toBe(true);
    // two Agility boxes of 3★
    expect(inheritanceOf(ctx, her).start.agility).toBe(84);
    for (const w of inheritanceOf(ctx, her).weeks) expect([0, 42, 84]).toContain(w.gain.agility);
    // and a code carries it
    expect(readCreationCode(ctx, creationCode(her))).toEqual({ ok: true, made: her });
  });
});
