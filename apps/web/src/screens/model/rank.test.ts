import type { BlackBox } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { RANK_RECOMMENDED_STARS, rankRecommendation } from "./rank";

const box = (stars: 1 | 2 | 3): BlackBox => ({
  id: `b${stars}`,
  rulesetVersion: "v3",
  falconessId: "peregrina",
  grade: "A",
  factors: {
    stat: { stat: "agility", stars },
    aptitude: { kind: "position", key: "closer", letter: "A", stars: 1 },
    skills: [],
    frameAffinity: "altair",
  },
  seed: "s",
  inputsHash: "0",
});

describe("the rank-1200 recommendation (temporada-de-farmeo §3)", () => {
  it("asks each Falconess for the boxes that pass Exigente half the time, measured", () => {
    expect(RANK_RECOMMENDED_STARS).toEqual({ peregrina: 1, cernicala: 2, caracara: 3 });
  });

  it("is met with two parents at or above her stars, and says what the player has", () => {
    expect(rankRecommendation("cernicala", [box(2), box(3)])).toEqual({
      stars: 2,
      have: [2, 3],
      met: true,
    });
    expect(rankRecommendation("cernicala", [box(2), box(1)]).met).toBe(false);
    expect(rankRecommendation("cernicala", [box(3)]).met).toBe(false);
    expect(rankRecommendation("peregrina", []).met).toBe(false);
  });

  it("never blocks: it is advice, for a Falconess the table does not know too", () => {
    expect(rankRecommendation("nueva", [box(1), box(1)])).toEqual({
      stars: 3,
      have: [1, 1],
      met: false,
    });
  });
});
