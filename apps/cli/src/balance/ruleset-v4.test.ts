/**
 * ADR-0027: ruleset v4 is the draft `ux3-metas` adopted. Its constants are the draft's ruleset
 * and `calendars/v4.json` holds the draft's goals, so the guardrails measured on `v3+ux3-metas`
 * are the ones v4 plays. F-2 adds the own goals of Alcotana and Eleonora on top (`v4-metas-ae`).
 */
import { loadCalendar, loadSeasonContent } from "@falconess/content";
import { getRuleset, RULESET_V3, RULESET_V4 } from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { balanceRuleset, draftContent } from "./drafts.js";

describe("ruleset v4 (ADR-0027)", () => {
  it("is the draft v3+ux3-metas with its own version", () => {
    expect(getRuleset("v4")).toBe(RULESET_V4);
    expect(RULESET_V4).toEqual({ ...balanceRuleset("v3+ux3-metas"), version: "v4" });
  });

  it("leaves v3 without knobs", () => {
    expect("technique" in RULESET_V3).toBe(false);
    expect("letters" in RULESET_V3).toBe(false);
    expect("seasonKnobs" in RULESET_V3).toBe(false);
  });

  it("calendars/v4.json is v3's with the goals of v4-metas-ae (ux3-metas and F-2)", () => {
    const v3 = loadCalendar("v3");
    const v4 = loadCalendar("v4");
    expect(v4.rulesetVersion).toBe("v4");
    // everything but the goals and the measured track demands is v3's
    const rest = (c: typeof v3) => {
      const {
        id: _i,
        rulesetVersion: _r,
        goals: _g,
        exigenteGoals: _e,
        trackDemands: _t,
        ...o
      } = c;
      return o;
    };
    expect(rest(v4)).toEqual(rest(v3));
    const draft = draftContent("v3+v4-metas-ae", loadSeasonContent("v3"));
    const own = loadSeasonContent("v4");
    for (const f of Object.keys(v3.goals ?? {})) {
      expect(own.getFalconess(f).seasonGoals, f).toEqual(draft.getFalconess(f).seasonGoals);
      expect(own.getFalconess(f).exigenteGoals, f).toEqual(draft.getFalconess(f).exigenteGoals);
    }
  });
});
