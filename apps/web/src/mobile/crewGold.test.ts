import type { SeasonState } from "@falconess/schema";
import { startSeason } from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { getContent, simContext } from "../content/load";
import { crewGold } from "./crewGold";

describe("crewGold: what a crew's bond teaches (F-10.7b, ADR-0028 §8)", () => {
  const v5 = simContext("v5");
  const s5 = (bond: number, learned: string[] = []): SeasonState => ({
    ...startSeason(v5, "crew-gold", {
      kind: "start",
      falconessId: "peregrina",
      hangar: ["shiden", "mule", "nimbus", "falke"],
      parents: [],
    }),
    bond: { koryu: bond },
    learnedSkills: learned,
  });
  const gold = getContent().getManufacturer("koryu").crew.bondGold ?? "";

  it("names the gold, and how far the bond is from teaching it", () => {
    expect(crewGold(v5, s5(60), "koryu")).toEqual({ gold, status: "bond", toGo: 40 });
  });
  it("taught at bond 100, learned once she bought it", () => {
    expect(crewGold(v5, s5(100), "koryu")).toEqual({ gold, status: "taught", toGo: 0 });
    expect(crewGold(v5, s5(100, [gold]), "koryu")?.status).toBe("learned");
  });
  it("nothing on a ruleset without the crews' golds (v4)", () => {
    const v4 = simContext("v4");
    const s = startSeason(v4, "crew-gold", {
      kind: "start",
      falconessId: "peregrina",
      hangar: ["shiden", "mule", "nimbus", "falke"],
      parents: [],
    });
    expect(crewGold(v4, s, "koryu")).toBeUndefined();
  });
});
