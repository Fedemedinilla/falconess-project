import type { RunInput, SeasonState } from "@falconess/schema";
import { advanceSeason, startSeason } from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { simContext } from "../content/load";
import { weekFx } from "./weekFx";

const ctx = simContext("v3");
const start: Extract<RunInput, { kind: "start" }> = {
  kind: "start",
  falconessId: "peregrina",
  hangar: ["shiden", "mule", "nimbus", "falke"],
  parents: [],
};

describe("weekFx (owner 2026-11-13)", () => {
  it("a rest shows how she slept, and a mood change shows its direction", () => {
    for (let i = 0; i < 20; i++) {
      const before: SeasonState = startSeason(ctx, `fx-${i}`, start);
      const after = advanceSeason(ctx, before, { kind: "rest" });
      const fx = weekFx({ before, input: { kind: "rest" }, after });
      expect(fx.filter((e) => e.kind.startsWith("sleep-"))).toHaveLength(1);
      const mood = after.mood - before.mood;
      expect(fx.some((e) => e.kind === "mood-up")).toBe(mood > 0);
      expect(fx.some((e) => e.kind === "mood-down")).toBe(mood < 0);
    }
  });
  it("a training that injures her shows the injury, in blue", () => {
    let found = false;
    for (let i = 0; i < 300 && !found; i++) {
      let s: SeasonState = startSeason(ctx, `fx-inj-${i}`, start);
      for (let w = 0; w < 6 && !found; w++) {
        const before = s;
        s = advanceSeason(ctx, s, { kind: "train:agility" });
        const fx = weekFx({ before, input: { kind: "train:agility" }, after: s });
        const injury = fx.find((e) => e.kind === "injury");
        if (s.injuryTurns > before.injuryTurns) {
          expect(injury?.good).toBe(false);
          found = true;
        }
        if (s.pendingEvent || s.status !== "active") break;
      }
    }
    expect(found).toBe(true);
  });
  it("a race shows the skill points it paid; a bond and a learned skill show too", () => {
    const before: SeasonState = startSeason(ctx, "fx-misc", start);
    const raced: SeasonState = {
      ...before,
      raceResults: [
        {
          courseId: "sprint",
          turn: 1,
          place: 2,
          fieldSize: 8,
          timeTicks: 900,
          frameId: before.equippedFrame,
          position: "closer",
          engine: "v1",
        },
      ],
      bond: { ...before.bond, koryu: (before.bond.koryu ?? 0) + 5 },
      learnedSkills: [...before.learnedSkills, "last-gasp", "hill-lungs"],
    };
    const fx = weekFx({ before, input: { kind: "rest" }, after: raced }, ctx.ruleset);
    expect(fx.find((e) => e.kind === "points")?.amount).toBe(
      ctx.ruleset.season.skillPointsByPlace?.[1],
    );
    expect(fx.find((e) => e.kind === "bond")?.crews).toEqual(["koryu"]);
    expect(fx.find((e) => e.kind === "skills")?.skills).toEqual(["last-gasp", "hill-lungs"]);
  });
});

describe("weekFx of an injured week (O2, F4)", () => {
  it("an injured training and an injured rest both show «RECUPERACIÓN», plus any mood change", () => {
    for (const input of [{ kind: "train:agility" }, { kind: "rest" }] as const)
      for (let i = 0; i < 10; i++) {
        const before: SeasonState = { ...startSeason(ctx, `fx-rec-${i}`, start), injuryTurns: 1 };
        const after = advanceSeason(ctx, before, input);
        expect(after.log.at(-1)?.notes).toContain("log.injured");
        const fx = weekFx({ before, input, after }, ctx.ruleset);
        const mood = after.mood - before.mood;
        expect(fx.map((e) => e.kind)).toEqual([
          "recovery",
          ...(mood > 0 ? ["mood-up"] : mood < 0 ? ["mood-down"] : []),
        ]);
        // the injury stamp's tone: she lost the week to it
        expect(fx[0]?.good).toBe(false);
      }
  });
  it("on a race week the recovery is the action's part, not the race's", () => {
    const before: SeasonState = { ...startSeason(ctx, "fx-rec-race", start), injuryTurns: 1 };
    const after = advanceSeason(ctx, before, { kind: "rest" });
    const step = { before, input: { kind: "rest" } as RunInput, after };
    expect(weekFx(step, ctx.ruleset, "action").map((e) => e.kind)).toEqual(["recovery"]);
    expect(weekFx(step, ctx.ruleset, "race").some((e) => e.kind === "recovery")).toBe(false);
  });
});

describe("weekFx parts of a race week (owner 2026-11-13)", () => {
  it("the action's part has no race effects, the race's only the mood and the points", () => {
    const before: SeasonState = startSeason(ctx, "fx-part", start);
    const after: SeasonState = {
      ...before,
      mood: before.mood + 1,
      learnedSkills: [...before.learnedSkills, "second-wind"],
    };
    const step = { before, input: { kind: "workshop", ops: [] } as RunInput, after };
    expect(weekFx(step, undefined, "action").map((e) => e.kind)).toEqual(["skills"]);
    expect(weekFx(step, undefined, "race").map((e) => e.kind)).toEqual(["mood-up"]);
    expect(weekFx(step).map((e) => e.kind)).toEqual(["mood-up", "skills"]);
  });
});

describe("weekFx sintonía (ADR-0016)", () => {
  it("a crew that reaches bond 80 this week shows «¡SINTONÍA!», once", () => {
    const before: SeasonState = { ...startSeason(ctx, "fx-sync", start), bond: { koryu: 70 } };
    const after: SeasonState = { ...before, bond: { koryu: 84 } };
    const input = { kind: "outing", manufacturer: "koryu" } as RunInput;
    const fx = weekFx({ before, input, after }, ctx.ruleset);
    expect(fx.find((e) => e.kind === "sync")?.crews).toEqual(["koryu"]);
    const again = weekFx(
      { before: after, input, after: { ...after, bond: { koryu: 94 } } },
      ctx.ruleset,
    );
    expect(again.some((e) => e.kind === "sync")).toBe(false);
  });
});

describe("weekFx: a crew's gold at bond 100 (F-10.7b, ADR-0028 §8)", () => {
  const v5 = simContext("v5");
  const at = (bond: number, learned: string[] = []): SeasonState => ({
    ...startSeason(v5, "fx-gold", start),
    bond: { koryu: bond },
    learnedSkills: learned,
  });
  const outing = { kind: "outing", manufacturer: "koryu" } as RunInput;

  it("the week her bond with a crew reaches 100 shows the gold it taught, once", () => {
    const fx = weekFx(
      { before: at(90), input: outing, after: at(100) },
      v5.ruleset,
      "all",
      v5.content,
    );
    const gold = fx.find((e) => e.kind === "bond-gold");
    expect(gold?.crews).toEqual(["koryu"]);
    expect(gold?.skills).toEqual([v5.content.getManufacturer("koryu").crew.bondGold]);
    const again = weekFx(
      { before: at(100), input: outing, after: at(100) },
      v5.ruleset,
      "all",
      v5.content,
    );
    expect(again.some((e) => e.kind === "bond-gold")).toBe(false);
  });

  it("shows nothing when she already learned that gold, nor after a training's own bonds hide", () => {
    const gold = v5.content.getManufacturer("koryu").crew.bondGold ?? "";
    const fx = weekFx(
      { before: at(90, [gold]), input: outing, after: at(100, [gold]) },
      v5.ruleset,
      "all",
      v5.content,
    );
    expect(fx.some((e) => e.kind === "bond-gold")).toBe(false);
    // a training's bonds show on its own result, but the gold is a milestone: it shows
    const train = { kind: "train:agility" } as RunInput;
    const trained = weekFx(
      { before: at(90), input: train, after: at(100) },
      v5.ruleset,
      "all",
      v5.content,
    );
    expect(trained.some((e) => e.kind === "bond-gold")).toBe(true);
  });

  it("never on a ruleset without the crews' golds (v3)", () => {
    const before: SeasonState = { ...startSeason(ctx, "fx-gold3", start), bond: { koryu: 90 } };
    const after: SeasonState = { ...before, bond: { koryu: 100 } };
    const fx = weekFx({ before, input: outing, after }, ctx.ruleset, "all", ctx.content);
    expect(fx.some((e) => e.kind === "bond-gold")).toBe(false);
  });
});
