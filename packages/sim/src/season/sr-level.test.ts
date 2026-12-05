import { loadSeasonContent } from "@falconess/content";
import { RunInput } from "@falconess/schema";
import { describe, expect, it } from "vitest";
import { RULESET_V3 } from "../rulesets/index.js";
import { advanceSeason } from "./advance.js";
import type { SimContext } from "./context.js";
import { newSeason } from "./kin.js";
import { replaySeason } from "./replay.js";
import { startSeason } from "./start.js";
import { trainingGain } from "./training.js";

/**
 * An SR's level in a season (ADR-0022 §4, owner 2026-12-03): the `start` input carries `srLevel`,
 * fixed for the whole season, and each level adds `srGrowthPm[level − 1]` ‰ to the growth of every
 * stat (docs/formulas.md, «Ganancia de entrenamiento»). Level 1, or none, adds nothing.
 */
const ctx: SimContext = { ruleset: RULESET_V3, content: loadSeasonContent("v3") };
const SR = "lanaria";
const SSR = "peregrina";

const start = (falconessId: string, srLevel?: number): Extract<RunInput, { kind: "start" }> => ({
  kind: "start",
  falconessId,
  hangar: ["shiden", "mule", "nimbus", "falke"],
  parents: [],
  difficulty: "normal",
  ...(srLevel === undefined ? {} : { srLevel }),
});

describe("start.srLevel (schema)", () => {
  it("accepts 1 to 5 and nothing else", () => {
    for (const l of [1, 2, 3, 4, 5]) expect(RunInput.safeParse(start(SR, l)).success).toBe(true);
    for (const l of [0, 6, 2.5]) expect(RunInput.safeParse(start(SR, l)).success).toBe(false);
  });
});

describe("srGrowthPm (content)", () => {
  it("is in the economy, one entry per SR level, starting at 0", () => {
    const levels = ctx.content.economy?.account?.levels;
    expect(levels?.srGrowthPm).toEqual([0, 10, 20, 30, 40]);
    expect(levels?.srGrowthPm?.length).toBe(levels?.srPoints.length);
  });
});

describe("the SR level in the season", () => {
  it("is kept in the state", () => {
    expect(startSeason(ctx, "srl", start(SR, 4)).srLevel).toBe(4);
    expect(startSeason(ctx, "srl", start(SR)).srLevel).toBeUndefined();
  });

  it("level 1 is byte for byte the season without a level, after training", () => {
    let one = startSeason(ctx, "srl", start(SR, 1));
    let none = startSeason(ctx, "srl", start(SR));
    for (const kind of [
      "train:agility",
      "train:stamina",
      "train:technique",
      "train:simulator",
    ] as const)
      for (let i = 0; i < 2; i++) {
        one = advanceSeason(ctx, one, { kind });
        none = advanceSeason(ctx, none, { kind });
      }
    expect(none.turn).toBe(9);
    const { srLevel: _, ...withOne } = one;
    expect(JSON.stringify(withOne)).toBe(JSON.stringify(none));
  });

  it("raises every training gain from level 1 to 5, and never lowers one", () => {
    const one = startSeason(ctx, "srl", start(SR, 1));
    const five = startSeason(ctx, "srl", start(SR, 5));
    let raised = 0;
    for (const kind of [
      "train:agility",
      "train:stamina",
      "train:technique",
      "train:simulator",
    ] as const)
      for (const stat of ["agility", "stamina", "technique", "courage", "intelligence"] as const) {
        const a = trainingGain(ctx, one, kind, stat);
        const b = trainingGain(ctx, five, kind, stat);
        expect(b).toBeGreaterThanOrEqual(a);
        if (b > a) raised++;
      }
    expect(raised).toBeGreaterThan(0);
  });

  it("a stored season with a level replays the same", () => {
    const inputs: RunInput[] = [start(SR, 5)];
    let s = startSeason(ctx, "srl-replay", start(SR, 5));
    for (let i = 0; i < 6; i++) {
      const input: RunInput = { kind: "train:agility" };
      inputs.push(input);
      s = advanceSeason(ctx, s, input);
    }
    expect(replaySeason(ctx, "srl-replay", inputs)).toEqual(s);
  });
});

describe("newSeason and the SR level", () => {
  it("accepts a level on an SR", () => {
    expect(newSeason(ctx, "srl", start(SR, 5)).srLevel).toBe(5);
  });

  it("rejects any level on an SSR, even 1", () => {
    expect(() => newSeason(ctx, "srl", start(SSR, 1))).toThrow(/srLevel/);
    expect(() => newSeason(ctx, "srl", start(SSR, 3))).toThrow(/srLevel/);
    expect(newSeason(ctx, "srl", start(SSR)).srLevel).toBeUndefined();
  });

  it("rejects a level the content's table does not have", () => {
    const short: SimContext = {
      ...ctx,
      content: {
        ...ctx.content,
        economy: ctx.content.economy && {
          ...ctx.content.economy,
          account: ctx.content.economy.account && {
            ...ctx.content.economy.account,
            levels: { srPoints: [0, 2, 5], ssrExtraCopies: [1], srGrowthPm: [0, 10, 20] },
          },
        },
      },
    };
    expect(newSeason(short, "srl", start(SR, 3)).srLevel).toBe(3);
    expect(() => newSeason(short, "srl", start(SR, 4))).toThrow(/srLevel/);
  });

  it("without the table, takes level 1 (it adds nothing) and rejects the rest", () => {
    const bare: SimContext = { ...ctx, content: { ...ctx.content, economy: undefined } };
    expect(newSeason(bare, "srl", start(SR, 1)).srLevel).toBe(1);
    expect(() => newSeason(bare, "srl", start(SR, 2))).toThrow(/srLevel/);
  });
});
