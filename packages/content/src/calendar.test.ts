import {
  Calendar,
  calendarOptionalRuns,
  courseLength,
  type SeasonGoal,
  withCalendar,
} from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { loadCalendar, loadCatalogueCourses, loadContent, loadSeasonContent } from "./node.js";

describe("v3 calendar (ADR-0011 §6)", () => {
  const cal = loadCalendar("v3");
  it("names only known tracks and every catalogue track", () => {
    const known = new Set([
      ...loadContent().courses.keys(),
      ...loadCatalogueCourses().map((c) => c.id),
    ]);
    expect(cal.catalogue.every((t) => known.has(t))).toBe(true);
    expect(cal.catalogue).toHaveLength(9);
  });
  it("spreads the optional runs like the offers: the track of the month weighs more", () => {
    const w = calendarOptionalRuns(cal);
    const sum = Object.values(w).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(cal.optionalRunsPerSeason, 9);
    // design7 criterios.json calendarV3.offerSlots: 6.6667 per track, 8.6667 with two months
    expect((w.canyon ?? 0) * (66 / 8)).toBeCloseTo(8.6667, 3);
    expect((w.steps ?? 0) * (66 / 8)).toBeCloseTo(6.6667, 3);
  });
});

describe("v3 goals (balance lever «calendario/metas», ADR-0010)", () => {
  const cal = loadCalendar("v3");
  const v3 = loadSeasonContent("v3");
  // the distances of ruleset v3 (FLIGHT.distanceMaxM 1400 / 1800 / 2400 m)
  const distance = (id: string) => {
    const m = courseLength(v3.getCourse(id));
    return m <= 1400 ? "sprint" : m <= 1800 ? "mile" : m <= 2400 ? "medium" : "long";
  };
  /** A goal list without its Nemesis numbers: an SR's season is her SSR's but for those. */
  const races = (gs: readonly SeasonGoal[] | undefined) =>
    JSON.stringify((gs ?? []).map(({ mirrorRival: _m, ...g }) => g));
  /** The SSR whose Normal and Exigente goals an SR copies (docs/design/sr-temporadas.md). */
  const mirrorOf = (id: string): string | undefined =>
    [...v3.falconess.values()].find(
      (o) =>
        o.rarity !== "SR" &&
        races(cal.goals?.[o.id]) === races(cal.goals?.[id]) &&
        races(cal.exigenteGoals?.[o.id]) === races(cal.exigenteGoals?.[id]),
    )?.id;
  /**
   * A goal's Nemesis excess ‰, or −1 with none. `true` is the ruleset's: 800 ‰ in v3
   * (`packages/sim/src/rulesets/v3/constants.ts`, `mirrorRival`; content cannot import the sim).
   */
  const RULESET_EXCESS_PM = 800;
  const excess = (g: SeasonGoal | undefined) =>
    g?.mirrorRival === true ? RULESET_EXCESS_PM : g?.mirrorRival ? g.mirrorRival.excessPm : -1;
  it("gives each SR the races of one SSR, Normal and Exigente alike, with a Nemesis as strong or stronger (sr-temporadas.md)", () => {
    const sr = [...v3.falconess.values()].filter((f) => f.rarity === "SR");
    expect(sr.length).toBeGreaterThan(0);
    for (const f of sr) {
      const m = mirrorOf(f.id);
      expect(m, f.id).toBeDefined();
      if (!m) continue;
      for (const book of [cal.goals, cal.exigenteGoals]) {
        const mine = book?.[f.id] ?? [];
        const theirs = book?.[m] ?? [];
        mine.forEach((g, i) => {
          expect(excess(g), `${f.id} week ${g.turn}`).toBeGreaterThanOrEqual(excess(theirs[i]));
        });
      }
    }
  });
  it("gives each Falconess her own goals on catalogue tracks, at her B letters or better", () => {
    for (const f of v3.falconess.values()) {
      const goals = cal.goals?.[f.id];
      // ADR-0014: Peregrina's story adds a fifth goal, the Larga she only has to run; an SR runs the
      // season of the SSR she mirrors (docs/design/sr-temporadas.md), so she has its length
      const mirror = f.rarity === "SR" ? mirrorOf(f.id) : f.id;
      expect(goals, f.id).toHaveLength(mirror === "peregrina" ? 5 : 4);
      expect(f.seasonGoals).toEqual(goals);
      for (const g of f.seasonGoals) {
        expect(cal.catalogue).toContain(g.courseId);
        if (g.minPlace < 8)
          expect(["S", "A", "B"]).toContain(f.distanceAptitude?.[distance(g.courseId)]);
      }
    }
  });
  it("keeps each Falconess's season her own: only Peregrina's goals carry grades (ADR-0014)", () => {
    for (const [id, goals] of Object.entries(cal.goals ?? {}))
      if (id !== "peregrina" && v3.getFalconess(id).rarity !== "SR")
        for (const g of goals) expect([g.grade, g.fieldPm], id).toEqual([undefined, undefined]);
    // Exigente: a field of her own only where E1 asked for it (2026-11-28, Caracara's final;
    // ADR-0019, Cernícala's final in the Pista de saltos)
    const own: Record<string, readonly (number | undefined)[]> = {
      cernicala: [undefined, undefined, undefined, undefined, undefined, 1050],
      caracara: [undefined, undefined, undefined, undefined, undefined, 1100],
    };
    for (const [id, fields] of Object.entries(own)) {
      const goals = cal.exigenteGoals?.[id] ?? [];
      expect(
        goals.map((g) => g.grade),
        id,
      ).toEqual(fields.map(() => undefined));
      expect(
        goals.map((g) => g.fieldPm),
        id,
      ).toEqual(fields);
    }
  });
  it("puts every goal inside her specialty: never a distance where her letter is C (farming season)", () => {
    // docs/design/temporada-de-farmeo.md §2.1: a goal may be off her specialty, never its contrary
    for (const id of v3.falconess.keys()) {
      const f = v3.getFalconess(id);
      const letters = f.distanceAptitude;
      if (!letters) throw new Error(`${id} has no distance letters`);
      for (const g of [...f.seasonGoals, ...(f.exigenteGoals ?? [])])
        expect(letters[distance(g.courseId)], `${id} week ${g.turn}`).not.toBe("C");
    }
  });

  it("ends each season in her specialty, against the rival built on the player (the Nemesis)", () => {
    const finals: Record<string, string> = {
      peregrina: "sprint",
      cernicala: "medium",
      caracara: "long",
    };
    for (const [id, d] of Object.entries(finals)) {
      const f = v3.getFalconess(id);
      for (const goals of [f.seasonGoals, f.exigenteGoals ?? []]) {
        const last = goals.at(-1);
        expect(last && distance(last.courseId), id).toBe(d);
        expect(last?.mirrorRival, id).toBeTruthy();
        expect(last?.namedRival, id).toBeUndefined();
      }
    }
  });
  it("leaves v1 and v2 on the Falconess's own goals and tracks", () => {
    const base = loadContent();
    expect(loadSeasonContent("v2")).toBe(base);
    expect(base.courses.has("open-sky")).toBe(false);
    expect(base.getFalconess("caracara").seasonGoals[1]?.courseId).toBe("sprint");
  });
  it("rejects a goal off the catalogue or for an unknown Falconess", () => {
    const bad = (goals: unknown) => () =>
      withCalendar(loadContent(), Calendar.parse({ ...cal, goals }), loadCatalogueCourses());
    expect(bad({ nobody: [{ turn: 12, courseId: "sprint", minPlace: 3 }] })).toThrow(
      /unknown falconess/,
    );
    expect(() =>
      Calendar.parse({
        ...cal,
        goals: { peregrina: [{ turn: 12, courseId: "moon", minPlace: 3 }] },
      }),
    ).toThrow(/catalogue/);
  });
});
