import { BlackBox } from "@falconess/schema";
import { RULESET_V3 } from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { getContent } from "../content/load";
import { gmBox } from "./boxes";

const ctx = { ruleset: RULESET_V3, content: getContent() };

describe("gmBox: a black box made to order (game-master build)", () => {
  it("is a valid v3 box with the stat, skills, unique and charges asked for", () => {
    const b = gmBox(ctx, {
      falconessId: "peregrina",
      grade: "S",
      stat: "agility",
      stars: 3,
      skills: [
        { id: "last-gasp", stars: 2 },
        { id: "clean-start", stars: 1 },
      ],
      unique: true,
      grandparents: 1,
      charges: 2,
      tag: "1",
    });
    expect(BlackBox.parse(b)).toEqual(b);
    expect(b.rulesetVersion).toBe(RULESET_V3.version);
    expect(b.factors.stat).toEqual({ stat: "agility", stars: 3 });
    expect(b.factors.skills).toEqual(["last-gasp", "clean-start"]);
    expect(b.factors.skillStars).toEqual([2, 1]);
    expect(b.factors.unique).toEqual({ skill: "stoop-strike", stars: 3 });
    expect(b.factors.distance?.letter).toBe("A");
    expect(b.ancestors).toHaveLength(1);
    expect(b.charges).toBe(2);
    expect(b.id.startsWith("gm-")).toBe(true);
  });

  it("carries her best position letter, and no unique or ancestors unless asked", () => {
    const b = gmBox(ctx, {
      falconessId: "caracara",
      grade: "B",
      stat: "stamina",
      stars: 1,
      skills: [],
      unique: false,
      grandparents: 0,
      charges: 1,
      tag: "2",
    });
    const f = ctx.content.getFalconess("caracara");
    expect(f.positionAptitude[b.factors.aptitude.key]).toBe(b.factors.aptitude.letter);
    expect(b.factors.unique).toBeUndefined();
    expect(b.ancestors).toEqual([]);
  });
});
