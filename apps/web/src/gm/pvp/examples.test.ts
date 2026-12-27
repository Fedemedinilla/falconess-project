import { describe, expect, it } from "vitest";
import { simContext } from "../../content/load";
import { creationCode, readCreationCode } from "./code";
import { inheritanceOf, seasonOf } from "./creation";
import { BUDGET, breed, LEAN_BUDGET, lean, PEREGRINAS, THREE } from "./examples";

/** The breeds of the PvP report, on today's numbers and on the leaner ones (ADR-0046). */
const ctx = simContext("v5");
const sum = (v: readonly number[]) => v.reduce((a, b) => a + b, 0);
const ALL = [...PEREGRINAS, ...THREE];

describe("the breeds of the PvP report", () => {
  it("all spend the same training, and the leaner ones the leaner season's", () => {
    for (const b of ALL) {
      expect(sum(b.stats), b.name).toBe(BUDGET);
      expect(sum(lean(b).stats), b.name).toBe(LEAN_BUDGET);
    }
  });

  it("a leaner breed keeps how the training was spent", () => {
    for (const b of ALL)
      lean(b).stats.forEach((v, i) => {
        expect(
          Math.abs(v - ((b.stats[i] ?? 0) * LEAN_BUDGET) / BUDGET),
          b.name,
        ).toBeLessThanOrEqual(15);
      });
  });

  it("her boxes give what the leaner season gives: 14 a star instead of 20", () => {
    const [first] = PEREGRINAS;
    if (first === undefined) throw new Error("no breed");
    const today = breed(ctx, first);
    const leaner = breed(ctx, lean(first));
    expect(today).not.toHaveProperty("leanStats");
    expect(seasonOf(ctx, today)).not.toHaveProperty("leanStats");
    expect(seasonOf(ctx, leaner).leanStats).toBe(true);
    // two Agility boxes of 3★
    expect(inheritanceOf(ctx, today).start.agility).toBe(120);
    expect(inheritanceOf(ctx, leaner).start.agility).toBe(84);
    // the weeks that inspire give the leaner points too
    for (const w of inheritanceOf(ctx, leaner).weeks) expect([0, 42, 84]).toContain(w.gain.agility);
    // and a code carries it
    expect(readCreationCode(ctx, creationCode(leaner))).toEqual({ ok: true, made: leaner });
  });
});
