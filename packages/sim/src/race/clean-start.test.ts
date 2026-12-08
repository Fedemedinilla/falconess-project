import { loadCatalogueCourses, loadContent } from "@falconess/content";
import type { Course, Position, RaceEntry, RaceEvent, RaceStats, Style } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { RULESET_V3 } from "../rulesets/index.js";
import { simulateRace, simulateRaceProbed } from "./engine.js";
import { neutralFixtureEntry } from "./fixtures.js";
import { F_DASH } from "./state.js";
import { techDashUntilPm, techniqueOf, withTechnique } from "./technique.js";
import { engineUnits } from "./units.js";

/**
 * «Salida limpia» (docs/design/stats-con-verbo.md §4.2): with the draft dash knob on, the log
 * carries one `cleanStart` per runner, at the tick the engine ends her start dash (the first tick
 * her body speed is at or past her own end, so she runs it without the dash), with her end ‰ and
 * the body speed the dash left her at. With the knob off (v1, v2, v3) there is none.
 */
const content = loadContent();
const catalogue = new Map(loadCatalogueCourses().map((c) => [c.id, c]));
const courseOf = (id: string): Course => catalogue.get(id) ?? content.getCourse(id);
const TRACKS = ["sprint", "steps", "circuit", "ridge", "canyon"];
const DRAFT = withTechnique(RULESET_V3, { dashTechPm: 100 }, RULESET_V3.version);
const VEL_PER_MMS = engineUnits(RULESET_V3.race).velPerMms;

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
/** Eight runners, two per wing in its default position, technique spread from 300 to 1000. */
function field(level: number): RaceEntry[] {
  return Array.from({ length: 8 }, (_, j) => {
    const [style, position] = ROLES[j % 4] ?? ["hover", "stalk"];
    return neutralFixtureEntry({
      runnerId: `r${j}`,
      laneIndex: j,
      style,
      position,
      stats: { ...S(level), technique: 300 + 100 * j },
    });
  });
}

type CleanStart = Extract<RaceEvent, { kind: "cleanStart" }>;
const cleanStarts = (events: readonly RaceEvent[] | undefined, lane: number): CleanStart[] =>
  (events ?? []).filter((e): e is CleanStart => e.kind === "cleanStart" && e.lane === lane);

describe("cleanStart: the log of the clean start", () => {
  it("with the dash knob, every finisher logs one, the tick her start dash ends", () => {
    const K = techniqueOf(DRAFT);
    for (const id of TRACKS)
      for (const level of [300, 750]) {
        const entries = field(level);
        // per lane, per tick: the dash flag and the body speed after the tick
        const dash: boolean[][] = entries.map(() => []);
        const vCore: number[][] = entries.map(() => []);
        const log = simulateRaceProbed(
          DRAFT,
          entries,
          courseOf(id),
          `clean/${id}/${level}`,
          (_t, A) => {
            for (let i = 0; i < entries.length; i++) {
              dash[i]?.push(((A.state.flags[i] ?? 0) & F_DASH) !== 0);
              vCore[i]?.push(A.state.vCore[i] ?? 0);
            }
          },
          { detail: "full" },
        );
        for (const r of log.results) {
          if (r.dnf) continue;
          const lane = r.lane;
          const got = cleanStarts(log.events, lane);
          expect(got, `${id}/${level} lane ${lane}`).toHaveLength(1);
          const ends = dash[lane]?.findIndex((d) => !d) ?? -1;
          expect(ends).toBeGreaterThan(0);
          const e = got[0];
          expect(e?.tick).toBe(ends);
          const tech = entries[lane]?.stats.technique ?? 0;
          expect(e?.endPm).toBe(techDashUntilPm(K, RULESET_V3.race.dashUntilPm, tech));
          expect(e?.speedMms).toBe(Math.floor((vCore[lane]?.[ends - 1] ?? 0) / VEL_PER_MMS));
        }
      }
  });

  it("with the knob off (plain v3) the log has no cleanStart", () => {
    for (const id of TRACKS) {
      const log = simulateRace(RULESET_V3, field(450), courseOf(id), `clean-off/${id}`, {
        detail: "full",
      });
      expect((log.events ?? []).some((e) => e.kind === "cleanStart")).toBe(false);
    }
  });

  it("detail results builds no event, the race is the same", () => {
    const c = courseOf("sprint");
    const full = simulateRace(DRAFT, field(450), c, "clean/results", { detail: "full" });
    const lean = simulateRace(DRAFT, field(450), c, "clean/results", { detail: "results" });
    expect(lean.events ?? []).toHaveLength(0);
    expect(JSON.stringify(lean.results)).toBe(JSON.stringify(full.results));
  });
});
