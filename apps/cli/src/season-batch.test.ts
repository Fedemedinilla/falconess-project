import { loadContent, loadSeasonContent } from "@falconess/content";
import { BlackBox, type SeasonState } from "@falconess/schema";
import {
  advanceSeason,
  newSeason,
  RULESET_V1,
  RULESET_V2,
  RULESET_V4,
  RULESET_V5,
  type SimContext,
  withRepertoire,
} from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { newNumbers } from "./balance/new-numbers.js";
import { goalFlagged, goalPassRate } from "./goal-rate.js";
import { REFERENCE_HANGAR, referencePolicy } from "./policy.js";
import {
  addSpecialization,
  GRADE_ORDER,
  loadedBoxes,
  renderLoadedBoxes,
  renderSeasonBatch,
  runLoadedBoxes,
  runSeasonBatch,
  type SeasonBatchSummary,
} from "./season-batch.js";

const ctx: SimContext = { ruleset: RULESET_V1, content: loadContent() };
/** The skills of a box, emptied to compare the rest. */
const EMPTY = { skills: [], skillStars: [], unique: undefined };

/** The states of each season of a batch, start to end, played here to count what it reports. */
function seasonsOf(
  ctx: SimContext,
  falconessId: string,
  runs: number,
  seedPrefix = "batch",
  parents: readonly BlackBox[] = [],
): SeasonState[][] {
  const start = newNumbers(
    ctx,
    withRepertoire(ctx, {
      kind: "start",
      falconessId,
      hangar: [...REFERENCE_HANGAR],
      parents: [...parents],
    }),
  );
  return Array.from({ length: runs }, (_, i) => {
    const states = [newSeason(ctx, `${seedPrefix}-${i}`, start)];
    for (let s = states[0]; s?.status === "active"; ) {
      s = advanceSeason(ctx, s, referencePolicy(ctx, s));
      states.push(s);
    }
    return states;
  });
}

describe("pnpm sim:season-batch", () => {
  // v2 plays the careful reference policy, v1 the lowest-stat one (referencePolicy)
  it.each([RULESET_V2, RULESET_V1])(
    "counts grades, completions and goal passes consistently, deterministically ($version)",
    (ruleset) => {
      const ctx: SimContext = { ruleset, content: loadContent() };
      const runs = 4;
      const m = runSeasonBatch(ctx, "cernicala", runs);
      expect(runSeasonBatch(ctx, "cernicala", runs)).toEqual(m);
      expect(GRADE_ORDER.reduce((n, g) => n + (m.grades[g] ?? 0), 0)).toBe(runs);
      const failed = Object.values(m.failTurns).reduce((n, k) => n + k, 0);
      expect(m.completed + failed).toBe(runs);
      expect(m.goals.map((g) => g.goal.turn)).toEqual([12, 24, 36, 46]);
      expect(m.goals[0]?.reached).toBe(runs); // every season runs its first goal race
      for (const g of m.goals) expect(g.passed).toBeLessThanOrEqual(g.reached);
      // a completed season passed every goal
      expect(m.goals.at(-1)?.passed).toBe(m.completed);
      expect(m.races).toBe(m.goals.reduce((n, g) => n + g.reached, 0));
      // every goal race has a place; the first slot is the wins
      expect(m.places.reduce((n, k) => n + k, 0)).toBe(m.races);
      expect(m.places[0]).toBe(m.wins);
      expect(m.goals.reduce((n, g) => n + g.won, 0)).toBe(m.wins);
      for (const g of m.goals) expect(g.won).toBeLessThanOrEqual(g.passed);
      expect(m.allWon).toBeLessThanOrEqual(m.completed);
      expect(m.specialization.seasons).toBe(m.completed);

      const text = renderSeasonBatch(m).join("\n");
      expect(text).toContain("cernicala  runs 4");
      expect(text).toContain("T46 canyon ≤ 3: passed");
      expect(text).toMatch(/mean seasonScore \d+ = stats \d+ \+ skills \d+ \+ races \d+/);
      expect(text).toMatch(
        /goal races: [\d.]+ per season {2}won \d+% {2}podium \d+% {2}places 1st…8th ([\d.]+ \/ ){7}[\d.]+ % {2}seasons that won every goal race \d+%/,
      );
      expect(text).toMatch(/T12 sprint ≤ \d: .* won\/reached \d+%/);
    },
  );

  it("flags a goal under 80 % of the seasons that reached it, not of all seasons (21.1)", () => {
    const goals = ctx.content.getFalconess("peregrina").seasonGoals;
    const m: SeasonBatchSummary = {
      ...runSeasonBatch(ctx, "peregrina", 0),
      runs: 100,
      // T12 46 of 100; T24 42 of the 46 that ran it; T36 none ran it
      goals: [
        { goal: goals[0], reached: 100, passed: 46, won: 20 },
        { goal: goals[1], reached: 46, passed: 42, won: 23 },
        { goal: goals[2], reached: 0, passed: 0, won: 0 },
      ].flatMap((g) => (g.goal ? [{ ...g, goal: g.goal }] : [])),
    };
    const lines = renderSeasonBatch(m).filter((l) => l.trim().startsWith("T"));
    expect(lines[0]).toMatch(
      /passed 46% {2}reached 100% {2}passed\/reached 46% {2}won\/reached 20% {2}< 80%$/,
    );
    expect(lines[1]).toMatch(
      /passed 42% {2}reached 46% {2}passed\/reached 91% {2}won\/reached 50%$/,
    );
    expect(lines[2]).toMatch(/passed 0% {2}reached 0% {2}passed\/reached — {2}won\/reached —$/);
  });

  it("specialization counts the stats at 800 and 1000 and the 2nd − 3rd gap", () => {
    const sp = { seasons: 0, atLeast800: 0, atLeast1000: 0, gap2nd3rd: 0 };
    addSpecialization(sp, {
      agility: 1003,
      stamina: 658,
      technique: 581,
      courage: 389,
      intelligence: 700,
    });
    addSpecialization(sp, {
      agility: 1200,
      stamina: 678,
      technique: 1064,
      courage: 564,
      intelligence: 730,
    });
    expect(sp).toEqual({ seasons: 2, atLeast800: 3, atLeast1000: 3, gap2nd3rd: 42 + 334 });
    const text = renderSeasonBatch({ ...runSeasonBatch(ctx, "peregrina", 0), specialization: sp });
    expect(text.join("\n")).toContain("stats ≥ 800 1.50  ≥ 1000 1.50  2nd − 3rd stat 188");
  });

  it("goal-rate: the rate and the flag use the seasons that reached the goal", () => {
    expect(goalPassRate(4, 5)).toBe(0.8);
    expect(goalPassRate(0, 0)).toBeNull();
    expect(goalFlagged(4, 5)).toBe(false);
    expect(goalFlagged(3, 4)).toBe(true);
    expect(goalFlagged(27, 28)).toBe(false); // 27 % of all seasons, 96 % of those that ran it
    expect(goalFlagged(0, 0)).toBe(false);
  });

  // F-9a (plan of F-9, owner 2026-12-12): what the season does with skill points and hints
  describe("the skill economy (v5 kit, F-9a)", () => {
    const v5: SimContext = { ruleset: RULESET_V5, content: loadSeasonContent("v5") };
    const v4: SimContext = { ruleset: RULESET_V4, content: loadSeasonContent("v4") };
    // 8: with F-10.P3 (ADR-0029) none of Cernícala's first 4 v5 seasons reaches her last goal week
    const runs = 8;

    it("counts points earned and spent, the last goal week, golds, kit and hints by source", () => {
      const m = runSeasonBatch(v5, "cernicala", runs);
      expect(runSeasonBatch(v5, "cernicala", runs)).toEqual(m);
      const e = m.economy;
      expect(e).toBeDefined();
      if (!e) return;
      // what she earned less what she spent is what she has left
      expect(e.earned - e.spent).toBe(m.ptsLeft);
      expect(e.earnedLast).toBeGreaterThan(0);
      expect(e.earnedLast).toBeLessThanOrEqual(e.earned);
      // her kit's two whites and two golds start with a hint; no parents in the batch
      expect(e.hints.start).toBe(4 * runs);
      expect(e.hints.crew).toBeGreaterThan(0);
      expect(e.golds).toBeLessThanOrEqual(e.kitLearned + e.hints.crew + e.hints.bond);
      expect(e.kitLearned).toBeGreaterThan(0);
      // no boxes, nothing inherited
      expect(e.inheritedLearned).toBe(0);
      const text = renderSeasonBatch(m).join("\n");
      expect(text).toMatch(
        /skill economy \(report only\): points earned \d+ {2}spent \d+ {2}earned in the last goal week or after \d+ {2}golds [\d.]+ {2}from her kit [\d.]+ {2}inherited [\d.]+ {2}hints: start [\d.]+ {2}crew [\d.]+ {2}bond [\d.]+ per season/,
      );
    });

    it("counts the skills of her kit and each source's hints as the seasons have them", () => {
      const family = (id: string) => v5.content.getSkill(id).upgradeOf ?? id;
      // her repertoire's kit is not the one of her sheet
      const { repertoire, skillKit } = v5.content.getFalconess("peregrina");
      expect(repertoire?.kit).not.toEqual(skillKit);
      const seasons = seasonsOf(v5, "peregrina", runs);
      const learned = seasons.flatMap((states) => states.at(-1)?.learnedSkills ?? []);
      const e = runSeasonBatch(v5, "peregrina", runs).economy;
      const ofKit = learned.filter((id) => repertoire?.kit.includes(family(id)));
      expect(e?.kitLearned).toBe(ofKit.length);
      expect(e?.golds).toBe(learned.filter((id) => family(id) !== id).length);

      // one per skill whose hint rose, of the source the log gives its family in that input
      const hints = { start: 4 * runs, crew: 0, bond: 0 };
      // the two cases a wrong count misses: a bond that raises the white too, and a crew that
      // raises later what a bond taught
      let bondWhites = 0;
      let afterBond = 0;
      const logged = (s: SeasonState) => s.log.flatMap((entry) => entry.hints ?? []);
      const byBond = (hs: ReturnType<typeof logged>) =>
        hs.filter((h) => h.source === "bond").map((h) => family(h.skill));
      for (const states of seasons)
        for (const [i, after] of states.entries()) {
          const before = states[i - 1];
          if (before === undefined) continue;
          const old = logged(before);
          const fresh = logged(after).slice(old.length);
          for (const [id, pm] of Object.entries(after.skillHints ?? {})) {
            if (pm === before.skillHints?.[id]) continue;
            expect(fresh.map((h) => family(h.skill))).toContain(family(id));
            if (byBond(fresh).includes(family(id))) {
              hints.bond++;
              if (family(id) === id) bondWhites++;
            } else {
              hints.crew++;
              if (byBond(old).includes(family(id))) afterBond++;
            }
          }
        }
      expect(bondWhites).toBeGreaterThan(0);
      expect(afterBond).toBeGreaterThan(0);
      expect(e?.hints).toEqual(hints);
    });

    it("counts a bond's gold by the log: with a repertoire it may not be the crew's own", () => {
      // one crew, whose bond brings a closer's gold: Peregrina's list has none of the closer's
      const crew = v5.content.getManufacturer(v5.content.getFrame("shiden").manufacturer).crew;
      expect(crew.bondGold).toBe("closer-kick-gold");
      expect(v5.content.getFalconess("peregrina").repertoire?.whites).not.toContain("closer-kick");
      const m = runSeasonBatch(v5, "peregrina", 2, ["shiden"]);
      expect(m.economy?.hints.bond).toBeGreaterThan(0);
    });

    it("is not measured nor printed without the kit rules (v4)", () => {
      const m = runSeasonBatch(v4, "cernicala", 2);
      expect(m.economy).toBeUndefined();
      expect(renderSeasonBatch(m).join("\n")).not.toContain("skill economy");
    });
  });

  // ADR-0042: what two boxes full of skills give her, next to the same boxes without them
  describe("--loaded-boxes", () => {
    const v5: SimContext = { ruleset: RULESET_V5, content: loadSeasonContent("v5") };

    it("loads what her season does not teach her and can fire, and changes nothing else", () => {
      for (const id of v5.content.falconess.keys()) {
        const { loaded, bare } = loadedBoxes(v5, id);
        const f = v5.content.getFalconess(id);
        expect(loaded.map((b) => ({ ...b, factors: { ...b.factors, ...EMPTY } }))).toEqual(
          bare.map((b) => ({ ...b, factors: { ...b.factors, ...EMPTY } })),
        );
        expect(new Set(loaded.map((b) => b.falconessId)).size).toBe(2);
        const golds = loaded.flatMap((b) => b.factors.skills);
        expect(new Set(golds).size, id).toBe(golds.length);
        for (const g of golds) {
          const skill = v5.content.getSkill(g);
          if (skill.kind !== "active") throw new Error(`${g} is not active`);
          expect(f.repertoire?.whites, `${id} ${g}`).not.toContain(skill.upgradeOf);
          expect([undefined, f.preferredPosition]).toContain(skill.trigger.runningPosition);
        }
        for (const b of loaded) {
          // a box holds three skills at most
          expect(BlackBox.safeParse(b).success, id).toBe(true);
          const mother = v5.content.getFalconess(b.falconessId);
          expect(mother.uniqueSkills).toContain(b.factors.unique?.skill);
          expect(b.factors.unique?.stars, id).toBe(3);
          expect(b.factors.skillStars, id).toEqual(b.factors.skills.map(() => 3));
        }
        for (const b of bare) expect(b.factors.unique).toBeUndefined();
      }
      // Peregrina, a closer whose list has none of the closer's
      const peregrina = loadedBoxes(v5, "peregrina").loaded.flatMap((b) => b.factors.skills);
      expect(peregrina.sort()).toEqual(["closer-breath-gold", "closer-kick-gold"]);
    });

    it("plays the same seasons with and without them, and counts what they opened", () => {
      // seeds where she buys whites from outside and one of their golds
      const runs = 4;
      const r = runLoadedBoxes(v5, "peregrina", runs, REFERENCE_HANGAR, "loaded-12");
      expect(r.boxes).toEqual(loadedBoxes(v5, "peregrina").loaded);
      const inherited = seasonsOf(v5, "peregrina", runs, "loaded-12", r.boxes)
        .flatMap((states) => states.at(-1) ?? [])
        .flatMap((s) => s.learnedSkills.filter((id) => s.inheritedSkills?.includes(id)));
      const golds = inherited.filter((id) => v5.content.getSkill(id).upgradeOf !== undefined);
      expect(golds.length).toBeGreaterThan(0);
      expect(golds.length).toBeLessThan(inherited.length);
      expect(r.loaded.economy?.inheritedLearned).toBe(inherited.length);
      expect(r.loaded.economy?.inheritedGolds).toBe(golds.length);
      expect(r.bare.economy?.inheritedLearned).toBe(0);
    });

    it("prints each measure in two columns, the loaded boxes first", () => {
      const { loaded: boxes } = loadedBoxes(v5, "peregrina");
      const none = runSeasonBatch(v5, "peregrina", 0);
      if (!none.economy) throw new Error("the v5 has the economy");
      const loaded: SeasonBatchSummary = {
        ...none,
        runs: 8,
        completed: 7,
        races: 30,
        wins: 24,
        grades: { S: 1, A: 2, B: 3, C: 2 },
        score: { stats: 24000, skills: 1200, races: 2000 },
        skillsLearned: 44,
        ptsLeft: 1000,
        economy: { ...none.economy, golds: 18, inheritedLearned: 12, inheritedGolds: 2 },
      };
      const bare: SeasonBatchSummary = {
        ...none,
        runs: 8,
        completed: 6,
        races: 28,
        wins: 21,
        grades: { A: 1, B: 4, C: 3 },
        score: { stats: 23200, skills: 1000, races: 1800 },
        skillsLearned: 40,
        ptsLeft: 1240,
        economy: { ...none.economy, golds: 16 },
      };
      expect(renderLoadedBoxes({ boxes, loaded, bare })).toEqual([
        "",
        "peregrina  runs 8  boxes at 3★: alcotana (closer-breath-gold, hobby-dash) · azora (closer-kick-gold, azure-glide)",
        "                        loaded   no skills",
        "  completed              87.5%       75.0%",
        "  graded ≥ B             75.0%       62.5%",
        "  graded ≥ A             37.5%       12.5%",
        "  mean seasonScore        3400        3250",
        "  goal races won         80.0%       75.0%",
        "  skills learned          5.50        5.00",
        "  golds learned           2.25        2.00",
        "  inherited learned       1.50        0.00",
        "    golds of them         0.25        0.00",
        "  skill points left        125         155",
      ]);
    });

    it("needs a ruleset with repertoires", () => {
      const v4: SimContext = { ruleset: RULESET_V4, content: loadSeasonContent("v4") };
      expect(() => loadedBoxes(v4, "peregrina")).toThrow("has no repertoires");
    });
  });
});
