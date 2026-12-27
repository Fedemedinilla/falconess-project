import { Calendar, calendarOptionalRuns, courseLength, withCalendar } from "@falconess/schema";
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

describe("v5 track of the month (ADR-0028 §14)", () => {
  it("opens the year on the Mirador, not on the Pista larga: B3's margin for the Remate", () => {
    const v5 = loadCalendar("v5");
    expect(v5.monthTrack[0]).toBe("overlook");
    const runs = calendarOptionalRuns(v5);
    expect(runs.overlook).toBeGreaterThan(runs.canyon ?? 0);
    // the other rulesets keep theirs
    expect(loadCalendar("v4").monthTrack[0]).toBe("canyon");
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
  /** ADR-0026 §8: the principals; the others keep the goals they had until their own season. */
  const starters: readonly string[] = v3.economy?.account?.starters ?? [];
  it("gives each Falconess her own goals on catalogue tracks, at her B letters or better", () => {
    for (const f of v3.falconess.values()) {
      const goals = cal.goals?.[f.id];
      // ADR-0014: Peregrina's story adds a fifth goal, the Larga she only has to run
      if (starters.includes(f.id)) expect(goals, f.id).toHaveLength(f.id === "peregrina" ? 5 : 4);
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
      if (id !== "peregrina" && starters.includes(id))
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

describe("a ruleset's own tracks (ADR-0032)", () => {
  const cal = loadCalendar("v5");
  const shared = loadSeasonContent("v4").getCourse("ridge");
  const own = { ...shared, version: shared.version + 1, segments: shared.segments.slice(0, 3) };
  const season = (courses: unknown) =>
    withCalendar(loadContent(), Calendar.parse({ ...cal, courses }), loadCatalogueCourses());

  it("races the calendar's version of a track instead of the shared one", () => {
    const idx = season([own]);
    expect(idx.getCourse("ridge")).toEqual(own);
    expect(idx.getCourse("circuit")).toEqual(loadSeasonContent("v5").getCourse("circuit"));
    // the shared track is untouched: v4 still races it
    expect(loadSeasonContent("v4").getCourse("ridge")).toEqual(shared);
  });
  it("replaces catalogue tracks of courses-v3 too", () => {
    const steps = loadSeasonContent("v4").getCourse("steps");
    const mine = { ...steps, version: steps.version + 1 };
    expect(season([mine]).getCourse("steps")).toEqual(mine);
  });
  it("needs another version, a catalogue track and no repeats", () => {
    expect(() => season([{ ...shared }])).toThrow(/needs another/);
    expect(() => season([own, own])).toThrow(/repeats/);
    expect(() => season([{ ...own, id: "moon" }])).toThrow(/catalogue/);
  });
  it("is absent before the v5, so v3 and v4 race the shared tracks", () => {
    for (const rs of ["v3", "v4"]) expect(loadCalendar(rs).courses).toBeUndefined();
  });
  it("gives the v5 its own six tracks, one version past the shared one (F-10 3b.2)", () => {
    const mine = loadCalendar("v5").courses ?? [];
    expect(mine.map((c) => c.id).sort()).toEqual(
      ["canyon", "crossing", "open-sky", "ridge", "sprint", "steps"].sort(),
    );
    for (const c of mine) {
      const v4 = loadSeasonContent("v4").getCourse(c.id);
      expect(c.version).toBe(v4.version + 1);
      expect(loadSeasonContent("v5").getCourse(c.id)).toEqual(c);
    }
  });
});

describe("a ruleset's own growth (ADR-0041)", () => {
  const cal = loadCalendar("v5");
  const shared = loadContent().getFalconess("eleonora").growth;
  const mine = { agility: 0.1, stamina: 0.2, technique: 0, courage: 0, intelligence: 0 };
  const season = (growth: unknown) =>
    withCalendar(loadContent(), Calendar.parse({ ...cal, growth }), loadCatalogueCourses());

  it("trains the calendar's growth instead of the shared one, and only hers", () => {
    const idx = season({ alcotana: mine });
    expect(idx.getFalconess("alcotana").growth).toEqual(mine);
    expect(idx.falconess.get("alcotana")?.growth).toEqual(mine);
    expect(idx.getFalconess("eleonora").growth).toEqual(shared);
  });
  it("needs a known Falconess, the five stats and the same cap as hers (0.3)", () => {
    expect(() => season({ nobody: mine })).toThrow(/unknown falconess "nobody"/);
    expect(() => season({ eleonora: { agility: 0.1 } })).toThrow();
    expect(() => season({ eleonora: { ...mine, agility: 0.4 } })).toThrow();
  });
  it("gives Eleonora Stamina 0.2 and Agility 0.1 in the v5; v1 to v4 keep hers (M1)", () => {
    expect(loadSeasonContent("v5").getFalconess("eleonora").growth).toEqual(mine);
    for (const rs of ["v1", "v2", "v3", "v4"])
      expect(loadSeasonContent(rs).getFalconess("eleonora").growth, rs).toEqual(shared);
    for (const rs of ["v3", "v4"]) expect(loadCalendar(rs).growth, rs).toBeUndefined();
    expect(Object.keys(cal.growth ?? {})).toEqual(["eleonora"]);
  });
});

describe("the companions the game recommends (ADR-0049)", () => {
  const cal = loadCalendar("v5");
  const season = (companions: unknown) =>
    withCalendar(loadContent(), Calendar.parse({ ...cal, companions }), loadCatalogueCourses());

  it("names a pair for each Falconess with a repertoire, in the order of the hangar", () => {
    const makers = ["koryu", "boneyard", "altair", "steinhaus"];
    expect(Object.keys(cal.companions ?? {}).sort()).toEqual(
      Object.keys(cal.repertoire ?? {}).sort(),
    );
    for (const [id, pair] of Object.entries(cal.companions ?? {})) {
      const at = pair.map((m) => makers.indexOf(m));
      expect(at[0], id).toBeGreaterThanOrEqual(0);
      expect(at[1], id).toBeGreaterThan(at[0] ?? 0);
    }
  });

  it("needs known names and two different crews", () => {
    expect(() => season({ nobody: ["koryu", "altair"] })).toThrow(/unknown falconess "nobody"/);
    expect(() => season({ peregrina: ["koryu", "nope"] })).toThrow(/unknown manufacturer "nope"/);
    expect(() => season({ peregrina: ["koryu", "koryu"] })).toThrow(/the same crew twice/);
  });
});

describe("a Falconess's repertoire (ADR-0042)", () => {
  const cal = loadCalendar("v5");
  const mine = {
    knows: "sprint-kick",
    kit: ["clean-start-v5", "curve-breath"],
    whites: ["clean-start-v5", "curve-breath", "mile-kick", "sprint-kick", "second-wind"],
  };
  const season = (repertoire: unknown, over: object = {}, base = loadContent()) =>
    withCalendar(base, Calendar.parse({ ...cal, ...over, repertoire }), loadCatalogueCourses());
  /** `mine` with one white changed for `id`. */
  const withWhite = (id: string) => ({
    peregrina: { ...mine, whites: [...mine.whites.slice(0, 4), id] },
  });

  it("goes on the sheet of the Falconess it names, and only hers", () => {
    const idx = season({ peregrina: mine });
    expect(idx.getFalconess("peregrina").repertoire).toEqual(mine);
    expect(idx.falconess.get("peregrina")?.repertoire).toEqual(mine);
    expect(idx.getFalconess("lanaria").repertoire).toBeUndefined();
    expect(loadContent().getFalconess("peregrina").repertoire).toBeUndefined();
  });

  it("is absent before the v5: v3 and v4 seasons have none", () => {
    for (const rs of ["v3", "v4"]) expect(loadCalendar(rs).repertoire, rs).toBeUndefined();
  });

  it("needs a known Falconess", () => {
    expect(() => season({ nobody: mine })).toThrow(/repertoire: unknown falconess "nobody"/);
  });

  it("lists only generic active whites that exist", () => {
    const bad = (id: string, why: RegExp) => expect(() => season(withWhite(id)), id).toThrow(why);
    bad("nope", /peregrina: unknown skill "nope"/);
    bad("lead-kick-gold", /"lead-kick-gold" is not a generic active white/);
    bad("stoop-strike", /"stoop-strike" is not a generic active white/);
    bad("stoop-strike-inherited", /"stoop-strike-inherited" is not a generic active white/);
    bad("pack-regen", /"pack-regen" is not a generic active white/);
    expect(() => season(withWhite("lead-kick"))).not.toThrow();
  });

  it("lists only skills of the calendar's ruleset, and a kit of whites with a gold there", () => {
    // `sprint-kick` is of the v5 only; `second-wind` has no `rulesets`, so every version has it
    expect(() => season({ peregrina: mine }, { rulesetVersion: "v4" })).toThrow(
      /"sprint-kick" is not in ruleset v4/,
    );
    expect(() => season({ peregrina: mine }, { rulesetVersion: "v4" })).not.toThrow(/second-wind/);
    expect(() => season({ peregrina: { ...mine, kit: ["clean-start-v5", "mile-kick"] } })).toThrow(
      /kit skill "mile-kick" has no gold/,
    );
    // a white every ruleset has, whose gold is of the v5 only: a kit skill there and not in the v4
    const base = loadContent();
    const skills = new Map(base.skills);
    for (const id of mine.whites) {
      const { rulesets: _, ...everywhere } = base.getSkill(id);
      skills.set(id, everywhere);
    }
    const open = { ...base, skills };
    expect(() => season({ peregrina: mine }, {}, open)).not.toThrow();
    expect(() => season({ peregrina: mine }, { rulesetVersion: "v4" }, open)).toThrow(
      /kit skill "curve-breath" has no gold/,
    );
  });
});
