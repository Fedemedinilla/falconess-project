import type { RunInput, SeasonState } from "@falconess/schema";
import { getRuleset, newSeason, withRepertoire } from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { seasonContext } from "./args.js";
import { crewTraining, intendedBuild, outingInput, REFERENCE_HANGAR } from "./policy.js";

/** ADR-0047: the reference player follows only the crews whose bond can grow. */
const ctx = seasonContext(getRuleset("v5"));
type Start = Extract<RunInput, { kind: "start" }>;
const begin = (extra: Partial<Start> = {}): SeasonState => ({
  ...newSeason(ctx, "pair", {
    ...withRepertoire(ctx, {
      kind: "start",
      falconessId: "peregrina",
      hangar: [...REFERENCE_HANGAR],
      parents: [],
    }),
    ...extra,
  }),
  mood: 0,
});
const PAIR = { companions: ["koryu", "steinhaus"] };

describe("the reference player with companions (ADR-0047)", () => {
  it("goes out with a companion, never with a crew whose bond stays at 0", () => {
    const bond = { koryu: 10, boneyard: 70, altair: 60, steinhaus: 20 };
    expect(outingInput(ctx, { ...begin(), bond })).toEqual({
      kind: "outing",
      manufacturer: "boneyard",
    });
    expect(outingInput(ctx, { ...begin(PAIR), bond })).toEqual({
      kind: "outing",
      manufacturer: "steinhaus",
    });
    // both in sintonía: an outing with nobody, as without companions once the four are
    expect(
      outingInput(ctx, { ...begin(PAIR), bond: { koryu: 80, steinhaus: 80, altair: 0 } }),
    ).toEqual({ kind: "outing" });
  });

  it("counts the bond as an investment only with a companion", () => {
    // Technique one crew ahead of her plan: worth it only while that bond can grow
    const at = (extra: Partial<Start>, crew: string, technique: number): SeasonState => {
      const s = begin(extra);
      return {
        ...s,
        stats: { ...s.stats, agility: 500, technique },
        bond: { ...s.bond, [crew]: 0 },
        crewPresence: { "train:technique": [crew] },
      };
    };
    const picks = (extra: Partial<Start>, crew: string) => {
      const s = at(extra, crew, 100);
      return crewTraining(ctx, s, intendedBuild(ctx, s), "train:stamina");
    };
    // a companion's 5 % and the 12 % for her bond beat the 10 % of the plan; the 5 % alone does not
    expect(picks({ companions: ["boneyard", "altair"] }, "boneyard")).toBe("train:technique");
    expect(picks({ companions: ["koryu", "altair"] }, "boneyard")).toBe("train:stamina");
  });
});
