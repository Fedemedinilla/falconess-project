import { loadSeasonContent } from "@falconess/content";
import { courseLength, type EntryInput, type RaceEntry, type RaceLog } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { RULESET_V5, type Ruleset } from "../rulesets/index.js";
import { simulateRace } from "./engine.js";
import { freezeEntry } from "./entry.js";
import { PLAYER_RUNNER_ID } from "./field.js";

/** F-10.P2 (ADR-0029 §P2): before the final a runner ahead of her window holds back. */
const content = loadSeasonContent("v5");
const P = RULESET_V5.positions;
/** v5 with every position knob but the hold. */
const NO_HOLD: Ruleset = {
  ...RULESET_V5,
  positions: {
    mixedField: true,
    ...(P?.pacePm === undefined ? {} : { pacePm: P.pacePm }),
    ...(P?.refAgilityBeforeFinal === undefined
      ? {}
      : { refAgilityBeforeFinal: P.refAgilityBeforeFinal }),
  },
};
const SEEDS = Array.from({ length: 24 }, (_, i) => `hold-${i}`);
const COURSE = content.getCourse("sprint");
const STATS = { agility: 500, stamina: 500, technique: 500, courage: 500, intelligence: 500 };
/** Our windows' front edge (field of 8): stalk 4th, closer 6th. */
const FRONT: Record<string, number> = { lead: 0, pack: 1, stalk: 3, closer: 5 };

function input(runnerId: string, frameId: string): EntryInput {
  return {
    runnerId,
    kind: runnerId === PLAYER_RUNNER_ID ? "player" : "rival",
    falconessId: null,
    baseStats: STATS,
    mood: 0,
    positionAptitude: { lead: "A", pack: "A", stalk: "A", closer: "A" },
    frameId,
    parts: [],
    quirks: [],
    learnedSkills: [],
    durability: null,
  };
}

/** An even field, two of each position on generic wings, every stat and letter alike. */
const EVEN = ["falke", "horizon", "erzherzog", "hayate", "nimbus", "sylphe", "etoile", "shiden"];
const evenField = (): RaceEntry[] =>
  EVEN.map((frameId, lane) =>
    freezeEntry(RULESET_V5, content, input(`rival-${lane + 1}`, frameId), COURSE, lane),
  );

/**
 * Middle-phase rows where a stalk or closer runs two places or more ahead of her window (at the
 * edge she is let go and comes back, so one place ahead is the hold working), and her hp at the
 * final.
 */
function aheadAndHp(log: RaceLog, entries: readonly RaceEntry[]) {
  const F = log.frames;
  if (F === undefined) throw new Error("no frames");
  const L = courseLength(COURSE) * 1000;
  const lanes = [...entries].sort((a, b) => a.laneIndex - b.laneIndex);
  let ahead = 0;
  let rows = 0;
  let hp = 0;
  const seen = new Set<number>();
  for (let r = 1; r < F.tick.length; r++) {
    const pos = F.runners.map((x) => x.posMm[r] ?? 0);
    lanes.forEach((e, i) => {
      const p = pos[i] ?? 0;
      if (e.position !== "stalk" && e.position !== "closer") return;
      if (p * 6 < L) return;
      if (p * 3 >= 2 * L) {
        if (!seen.has(i)) hp += F.runners[i]?.hp[r] ?? 0;
        seen.add(i);
        return;
      }
      const front = pos.filter((q) => q > p).length;
      rows += 1;
      if (front < (FRONT[e.position] ?? 0) - 1) ahead += 1;
    });
  }
  return { ahead, rows, hp };
}

describe("hold back ahead of the window (v5, F-10.P2)", () => {
  it("keeps stalks and closers behind the front of their window before the final", () => {
    let on = { ahead: 0, rows: 0, hp: 0 };
    let off = { ahead: 0, rows: 0, hp: 0 };
    for (const seed of SEEDS) {
      const entries = evenField();
      const a = aheadAndHp(
        simulateRace(RULESET_V5, entries, COURSE, seed, { detail: "full" }),
        entries,
      );
      const b = aheadAndHp(
        simulateRace(NO_HOLD, entries, COURSE, seed, { detail: "full" }),
        entries,
      );
      on = { ahead: on.ahead + a.ahead, rows: on.rows + a.rows, hp: on.hp + a.hp };
      off = { ahead: off.ahead + b.ahead, rows: off.rows + b.rows, hp: off.hp + b.hp };
    }
    expect(on.ahead / on.rows).toBeLessThan((0.3 * off.ahead) / off.rows);
  });

  it("drains hpPm of her hp while held: the back reaches the final with more of it", () => {
    const H = RULESET_V5.positions?.hold;
    if (H === undefined) throw new Error("v5 has no hold");
    const FULL: Ruleset = {
      ...RULESET_V5,
      positions: { ...RULESET_V5.positions, mixedField: true, hold: { ...H, hpPm: 1000 } },
    };
    let saved = 0;
    let full = 0;
    for (const seed of SEEDS) {
      const entries = evenField();
      const run = (r: Ruleset) =>
        aheadAndHp(simulateRace(r, entries, COURSE, seed, { detail: "full" }), entries).hp;
      saved += run(RULESET_V5);
      full += run(FULL);
    }
    expect(saved).toBeGreaterThan(full);
  });

  it("never holds a lead: her window starts at the front", () => {
    const entries = Array.from({ length: 8 }, (_, lane) =>
      freezeEntry(RULESET_V5, content, input(`rival-${lane + 1}`, "falke"), COURSE, lane),
    );
    for (const e of entries) expect(e.position).toBe("lead");
    for (const seed of SEEDS.slice(0, 6))
      expect(simulateRace(RULESET_V5, entries, COURSE, seed)).toEqual(
        simulateRace(NO_HOLD, entries, COURSE, seed),
      );
  });
});
