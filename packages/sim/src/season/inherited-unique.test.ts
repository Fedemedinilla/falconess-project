import { loadSeasonContent } from "@falconess/content";
import type { ActiveSkill, RunInput } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { RULESET_V3 } from "../rulesets/index.js";
import save from "./__fixtures__/inherited-unique-cernicala.json" with { type: "json" };
import { advanceSeason } from "./advance.js";
import type { SimContext } from "./context.js";
import { replaySeason } from "./replay.js";

/**
 * ADR-0020 §4 (owner 2026-12-04): a unique skill a box brought is learned in the workshop, and it
 * races as its inherited version, at 60 % of the original's effect (docs/formulas.md). The
 * owner's season: Cernícala learned Peregrina's `stoop-strike` (hint from Eleonora's box) at
 * week 44, and every action of week 47, a goal race, threw «unique to peregrina».
 */
const ctx: SimContext = { ruleset: RULESET_V3, content: loadSeasonContent("v3") };
const inputs = save.inputs as RunInput[];
const before = (): ReturnType<typeof replaySeason> => replaySeason(ctx, save.seed, inputs);

function active(id: string): ActiveSkill {
  const s = ctx.content.getSkill(id);
  if (s.kind !== "active") throw new Error(`${id} is not active`);
  return s;
}

describe("a unique skill learned from a box (ADR-0020 §4)", () => {
  it("the owner's season goes on: Cernícala trains Courage (risk flight) on her goal week", () => {
    const state = before();
    expect(() => advanceSeason(ctx, state, { kind: "train:risk-flight" })).not.toThrow();
  });

  it("she learns the inherited version, not Peregrina's own", () => {
    const state = before();
    expect(state.learnedSkills).toContain("stoop-strike-inherited");
    expect(state.learnedSkills).not.toContain("stoop-strike");
  });

  it("a state that already holds the original races with the inherited version", () => {
    const state = before();
    const old = {
      ...state,
      learnedSkills: state.learnedSkills.map((id) =>
        id === "stoop-strike-inherited" ? "stoop-strike" : id,
      ),
    };
    expect(() => advanceSeason(ctx, old, { kind: "train:risk-flight" })).not.toThrow();
    const a = advanceSeason(ctx, state, { kind: "train:risk-flight" });
    const b = advanceSeason(ctx, old, { kind: "train:risk-flight" });
    expect(b.raceResults).toEqual(a.raceResults);
  });

  it("each inherited version is its unique at 60 % of the effect, same trigger and length", () => {
    const variants = [...ctx.content.skills.values()].filter((s) => s.inheritOf !== undefined);
    expect(variants.map((s) => s.id).sort()).toEqual([
      "azure-glide-inherited",
      "chimango-rest-inherited",
      "hobby-dash-inherited",
      "kestrel-break-inherited",
      "lanner-snap-inherited",
      "long-tide-inherited",
      "mixed-arc-inherited",
      "scavenger-stride-inherited",
      "scavenger-stride-v5-inherited",
      "stoop-strike-inherited",
      "wind-hover-inherited",
      "wind-hover-v5-inherited",
    ]);
    const pm = (x: number): number => Math.round(x * 600) / 1000;
    for (const v of variants) {
      const inh = active(v.id);
      const og = active(v.inheritOf ?? "");
      expect(inh.uniqueTo).toBe(og.uniqueTo);
      expect(inh.trigger).toEqual(og.trigger);
      expect(inh.activationBase).toBe(og.activationBase);
      expect(inh.effect).toEqual({
        ...og.effect,
        speed: pm(og.effect.speed),
        accel: pm(og.effect.accel),
        energyRefund: Math.round((og.effect.energyRefund * 600) / 1000),
        heatCool: Math.round((og.effect.heatCool * 600) / 1000),
      });
    }
  });

  it("an inherited version is never learned by its own id", () => {
    const rich = { ...before(), skillPoints: 1000 };
    for (const skillId of ["wind-hover-inherited", "scavenger-stride-inherited"])
      expect(() =>
        advanceSeason(ctx, rich, { kind: "workshop:visit", ops: [{ op: "learn-skill", skillId }] }),
      ).toThrow(/is an inherited version/);
  });
});
