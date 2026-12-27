import { loadSeasonContent } from "@falconess/content";
import {
  getRuleset,
  LETTERS_UMA,
  lettersOf,
  SEASON_KNOBS_OFF,
  seasonKnobsOf,
  TECHNIQUE_OFF,
  techniqueOf,
} from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { balanceRuleset, courseFor, DRAFTS, draftContent } from "./drafts.js";

describe("balance drafts (stats-con-verbo.md)", () => {
  it("a plain version is its ruleset, untouched", () => {
    expect(balanceRuleset("v3")).toBe(getRuleset("v3"));
    expect(balanceRuleset("v2")).toBe(getRuleset("v2"));
    expect(techniqueOf(balanceRuleset("v3"))).toBe(TECHNIQUE_OFF);
  });

  it("a draft's positions override the v5's knobs; a ruleset without positions keeps none", () => {
    const before = balanceRuleset("v5+v5-antes-s3");
    expect(before.version).toBe("v5");
    expect(before.positions).toEqual({
      ...getRuleset("v5").positions,
      ...DRAFTS["v5-antes-s3"]?.positions,
    });
    expect(before.positions?.hold?.hpPm).toBe(600);
    expect(before.positions?.techFinal).toEqual(getRuleset("v5").positions?.techFinal);
    expect(balanceRuleset("v3+v5-antes-s3").positions).toBeUndefined();
  });

  it("a draft is v3 with its knobs and race constants, still version v3", () => {
    for (const name of Object.keys(DRAFTS)) {
      const R = balanceRuleset(`v3+${name}`);
      expect(R.version).toBe("v3");
      if (lettersOf(R) === null) expect(R.flight).toBe(getRuleset("v3").flight);
    }
    const uma = balanceRuleset("v3+uma-letras");
    expect(uma.flight).toEqual({
      ...getRuleset("v3").flight,
      distancePm: [0, 0, 0, 0, 0, 0, 0, 0],
    });
    expect(lettersOf(uma)).toEqual(LETTERS_UMA);
    expect(lettersOf(balanceRuleset("v3+tp-premio-g2"))).toBe(null);
    const t1 = balanceRuleset("v3+tec-t1");
    expect(techniqueOf(t1)).toEqual({ ...TECHNIQUE_OFF, ...DRAFTS["tec-t1"]?.technique });
    expect(t1.race).toEqual({ ...getRuleset("v3").race, ...DRAFTS["tec-t1"]?.race });
    expect(seasonKnobsOf(t1)).toBe(SEASON_KNOBS_OFF);
    expect("attentive" in t1).toBe(false);
  });

  it("a draft on a base keeps the base's knobs and adds its own", () => {
    const R = balanceRuleset("v3+tp-garra");
    expect(techniqueOf(R)).toEqual(techniqueOf(balanceRuleset("v3+tec-t1")));
    expect(R.race.landBasePm).toBe(830);
    expect("attentive" in R).toBe(false);
    expect(seasonKnobsOf(R).gritPm).toBe(500);
    expect(R.trainingSecondary["train:technique"]).toBe("stamina");
    expect(R.season.riskFlightFail).toBe(0);
    expect(R.season.secondaryGain).toBe(getRuleset("v3").season.secondaryGain);
  });

  it("an unknown draft throws", () => {
    expect(() => balanceRuleset("v3+nope")).toThrow(/unknown draft/);
  });

  it("a draft's goal patches change only its jobs' content, by turn, and keep the rest", () => {
    const content = loadSeasonContent("v3");
    expect(draftContent("v3", content)).toBe(content);
    expect(draftContent("v3+tp-premio", content)).toBe(content);
    const c = draftContent("v3+tp-premio-g2", content);
    const before = content.getFalconess("caracara").seasonGoals;
    const after = c.getFalconess("caracara").seasonGoals;
    expect(after.map((g) => g.turn)).toEqual(before.map((g) => g.turn));
    expect(after.find((g) => g.turn === 46)).toEqual({
      ...before.find((g) => g.turn === 46),
      fieldPm: 950,
      mirrorRival: { floorPm: 950, excessPm: 300 },
    });
    expect(after.find((g) => g.turn === 12)).toEqual(before.find((g) => g.turn === 12));
    expect(c.getFalconess("cernicala")).toBe(content.getFalconess("cernicala"));
    expect(c.getFalconess("peregrina").seasonGoals).toEqual(
      content.getFalconess("peregrina").seasonGoals,
    );
    // the v3 calendar itself is untouched
    expect(content.getFalconess("caracara").seasonGoals.find((g) => g.turn === 46)?.fieldPm).toBe(
      undefined,
    );
  });

  it("a field scale multiplies every goal's field of its list, after the turn patches", () => {
    const content = loadSeasonContent("v3");
    const c = draftContent("v3+ux3-k1100", content);
    const per = (f: string, ex: boolean) =>
      ex ? (c.getFalconess(f).exigenteGoals ?? []) : c.getFalconess(f).seasonGoals;
    const base = draftContent("v3+uma-letras-x3", content);
    const was = (f: string, ex: boolean) =>
      ex ? (base.getFalconess(f).exigenteGoals ?? []) : base.getFalconess(f).seasonGoals;
    for (const [f, ex] of [
      ["peregrina", false],
      ["cernicala", true],
      ["caracara", false],
    ] as const)
      expect(per(f, ex).map((g) => g.fieldPm)).toEqual(
        was(f, ex).map((g) => Math.min(1500, Math.round(((g.fieldPm ?? 1000) * 1100) / 1000))),
      );
    // Peregrina's Exigente keeps its fields; Caracara's S46 is 950 (g2) × 1.1
    expect(per("peregrina", true)).toEqual(was("peregrina", true));
    expect(per("caracara", false).find((g) => g.turn === 46)?.fieldPm).toBe(1045);
  });
});

describe("a draft's scale on a goal with a field of its own (ADR-0048)", () => {
  it("moves both fields, and adds none where the goal has no leaner one", () => {
    const content = loadSeasonContent("v5");
    const drafts = {
      ...DRAFTS,
      "t-scale": { goals: { alcotana: { normalFieldScalePm: 1100 } } },
    };
    const goals = draftContent("v5+t-scale", content, drafts).getFalconess("alcotana").seasonGoals;
    expect(goals.map((g) => [g.fieldPm, g.leanFieldPm])).toEqual([
      [880, undefined],
      [869, undefined],
      [1045, undefined],
      [1023, 990],
      [1210, 1161],
    ]);
  });
});

describe("a draft's own tracks (ADR-0032)", () => {
  const ridge = loadSeasonContent("v5").getCourse("ridge");
  const mine = { ...ridge, version: ridge.version + 1, segments: ridge.segments.slice(0, 2) };
  const drafts = { ...DRAFTS, "t-ridge": { courses: { ridge: mine } } };

  it("races the draft's version of a track, and the ruleset's season track otherwise", () => {
    expect(courseFor("v5+t-ridge", "ridge", drafts)).toBe(mine);
    expect(courseFor("v5+t-ridge", "sprint", drafts)).toBe(
      loadSeasonContent("v5").getCourse("sprint"),
    );
    expect(courseFor("v5", "ridge", drafts)).toBe(ridge);
    expect(courseFor("v2", "ridge", drafts)).toBe(loadSeasonContent("v2").getCourse("ridge"));
  });
  it("puts it in the season content of the draft's jobs", () => {
    const idx = draftContent("v5+t-ridge", loadSeasonContent("v5"), drafts);
    expect(idx.getCourse("ridge")).toBe(mine);
    expect(idx.courses.get("ridge")).toBe(mine);
    expect(draftContent("v5", loadSeasonContent("v5"), drafts)).toBe(loadSeasonContent("v5"));
  });
  it("needs a track the ruleset already has", () => {
    const bad = { ...DRAFTS, "t-moon": { courses: { moon: { ...mine, id: "moon" } } } };
    expect(() => courseFor("v5+t-moon", "moon", bad)).toThrow(/unknown course/);
  });
});
