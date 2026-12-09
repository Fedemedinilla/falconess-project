import { loadCatalogueCourses, loadContent } from "@falconess/content";
import type { Aptitude, Course, Position, RaceEntry, RaceStats, Style } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { RULESET_V3 } from "../rulesets/index.js";
import { simulateRace } from "./engine.js";
import { neutralFixtureEntry } from "./fixtures.js";
import { LETTERS_UMA, letterAgility, lettersOf, withLetters } from "./letters.js";
import { PH_FINAL } from "./units.js";

/**
 * Distance letters like Umamusume (docs/design/stats-con-verbo.md §5.3): only the final phase reads
 * her letter, B is ×1.0, so a field all at B runs v3's race byte for byte.
 */
const content = loadContent();
const catalogue = new Map(loadCatalogueCourses().map((c) => [c.id, c]));
const courseOf = (id: string): Course => catalogue.get(id) ?? content.getCourse(id);
const S = (v: number): RaceStats => ({
  agility: v,
  stamina: v,
  technique: v,
  courage: v,
  intelligence: v,
});
const ROLES: [Style, Position][] = [
  ["glide", "lead"],
  ["ground", "pack"],
  ["hover", "stalk"],
  ["dive", "closer"],
];
/** Eight runners at `level`; runner 0 has `letter` (undefined = none), the rest B. */
function field(level: number, letter: Aptitude | undefined): RaceEntry[] {
  return Array.from({ length: 8 }, (_, j) => {
    const [style, position] = ROLES[j % 4] ?? ["hover", "stalk"];
    const e = neutralFixtureEntry({
      runnerId: `r${j}`,
      laneIndex: j,
      style,
      position,
      stats: S(level),
    });
    const d = j === 0 ? letter : "B";
    return d === undefined ? e : { ...e, distanceAptitude: d };
  });
}
const TRACKS = ["sprint", "steps", "ridge", "canyon"];
const UMA = withLetters(RULESET_V3, LETTERS_UMA);

describe("distance letters like Umamusume", () => {
  it("the formula: only the final phase, B and no letter unchanged, C below, A above", () => {
    expect(letterAgility(null, 800, "C", PH_FINAL)).toBe(800);
    expect(letterAgility(LETTERS_UMA, 800, "C", 1)).toBe(800);
    expect(letterAgility(LETTERS_UMA, 800, "B", PH_FINAL)).toBe(800);
    expect(letterAgility(LETTERS_UMA, 800, undefined, PH_FINAL)).toBe(800);
    expect(letterAgility(LETTERS_UMA, 800, "C", PH_FINAL)).toBe(632);
    expect(letterAgility(LETTERS_UMA, 800, "A", PH_FINAL)).toBe(988);
    expect(letterAgility(LETTERS_UMA, 800, "G", PH_FINAL)).toBe(9);
  });

  it("v3 has no knobs; a malformed field throws", () => {
    expect(lettersOf(RULESET_V3)).toBe(null);
    expect(lettersOf(UMA)).toEqual(LETTERS_UMA);
    const bad: unknown[] = [
      7,
      null,
      {},
      { finalAgiPm: [1000] },
      { finalAgiPm: Array(8).fill(2001) },
    ];
    for (const letters of bad) {
      // a malformed field, as a ruleset built outside the type would carry it
      const draft = Object.assign({}, RULESET_V3, { letters });
      expect(() => lettersOf(draft)).toThrow();
    }
  });

  it("with every letter at 1000 the race is v3's byte for byte (full logs)", () => {
    const flat = withLetters(RULESET_V3, { finalAgiPm: Array(8).fill(1000) });
    for (const id of TRACKS) {
      const c = courseOf(id);
      const a = simulateRace(RULESET_V3, field(450, "C"), c, `flat/${id}`, { detail: "full" });
      const b = simulateRace(flat, field(450, "C"), c, `flat/${id}`, { detail: "full" });
      expect(JSON.stringify(b)).toBe(JSON.stringify(a));
    }
  });

  it("a field all at B runs v3's race byte for byte", () => {
    for (const id of TRACKS) {
      const c = courseOf(id);
      const a = simulateRace(RULESET_V3, field(600, "B"), c, `allB/${id}`, { detail: "full" });
      const b = simulateRace(UMA, field(600, "B"), c, `allB/${id}`, { detail: "full" });
      expect(JSON.stringify(b)).toBe(JSON.stringify(a));
    }
  });

  it("against the same field an A finishes earlier than a B, a C later", () => {
    for (const id of TRACKS) {
      const c = courseOf(id);
      const t = (x: Aptitude) =>
        simulateRace(UMA, field(600, x), c, `order/${id}`).results.find((r) => r.runnerId === "r0")
          ?.finishMilli ?? 0;
      expect(t("A")).toBeLessThan(t("B"));
      expect(t("C")).toBeGreaterThan(t("B"));
    }
  });
});
