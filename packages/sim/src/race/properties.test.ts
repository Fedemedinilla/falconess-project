import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  frameEntry,
  monotone,
  noBoost,
  quiet,
  raceProperties,
  solo,
  spurtOf,
  testCourse,
} from "../../tests/support/race-properties.js";
import { SPEC_RULESET } from "./testing/spec-ruleset.js";

/**
 * Properties of docs/race-engine.md 24.2 on the spec ruleset (the suite is
 * packages/sim/tests/support/race-properties.ts; properties-live.test.ts runs it on RULESET_V1),
 * plus the two measured counterexamples behind ADR-0003 D52, pinned to SPEC_RULESET.
 */

describe("SPEC_RULESET", () => raceProperties(SPEC_RULESET));

describe("P3 tier (a) with exhaustion: the measured counterexamples behind ADR-0003 D52", () => {
  it("erzherzog A 1003 → 1004 (St 133, T 50, C 354, I 50), 2456 m flat, no boost: +324 mt, as in the prototype", () => {
    const NO_BOOST = noBoost(SPEC_RULESET);
    const course = testCourse([{ type: "flat", length: 2456 }], "flat-mono");
    const base = { agility: 1003, stamina: 133, technique: 50, courage: 354, intelligence: 50 };
    const lo = solo(NO_BOOST, frameEntry(SPEC_RULESET, "erzherzog", base, course), course);
    const hi = solo(
      NO_BOOST,
      frameEntry(SPEC_RULESET, "erzherzog", { ...base, agility: 1004 }, course),
      course,
    );
    // the faster runner enters the final one tick earlier (one more tick at the final drain),
    // empties hp one tick earlier and crawls 1.5 m more at vMin
    expect([lo.milli, hi.milli, lo.exhausted, hi.exhausted]).toEqual([
      1_725_857,
      1_726_181,
      true,
      true,
    ]);
    expect(hi.milli * 1000).toBeLessThanOrEqual(lo.milli * 1005); // within tier (c), D52
  });

  it("caracara-signature A 1151 → 1152 (St 50, T 50, C 50, I 50), 2386 m flat, no boost: +1209 mt (more than a tick), as in the prototype", () => {
    // found by P3 (a) once the signature frames joined the pool; the prototype gives the same
    // 2 121 418 / 2 122 627 mt, hp empty at 1927.914 / 1924.566 m
    const NO_BOOST = noBoost(SPEC_RULESET);
    const course = testCourse([{ type: "flat", length: 2386 }], "flat-mono");
    const base = { agility: 1151, stamina: 50, technique: 50, courage: 50, intelligence: 50 };
    const lo = solo(NO_BOOST, frameEntry(SPEC_RULESET, "caracara-signature", base, course), course);
    const hi = solo(
      NO_BOOST,
      frameEntry(SPEC_RULESET, "caracara-signature", { ...base, agility: 1152 }, course),
      course,
    );
    expect([lo.milli, hi.milli, lo.exhausted, hi.exhausted]).toEqual([
      2_121_418,
      2_122_627,
      true,
      true,
    ]);
    expect(hi.milli * 1000).toBeLessThanOrEqual(lo.milli * 1005); // within tier (c), D52
  });
});

describe("P3 tier (b): the counterexample of the CI run on 90d9372 (fast-check seed 1344250179)", () => {
  it("etoile A 723 → 919 (St 297, T 50, C 54, I 50), 912 m flat, neither run exhausts", () => {
    // 553 665 → 554 891 mt: the sprint plan changes from a spurt that starts at once (3.18 m/s) to
    // one that waits 89 m (5.38 m/s), and the runner boosts 61 final ticks instead of 69. The pair
    // goes through the same rule as the drawn ones
    const pair = {
      frameId: "etoile",
      base: { agility: 723, stamina: 297, technique: 50, courage: 54, intelligence: 50 },
      lengthM: 912,
      d: 196,
    };
    fc.assert(monotone(SPEC_RULESET, "agility", "bc"), {
      examples: [[pair]],
      numRuns: 1,
      endOnFailure: true,
    });
  });
});

describe("P9 tier (b): the counterexample of the CI run on 2e48aa4 (fast-check seed 1662035442)", () => {
  const base = { agility: 909, stamina: 351, technique: 50, courage: 852, intelligence: 50 };

  it("etoile St 351 → 355 (A 909, T 50, C 852, I 50), 1083 m flat, neither run exhausts", () => {
    // 635 342 → 636 703 mt: the same change of spurt as the pair of P3 above (3.38 m/s at once, 4.38
    // after waiting 71 m)
    const pair = { frameId: "etoile", base, lengthM: 1083, d: 4 };
    fc.assert(monotone(SPEC_RULESET, "stamina", "bc"), {
      examples: [[pair]],
      numRuns: 1,
      endOnFailure: true,
    });
  });

  it("one more point of stamina (354 → 355) turns the spurt that starts at once into one that waits", () => {
    const course = testCourse([{ type: "flat", length: 1083 }], "flat-mono");
    const plan = (stamina: number) =>
      spurtOf(
        quiet(SPEC_RULESET),
        frameEntry(SPEC_RULESET, "etoile", { ...base, stamina }, course),
        course,
      );
    expect([plan(351), plan(354), plan(355)]).toEqual(["atOnce", "atOnce", "waits"]);
  });
});

describe("P3 tier (b) and the sprint plan (ADR-0036)", () => {
  const course = testCourse([{ type: "flat", length: 912 }], "flat-mono");
  const base = { agility: 723, stamina: 297, technique: 50, courage: 54, intelligence: 50 };
  const plan = (agility: number) =>
    spurtOf(
      quiet(SPEC_RULESET),
      frameEntry(SPEC_RULESET, "etoile", { ...base, agility }, course),
      course,
    );

  it("one more point of agility (918 → 919) turns the spurt that starts at once into one that waits", () => {
    expect([plan(723), plan(918), plan(919)]).toEqual(["atOnce", "atOnce", "waits"]);
  });
});
