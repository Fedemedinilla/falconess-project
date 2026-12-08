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
const { velPerMms: VEL_PER_MMS, posPerMm: POS_PER_MM } = engineUnits(RULESET_V3.race);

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
        const pos: number[][] = entries.map(() => []);
        const log = simulateRaceProbed(
          DRAFT,
          entries,
          courseOf(id),
          `clean/${id}/${level}`,
          (_t, A) => {
            for (let i = 0; i < entries.length; i++) {
              dash[i]?.push(((A.state.flags[i] ?? 0) & F_DASH) !== 0);
              vCore[i]?.push(A.state.vCore[i] ?? 0);
              pos[i]?.push(A.state.pos[i] ?? 0);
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
          // where the banners put it: her position when the tick began (after the tick before)
          expect(e?.posMm).toBeGreaterThan(0);
          expect(e?.posMm).toBe(Math.floor((pos[lane]?.[ends - 1] ?? 0) / POS_PER_MM));
        }
      }
  });

  it("a crash is not the start: one log before a crash, none for a start dash a crash cuts", () => {
    // a 30-energy tank cannot lift a 60 jump: every runner crashes there and the crash sets a
    // recovery dash. At 5 m the start dash is still running (it ends ≈ tick 9 on the flat); at
    // 20 m it has ended. Either way the recovery dash's end is not logged.
    const jumpAt = (flat: number): Course => ({
      id: `jump-at-${flat}`,
      version: 1,
      traits: [],
      entries: 8,
      textKey: "course.jump-at",
      segments: [
        { type: "flat", length: flat },
        { type: "jump", length: 50, liftRequired: 60 },
        { type: "flat", length: 1000 },
      ],
    });
    const lowTank = (): RaceEntry[] => field(300).map((e) => ({ ...e, energy: 30 }));
    for (const [flat, before] of [
      [5, 0],
      [20, 1],
    ] as const) {
      const entries = lowTank();
      const dash: boolean[][] = entries.map(() => []);
      const log = simulateRaceProbed(
        DRAFT,
        entries,
        jumpAt(flat),
        `clean/crash/${flat}`,
        (_t, A) => {
          for (let i = 0; i < entries.length; i++)
            dash[i]?.push(((A.state.flags[i] ?? 0) & F_DASH) !== 0);
        },
        { detail: "full" },
      );
      for (let lane = 0; lane < entries.length; lane++) {
        const crash = (log.events ?? []).find((e) => e.kind === "jumpFail" && e.lane === lane);
        expect(crash, `${flat} m lane ${lane}: the crash happens`).toBeDefined();
        const crashTick = crash?.tick ?? -1;
        // the start dash was (5 m) or was not (20 m) still running when she crashed
        expect(dash[lane]?.slice(0, crashTick).every((d) => d)).toBe(before === 0);
        const got = cleanStarts(log.events, lane);
        expect(got, `${flat} m lane ${lane}`).toHaveLength(before);
        for (const e of got) expect(e.tick).toBeLessThan(crashTick);
        // the recovery dash did end on the ground after the crash (so the guard is exercised)
        const ends = dash[lane]?.findIndex((d, t) => t > crashTick && !d) ?? -1;
        expect(ends).toBeGreaterThan(crashTick);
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
