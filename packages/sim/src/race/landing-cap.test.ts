import { loadCatalogueCourses, loadContent } from "@falconess/content";
import { type Course, RaceLog } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import {
  CURRENT_RULESET,
  RULESET_V3,
  RULESET_V4,
  RULESET_V5,
  type Ruleset,
} from "../rulesets/index.js";
import { simulateRace } from "./engine.js";
import { neutralFixtureEntry } from "./fixtures.js";
import { landingKeepPm } from "./physics.js";

/**
 * ADR-0040: landing never speeds a runner up in the v5 (`landKeepMaxPm`). The v4 keeps its landing,
 * which passes 1000 ‰ from technique 1026 on, and its logs are valid all the same.
 */
const content = loadContent();
const catalogue = new Map(loadCatalogueCourses().map((c) => [c.id, c]));
const courseOf = (id: string): Course => catalogue.get(id) ?? content.getCourse(id);
/** The four tracks with jumps where the audit measured a gain (docs/auditorias, M4). */
const COURSES = ["steps", "breakaway", "ridge", "circuit"];
const PLAIN = { landLossPm: 1000 };

const race = (ruleset: Ruleset, technique: number, course: string) =>
  simulateRace(
    ruleset,
    [
      neutralFixtureEntry({
        runnerId: "a",
        laneIndex: 0,
        style: "dive",
        position: "closer",
        stats: { agility: 900, stamina: 900, technique, courage: 900, intelligence: 900 },
      }),
    ],
    courseOf(course),
    "landing-cap",
    { detail: "full" },
  );
const losses = (log: RaceLog): number[] =>
  (log.events ?? []).flatMap((e) =>
    e.kind === "landing" ? [e.speedLossMms] : e.kind === "touchdown" ? [e.lossMms] : [],
  );
const lowest = (ruleset: Ruleset): number =>
  Math.min(...COURSES.flatMap((id) => losses(race(ruleset, 1200, id))));

describe("landing keeps at most what she brought (ADR-0040)", () => {
  it("the v5 stops at 1000 ‰; below technique 1026 it lands like the v4", () => {
    const keep = (r: Ruleset, t: number) => landingKeepPm(r.race, t, PLAIN);
    for (let t = 0; t <= 1200; t += 1)
      expect(keep(RULESET_V5, t)).toBe(Math.min(1000, keep(RULESET_V4, t)));
    expect([1025, 1026, 1200].map((t) => keep(RULESET_V4, t))).toEqual([1000, 1001, 1030]);
    expect(keep(RULESET_V5, 1200)).toBe(1000);
    // its race moves only this and the room for skills (ADR-0052)
    expect(RULESET_V5.race).toEqual({ ...RULESET_V4.race, landKeepMaxPm: 1000, maxSkills: 24 });
    expect(RULESET_V4.race.landKeepMaxPm).toBeUndefined();
    expect(RULESET_V3.race.landKeepMaxPm).toBeUndefined();
    expect(CURRENT_RULESET.race.landKeepMaxPm).toBe(1000);
  });

  it("no landing of the v5 gains speed at technique 1200; the v4's still do", () => {
    expect(lowest(RULESET_V5)).toBeGreaterThanOrEqual(0);
    expect(lowest(RULESET_V4)).toBeLessThan(0);
  });

  it("both logs are valid", () => {
    for (const ruleset of [RULESET_V4, RULESET_V5])
      for (const id of COURSES)
        expect(RaceLog.safeParse(race(ruleset, 1200, id)).error?.issues ?? []).toEqual([]);
  });

  it("at technique 900, the Normal cap, the v5 runs the same race with and without it", () => {
    const { landKeepMaxPm: _, ...open } = RULESET_V5.race;
    for (const id of COURSES)
      expect(race({ ...RULESET_V5, race: open }, 900, id)).toEqual(race(RULESET_V5, 900, id));
  });
});
