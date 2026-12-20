import type { SeasonState } from "@falconess/schema";
import {
  advanceSeason,
  learnCap,
  maxDurability,
  RULESET_V1,
  RULESET_V2,
  RULESET_V3,
  RULESET_V4,
  RULESET_V5,
  skillCost,
  startSeason,
  WorkshopError,
} from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { getContent } from "../../content/load";
import {
  durabilityOf,
  emptyPlan,
  learnableSkills,
  MAX_WORKSHOP_OPS,
  nextRerollCost,
  partOfType,
  planOps,
  planReport,
  rerollableFrames,
  skillGroups,
  withPart,
  workshopInput,
  workshopSkills,
} from "./workshop";

const ctx = { ruleset: RULESET_V1, content: getContent() };

function rich(): SeasonState {
  const s = startSeason(ctx, "workshop", {
    kind: "start",
    falconessId: "peregrina",
    hangar: ["shiden", "mule", "nimbus", "falke"],
    parents: [],
  });
  // resources a season would earn, so every op is affordable
  return {
    ...s,
    skillPoints: 400,
    wallet: { ...s.wallet, scrap: 500 },
    frameDurability: { ...s.frameDurability, mule: 50 },
  };
}

describe("workshop plan", () => {
  it("changes nothing until something is chosen", () => {
    const s = rich();
    expect(planOps(ctx, s, emptyPlan(s))).toEqual([]);
    const report = planReport(ctx, s, emptyPlan(s));
    expect(report.blocked).toBe(false);
    expect(report.after).toEqual(report.before);
  });

  it("orders the ops so the sim builds, repairs and learns on the planned frame", () => {
    const s = rich();
    let plan = { ...emptyPlan(s), frameId: "mule", repair: true };
    plan = withPart(ctx, plan, "turbine", "steinhaus-turbine");
    plan = withPart(ctx, plan, "firmware", "altair-firmware");
    plan = { ...plan, rerolls: ["mule", "mule"], learn: ["clean-start", "hill-lungs"] };
    const ops = planOps(ctx, s, plan);
    expect(ops.map((o) => o.op)).toEqual([
      "equip-frame",
      "install-part",
      "install-part",
      "reroll-quirks",
      "reroll-quirks",
      "repair",
      "learn-skill",
      "learn-skill",
    ]);
    const report = planReport(ctx, s, plan);
    expect(report.blocked).toBe(false);
    expect(report.rerollsFrame).toBe(true);
    expect(report.rerollCosts).toEqual([40, 80]);

    const next = advanceSeason(ctx, s, { kind: "workshop", ops });
    expect(next.equippedFrame).toBe("mule");
    expect([...next.installedParts].sort()).toEqual([...plan.parts].sort());
    expect(next.wallet.scrap).toBe(report.scrapLeft + scrapEarned(s, next));
    expect(next.skillPoints).toBe(report.skillPointsLeft);
    expect(next.learnedSkills).toHaveLength(report.learnedAfter);
    expect(learnCap(ctx, next)).toBe(report.cap);
    expect(next.frameDurability.mule).toBe(maxAfter(next));
    expect(nextRerollCost(ctx, s, plan)).toBe(120);
  });

  it("replaces a part of the same type and removes one with a single op", () => {
    const s = { ...rich(), installedParts: ["lumiere-turbine", "altair-battery"] };
    let plan = withPart(ctx, emptyPlan(s), "turbine", "steinhaus-turbine");
    plan = withPart(ctx, plan, "battery", undefined);
    expect(partOfType(ctx, plan.parts, "turbine")).toBe("steinhaus-turbine");
    expect(planOps(ctx, s, plan)).toEqual([
      { op: "remove-part", partId: "altair-battery" },
      { op: "install-part", partId: "steinhaus-turbine" },
    ]);
  });

  it("flags what the sim would refuse: no scrap, no points, over the cap, too many ops", () => {
    const s = rich();
    const poor = { ...s, wallet: { ...s.wallet, scrap: 30 }, skillPoints: 10 };
    expect(planReport(ctx, poor, { ...emptyPlan(poor), rerolls: ["mule"] }).blocked).toBe(true);
    expect(planReport(ctx, poor, { ...emptyPlan(poor), learn: ["clean-start"] }).blocked).toBe(
      true,
    );

    // seven skills on Altair's firmware (cap 7): removing it leaves them over the cap
    const learned = learnableSkills(ctx, s)
      .slice(0, 6)
      .map((k) => k.id);
    const full = {
      ...s,
      installedParts: ["altair-firmware"],
      learnedSkills: [...s.learnedSkills, ...learned],
    };
    expect(learnCap(ctx, full)).toBe(full.learnedSkills.length);
    const remove = withPart(ctx, emptyPlan(full), "firmware", undefined);
    const report = planReport(ctx, full, remove);
    expect(report.overCap).toBe(true);
    expect(report.blocked).toBe(true);
    expect(() =>
      advanceSeason(ctx, full, { kind: "workshop", ops: [...planOps(ctx, full, remove)] }),
    ).toThrow(WorkshopError);

    const many = {
      ...emptyPlan(s),
      rerolls: Array.from({ length: MAX_WORKSHOP_OPS + 1 }, () => "mule"),
    };
    expect(planReport(ctx, { ...s, wallet: { ...s.wallet, scrap: 99_999 } }, many).tooMany).toBe(
      true,
    );
  });

  it("lists learnable actives and rerollable frames from content", () => {
    const s = rich();
    const skills = learnableSkills(ctx, s);
    expect(skills.every((k) => k.kind === "active" && !s.learnedSkills.includes(k.id))).toBe(true);
    expect(skills.some((k) => k.uniqueTo !== undefined && k.uniqueTo !== "peregrina")).toBe(false);
    expect(skills.map((k) => k.cost)).toEqual([...skills.map((k) => k.cost)].sort((a, b) => a - b));
    expect(rerollableFrames(ctx, s)).toEqual(["mule"]);
    expect(durabilityOf(ctx, s, "mule")).toEqual({
      current: 50,
      max: maxDurability(ctx, s, "mule"),
    });
    const repair = planReport(ctx, s, { ...emptyPlan(s), frameId: "mule", repair: true });
    const repaired = advanceSeason(ctx, s, { kind: "workshop", ops: [...repair.ops] });
    expect(repaired.frameDurability.mule).toBe(repair.durability.max);
  });
});

/** Scrap a goal race paid in the same step (none on turn 1). */
function scrapEarned(before: SeasonState, after: SeasonState): number {
  return after.raceResults.length > before.raceResults.length
    ? (RULESET_V1.season.scrapByPlace[(after.raceResults.at(-1)?.place ?? 1) - 1] ?? 0)
    : 0;
}

function maxAfter(s: SeasonState): number {
  return durabilityOf(ctx, s, s.equippedFrame).max;
}

describe("workshopInput: the input a «Confirmar» sends", () => {
  const equip = { op: "equip-frame", frameId: "mule" } as const;
  const learn = { op: "learn-skill", skillId: "draft-tuck" } as const;
  const repair = { op: "repair" } as const;

  it("on v3 (ADR-0018) wings and skills go as a visit, which spends no week and carries no position", () => {
    expect(workshopInput(RULESET_V3, [equip, learn], "lead")).toEqual({
      kind: "workshop:visit",
      ops: [equip, learn],
    });
  });

  it("on v1 and v2 it is still the week's workshop, with the race's position", () => {
    for (const ruleset of [RULESET_V1, RULESET_V2]) {
      expect(workshopInput(ruleset, [equip], "lead")).toEqual({
        kind: "workshop",
        ops: [equip],
        position: "lead",
      });
      expect(workshopInput(ruleset, [equip], undefined)).toEqual({
        kind: "workshop",
        ops: [equip],
      });
    }
  });

  it("on v3 an op a visit does not take keeps the week's workshop", () => {
    expect(workshopInput(RULESET_V3, [equip, repair], undefined)).toEqual({
      kind: "workshop",
      ops: [equip, repair],
    });
  });
});

describe("the workshop's skills with what the boxes brought (ADR-0020)", () => {
  const v3 = { ruleset: RULESET_V3, content: getContent() };
  const start = (hints?: Record<string, number>) => {
    const s = startSeason(v3, "hints", {
      kind: "start",
      falconessId: "peregrina",
      hangar: ["shiden", "mule", "nimbus", "falke"],
      parents: [],
    });
    return hints === undefined ? s : { ...s, skillHints: hints };
  };

  it("lists each skill at the price she pays: a box's discount comes off", () => {
    const plain = learnableSkills(v3, start()).find((k) => k.id === "hill-lungs");
    const cheap = learnableSkills(v3, start({ "hill-lungs": 200 })).find(
      (k) => k.id === "hill-lungs",
    );
    expect(plain?.cost).toBe(getContent().getSkill("hill-lungs").cost);
    expect(cheap?.cost).toBe(Math.floor(((plain?.cost ?? 0) * 800) / 1000));
  });

  it("lists another Falconess's unique skill only when a box brought it", () => {
    expect(learnableSkills(v3, start()).some((k) => k.id === "wind-hover")).toBe(false);
    const u = learnableSkills(v3, start({ "wind-hover": 100 })).find((k) => k.id === "wind-hover");
    expect(u?.cost).toBeGreaterThan(0);
  });

  it("never lists an inherited version, and drops the unique once she learned it (ADR-0020 §4)", () => {
    const ids = (s: SeasonState) => learnableSkills(v3, s).map((k) => k.id);
    // Peregrina's own unique is hers; its inherited version is never offered, to her or anyone
    expect(ids(start({ "wind-hover": 100 })).filter((id) => id.endsWith("-inherited"))).toEqual([]);
    const learned = { ...start({ "wind-hover": 100 }), learnedSkills: ["wind-hover-inherited"] };
    expect(ids(learned)).not.toContain("wind-hover");
  });

  it("counts what the plan spends at those prices", () => {
    const s = { ...start({ "hill-lungs": 200 }), skillPoints: 500 };
    const r = planReport(v3, s, { ...emptyPlan(s), learn: ["hill-lungs"] });
    expect(r.skillPointsLeft).toBe(500 - skillCost(v3, s, "hill-lungs"));
    expect(skillCost(v3, s, "hill-lungs")).toBeLessThan(getContent().getSkill("hill-lungs").cost);
  });
});

describe("the v5 workshop only teaches skills (ADR-0028)", () => {
  const start = (ruleset: typeof RULESET_V5) =>
    startSeason({ ruleset, content: getContent() }, "v5", {
      kind: "start",
      falconessId: "peregrina",
      hangar: ["shiden", "mule", "nimbus", "falke"],
      parents: [],
    });

  it("never lists a retired skill; v4 still does", () => {
    const v5 = { ruleset: RULESET_V5, content: getContent() };
    const v4 = { ruleset: RULESET_V4, content: getContent() };
    const ids5 = learnableSkills(v5, start(RULESET_V5)).map((k) => k.id);
    const ids4 = learnableSkills(v4, start(RULESET_V4)).map((k) => k.id);
    // F-8b.2: the retired uniques are Cernícala's and Caracara's, never on Peregrina's list
    const retired = (RULESET_V5.workshop?.retiredSkills ?? []).filter(
      (id) => getContent().getSkill(id).uniqueTo === undefined,
    );
    // F-10.1: clean-start, which the v5 races as clean-start-v5
    expect(retired.length).toBe(6);
    for (const id of retired) {
      expect(ids5).not.toContain(id);
      expect(ids4).toContain(id);
    }
    // the rest of v4's list stays; what v5 adds are its own skills (ADR-0028 §7)
    expect(ids5.filter((id) => ids4.includes(id)).length).toBe(ids4.length - retired.length);
    for (const id of ids5.filter((id) => !ids4.includes(id)))
      expect(getContent().getSkill(id).rulesets, id).not.toContain("v4");
  });
});

describe("the v5 workshop shows her kit, the hints and the locked golds (F-10.7a, ADR-0028 §8)", () => {
  const v5 = { ruleset: RULESET_V5, content: getContent() };
  const v4 = { ruleset: RULESET_V4, content: getContent() };
  const start = (c: typeof v5, learned: string[] = [], hints?: Record<string, number>) => {
    const s = startSeason(c, "kit", {
      kind: "start",
      falconessId: "peregrina",
      hangar: ["shiden", "mule", "nimbus", "falke"],
      parents: [],
    });
    return {
      ...s,
      skillPoints: 1000,
      learnedSkills: [...s.learnedSkills, ...learned],
      skillHints: { ...s.skillHints, ...hints },
    };
  };

  it("never offers a gold without a hint: the sim would refuse it", () => {
    // lead-kick is not in Peregrina's kit (closer-kick, clean-start-v5), so its gold needs a hint
    const s = start(v5, ["lead-kick"]);
    expect(learnableSkills(v5, s).map((k) => k.id)).not.toContain("lead-kick-gold");
    expect(() =>
      advanceSeason(v5, s, {
        kind: "workshop",
        ops: [{ op: "learn-skill", skillId: "lead-kick-gold" }],
      }),
    ).toThrow(WorkshopError);
  });

  it("lists that gold locked, and open once a hint brought it", () => {
    const locked = workshopSkills(v5, start(v5, ["lead-kick"])).find(
      (k) => k.id === "lead-kick-gold",
    );
    expect(locked?.locked).toBe(true);
    const open = workshopSkills(v5, start(v5, ["lead-kick"], { "lead-kick-gold": 100 })).find(
      (k) => k.id === "lead-kick-gold",
    );
    expect(open?.locked).toBe(false);
    expect(
      learnableSkills(v5, start(v5, ["lead-kick"], { "lead-kick-gold": 100 })).map((k) => k.id),
    ).toContain("lead-kick-gold");
  });

  it("marks her kit's whites and golds, first on the list", () => {
    const list = workshopSkills(v5, start(v5, ["closer-kick"]));
    const kit = list.filter((k) => k.kit).map((k) => k.id);
    expect(kit.sort()).toEqual(["clean-start-v5", "closer-kick-gold"]);
    expect(list.findIndex((k) => !k.kit)).toBe(kit.length);
    expect(list.find((k) => k.id === "lead-kick")?.kit).toBe(false);
  });

  it("gives the price before the hint and the hint's share", () => {
    const s = start(v5);
    const white = workshopSkills(v5, s).find((k) => k.id === "closer-kick");
    // the kit's hint (kitHintPm) comes off the v5 price
    expect(white?.hintPm).toBe(RULESET_V5.workshop?.kit?.kitHintPm);
    expect(white?.listPrice).toBe(RULESET_V5.workshop?.skillPrices?.["closer-kick"]);
    expect(white?.cost).toBe(skillCost(v5, s, "closer-kick"));
    expect(white?.cost).toBeLessThan(white?.listPrice ?? 0);
  });

  it("changes nothing on v4: no kit, no lock, no hint shown", () => {
    const s = start(v4, [], { "hill-lungs": 200 });
    const list = workshopSkills(v4, s);
    expect(list.map((k) => k.id)).toEqual(learnableSkills(v4, s).map((k) => k.id));
    expect(list.some((k) => k.kit || k.locked || k.hintPm > 0)).toBe(false);
  });
});

describe("the v5 workshop's list by moment and fit (F-10.8, option A)", () => {
  const v5 = { ruleset: RULESET_V5, content: getContent() };
  const v4 = { ruleset: RULESET_V4, content: getContent() };
  const start = (c: typeof v5) => ({
    ...startSeason(c, "lista", {
      kind: "start",
      falconessId: "peregrina",
      hangar: ["shiden", "mule", "nimbus", "falke"],
      parents: [],
    }),
    skillPoints: 1000,
  });
  const groupsOf = (s: SeasonState) => skillGroups(v5, s) ?? [];
  const all = (groups: ReturnType<typeof groupsOf>) => groups.flatMap((g) => g.skills);

  it("groups every listed skill by its moment, in race order, with no empty group", () => {
    const s = start(v5);
    const groups = groupsOf(s);
    expect(groups.map((g) => g.phase)).toEqual(["start", "middle", "final", "any"]);
    expect(groups.every((g) => g.skills.length > 0)).toBe(true);
    for (const g of groups) for (const k of g.skills) expect(k.trigger.phase).toBe(g.phase);
    // the same skills as the flat list, none lost or added
    expect(
      all(groups)
        .map((k) => k.id)
        .sort(),
    ).toEqual(
      workshopSkills(v5, s)
        .map((k) => k.id)
        .sort(),
    );
  });

  it("reads the condition's letter from her season: Remate A fits, Pelotón E does not", () => {
    const s = start(v5);
    const by = new Map(all(groupsOf(s)).map((k) => [k.id, k]));
    expect(by.get("closer-kick")?.condition).toEqual({
      kind: "position",
      key: "closer",
      letter: "A",
    });
    expect(by.get("closer-kick")?.fit).toBe("good");
    expect(by.get("stalk-kick")?.fit).toBe("some");
    expect(by.get("pack-kick")?.fit).toBe("poor");
    expect(by.get("long-kick")?.condition).toEqual({ kind: "distance", key: "long", letter: "C" });
    expect(by.get("sprint-kick")?.fit).toBe("good");
    // a generic skill has no condition and always fits
    expect(by.get("curve-breath")?.condition).toBeUndefined();
    expect(by.get("curve-breath")?.fit).toBe("good");
    // a lifted letter in her season counts, not her sheet's
    const lifted = { ...s, positionAptitude: { ...s.positionAptitude, pack: "B" as const } };
    expect(all(groupsOf(lifted)).find((k) => k.id === "pack-kick")?.fit).toBe("good");
  });

  it("names each skill's effect", () => {
    const by = new Map(all(groupsOf(start(v5))).map((k) => [k.id, k]));
    expect(by.get("closer-kick")?.effectKind).toBe("speed");
    expect(by.get("lead-breath")?.effectKind).toBe("energy");
    expect(by.get("clean-start-v5")?.effectKind).toBe("accel");
  });

  it("puts in each moment what fits first, then her kit, then the price; locked golds last", () => {
    const order = { good: 0, some: 1, poor: 2 };
    for (const g of groupsOf({ ...start(v5), learnedSkills: ["lead-kick"] })) {
      const open = g.skills.filter((k) => !k.locked);
      expect(g.skills.slice(0, open.length)).toEqual(open);
      for (let i = 1; i < open.length; i++) {
        const a = open[i - 1];
        const b = open[i];
        if (a === undefined || b === undefined) continue;
        expect(order[a.fit] <= order[b.fit]).toBe(true);
        if (a.fit === b.fit) expect(Number(a.kit) >= Number(b.kit)).toBe(true);
        if (a.fit === b.fit && a.kit === b.kit) expect(a.cost <= b.cost).toBe(true);
      }
    }
  });

  it("is off on v4: the workshop keeps its flat list", () => {
    expect(skillGroups(v4, start(v4))).toBeUndefined();
  });
});
