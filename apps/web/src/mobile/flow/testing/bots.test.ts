import { loadSeasonContent } from "@falconess/content";
import type { SeasonState } from "@falconess/schema";
import {
  RULESET_V4,
  RULESET_V5,
  type Ruleset,
  type SimContext,
  skillCost,
  startSeason,
} from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { cheapestSkill } from "./bots";

const season = (ruleset: Ruleset): [SimContext, SeasonState] => {
  const ctx: SimContext = { ruleset, content: loadSeasonContent(ruleset.version) };
  const s = startSeason(ctx, "bots", {
    kind: "start",
    falconessId: "peregrina",
    hangar: ["shiden", "mule", "nimbus", "falke"],
    parents: [],
  });
  return [ctx, s];
};

/** The skills the bot may pick: active, not learned, and no other Falconess's unique. */
const candidates = (ctx: SimContext, s: SeasonState) =>
  [...ctx.content.skills.values()].filter(
    (k) =>
      k.kind === "active" &&
      !s.learnedSkills.includes(k.id) &&
      (k.uniqueTo === undefined || k.uniqueTo === s.falconessId),
  );

describe("cheapestSkill: the walks' bot buys at the workshop's price (F-10.4)", () => {
  it("on v5 it picks the cheapest by what learning costs her, which is not the JSON's cheapest", () => {
    const [ctx, start] = season(RULESET_V5);
    // past her own unique (free) and Salida limpia (60 both ways), the kit's whites are cheaper
    const learned = ["stoop-strike", "stoop-strike-inherited", "clean-start"];
    const s = { ...start, learnedSkills: [...start.learnedSkills, ...learned] };
    const all = candidates(ctx, s);
    const priced = Math.min(...all.map((k) => skillCost(ctx, s, k.id)));
    const listed = Math.min(...all.map((k) => k.cost));
    const id = cheapestSkill(ctx, s);
    expect(id).toBeDefined();
    expect(skillCost(ctx, s, id ?? "")).toBe(priced);
    // the price table moves the cheapest: by the JSON the bot would pick another skill
    const byJson = all.find((k) => k.cost === listed);
    expect(byJson && skillCost(ctx, s, byJson.id)).not.toBe(priced);
  });

  it("on v4, with no price table, it still picks the JSON's cheapest", () => {
    const [ctx, s] = season(RULESET_V4);
    const id = cheapestSkill(ctx, s);
    expect(ctx.content.getSkill(id ?? "").cost).toBe(
      Math.min(...candidates(ctx, s).map((k) => k.cost)),
    );
  });
});
