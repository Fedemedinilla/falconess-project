import type { BlackBox, BoxAncestor, SeasonState } from "@falconess/schema";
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
  withRepertoire,
} from "@falconess/sim";
import { describe, expect, it } from "vitest";
import { getContent, simContext } from "../../content/load";
import {
  durabilityOf,
  emptyPlan,
  inheritedRows,
  learnableSkills,
  MAX_WORKSHOP_OPS,
  nextRerollCost,
  partOfType,
  planOps,
  planReport,
  rerollableFrames,
  rivalRows,
  skillGroups,
  taughtSkill,
  wideBonus,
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

describe("the v5 workshop of a season with her repertoire (ADR-0042)", () => {
  const v5 = simContext("v5");
  const mine = v5.content.getFalconess("peregrina").repertoire;
  if (mine === undefined) throw new Error("no repertoire");

  const factors = (skills: string[], unique?: string): BlackBox["factors"] => ({
    stat: { stat: "agility", stars: 3 },
    aptitude: { kind: "position", key: "stalk", letter: "A", stars: 1 },
    skills,
    skillStars: skills.map(() => 1),
    ...(unique === undefined ? {} : { unique: { skill: unique, stars: 1 } }),
    frameAffinity: "koryu",
  });
  const box = (
    falconessId: string,
    f: BlackBox["factors"],
    ancestors: BoxAncestor[] = [],
  ): BlackBox => ({
    id: `box-${falconessId}`,
    rulesetVersion: "v5",
    falconessId,
    grade: "A",
    factors: f,
    ancestors,
    seed: "x",
    inputsHash: "00",
  });
  const start = (parents: BlackBox[] = []): SeasonState => ({
    ...startSeason(
      v5,
      "repertorio",
      withRepertoire(v5, {
        kind: "start",
        falconessId: "peregrina",
        hangar: ["shiden", "mule", "nimbus", "falke"],
        parents,
      }),
    ),
    skillPoints: 1000,
  });
  const hers = (s: SeasonState) => (skillGroups(v5, s) ?? []).flatMap((g) => g.skills);
  const ids = (rows: readonly { id: string }[]) => rows.map((k) => k.id).sort();
  /** She learns `skillId` in the sim, as the screen's order does. */
  const learn = (s: SeasonState, skillId: string) =>
    advanceSeason(v5, s, { kind: "workshop:visit", ops: [{ op: "learn-skill", skillId }] });

  it("sells only her whites, less the one she knows, and the golds of the ones she has", () => {
    const s = start();
    const whites = mine.whites.filter((id) => id !== mine.knows).sort();
    expect(ids(hers(s))).toEqual(whites);
    expect(ids(workshopSkills(v5, s))).toEqual(whites);
    expect(ids(learnableSkills(v5, s))).toEqual(whites);
    const next = learn(s, "clean-start-v5");
    expect(ids(hers(next))).toContain("clean-start-gold");
    // nothing on the list is refused for not being hers
    for (const k of learnableSkills(v5, s)) expect(() => learn(s, k.id), k.id).not.toThrow();
  });

  it("marks the kit of her repertoire, not her sheet's", () => {
    const sheet = v5.content.getFalconess("peregrina").skillKit;
    expect(sheet).not.toEqual(mine.kit);
    const marked = workshopSkills(v5, start()).filter((k) => k.kit);
    expect(ids(marked)).toEqual([...mine.kit].sort());
    expect(marked.every((k) => k.hintPm > 0)).toBe(true);
  });

  it("has no inheritance without boxes, nor with boxes that brought only what is hers", () => {
    expect(inheritedRows(v5, start(), [])).toEqual([]);
    const parents = [box("caracara", factors(["lead-kick"]))];
    const s = start(parents);
    expect(inheritedRows(v5, s, parents)).toEqual([]);
    expect(hers(s).find((k) => k.id === "lead-kick")?.hintPm).toBeGreaterThan(0);
  });

  it("puts apart what the boxes opened, each with who brought it", () => {
    const parents = [
      box("caracara", factors(["pack-breath-gold"], "scavenger-stride-v5"), [
        { falconessId: "mixta", factors: factors(["stalk-kick"]) },
      ]),
      // her grandmother is the other box's Falconess, with the same gold: she is named once
      box("cernicala", factors(["stalk-kick"]), [
        { falconessId: "azora", factors: factors(["pack-breath-gold"]) },
        { falconessId: "caracara", factors: factors(["pack-breath-gold"]) },
      ]),
    ];
    const s = start(parents);
    const from = (st: SeasonState) =>
      Object.fromEntries(inheritedRows(v5, st, parents).map((k) => [k.id, k.from]));
    expect(from(s)).toEqual({
      // no box brought the white: its gold opened it, so it is from who brought the gold
      "pack-breath": ["caracara", "azora"],
      "scavenger-stride-v5": ["caracara"],
      // the mothers before the grandmothers
      "stalk-kick": ["cernicala", "mixta"],
    });
    // not among hers, and the sim sells every one
    for (const id of Object.keys(from(s))) {
      expect(ids(hers(s)), id).not.toContain(id);
      expect(() => learn(s, id), id).not.toThrow();
    }
    // the gold comes once she has its white, from the same boxes
    expect(from(learn(s, "pack-breath"))).toMatchObject({
      "pack-breath-gold": ["caracara", "azora"],
    });
    // another's unique is done once she learned its inherited version
    expect(from(learn(s, "scavenger-stride-v5"))).not.toHaveProperty("scavenger-stride-v5");
  });

  it("names a white's own bringer over its gold's, and nobody when the boxes do not say", () => {
    const parents = [
      box("caracara", factors(["pack-breath-gold"])),
      box("mixta", factors(["pack-breath"])),
    ];
    const s = start(parents);
    expect(inheritedRows(v5, s, parents).map((k) => k.from)).toEqual([["mixta"]]);
    expect(inheritedRows(v5, s, []).map((k) => k.from)).toEqual([[]]);
    // a box of a Falconess this content does not have
    const unknown = [box("nadie", factors(["pack-breath"]))];
    expect(inheritedRows(v5, s, unknown).map((k) => k.from)).toEqual([[]]);
  });

  describe("what a rival taught her (ADR-0053)", () => {
    /** The season after an optional race on week 9 whose rival taught `white`, opened as the sim does. */
    const taught = (s: SeasonState, white: string, opened: string[]): SeasonState => ({
      ...s,
      ...(opened.length === 0
        ? {}
        : { inheritedSkills: [...(s.inheritedSkills ?? []), ...opened] }),
      skillHints: { ...s.skillHints, [white]: 100, [`${white}-gold`]: 100 },
      raceResults: [
        ...s.raceResults,
        {
          turn: 9,
          courseId: "steps",
          place: 2,
          fieldSize: 8,
          position: "closer",
          timeTicks: 1000,
          frameId: s.equippedFrame,
          engine: "v1",
          optional: { stars: 2, points: 20, hint: white },
        },
      ],
    });

    it("goes apart from what the boxes brought, its gold too", () => {
      const parents = [box("mixta", factors(["stalk-kick"]))];
      const s = taught(start(parents), "pack-breath", ["pack-breath", "pack-breath-gold"]);
      expect(ids(rivalRows(v5, s, parents))).toEqual(["pack-breath"]);
      expect(ids(inheritedRows(v5, s, parents))).toEqual(["stalk-kick"]);
      expect(ids(hers(s))).not.toContain("pack-breath");
      const next = learn(s, "pack-breath");
      expect(ids(rivalRows(v5, next, parents))).toEqual(["pack-breath-gold"]);
    });

    it("leaves with the boxes what one of them brought too, and with hers what is hers", () => {
      const parents = [box("mixta", factors(["pack-breath"]))];
      const both = taught(start(parents), "pack-breath", []);
      expect(ids(rivalRows(v5, both, parents))).toEqual([]);
      expect(ids(inheritedRows(v5, both, parents))).toContain("pack-breath");
      const own = taught(start(), "clean-start-v5", []);
      expect(rivalRows(v5, own, [])).toEqual([]);
      expect(ids(hers(own))).toContain("clean-start-v5");
    });

    it("names the gold once she has the white", () => {
      const s = taught(start(), "pack-breath", ["pack-breath", "pack-breath-gold"]);
      expect(taughtSkill(v5, s, "pack-breath")).toBe("pack-breath");
      expect(taughtSkill(v5, learn(s, "pack-breath"), "pack-breath")).toBe("pack-breath-gold");
    });
  });

  it("says what a wide repertoire gives, only in a season with it (ADR-0054)", () => {
    const wide: SeasonState = { ...start(), wideRepertoire: true };
    expect(wideBonus(v5, start(), 12)).toBeUndefined();
    expect(wideBonus(v5, wide, 2)).toEqual({ bonusPm: 0, nextPm: 150, from: 6 });
    expect(wideBonus(v5, wide, 6)).toEqual({ bonusPm: 0, nextPm: 150, from: 6 });
    expect(wideBonus(v5, wide, 12)).toEqual({ bonusPm: 900, nextPm: 150, from: 6 });
    expect(wideBonus(v5, wide, 18)).toEqual({ bonusPm: 1800, nextPm: 0, from: 6 });
  });

  it("without the mark, content with repertoires lists what content without them does", () => {
    const plain = { ruleset: RULESET_V5, content: getContent() };
    const parents = [
      box("caracara", factors(["pack-breath-gold", "stalk-kick"], "scavenger-stride-v5")),
    ];
    for (const falconessId of v5.content.falconess.keys()) {
      const s: SeasonState = {
        ...startSeason(v5, "sin-marca", {
          kind: "start",
          falconessId,
          hangar: ["shiden", "mule", "nimbus", "falke"],
          parents: falconessId === "caracara" ? [] : parents,
        }),
        skillPoints: 1000,
      };
      expect(workshopSkills(v5, s).length, falconessId).toBeGreaterThanOrEqual(22);
      expect(workshopSkills(v5, s), falconessId).toEqual(workshopSkills(plain, s));
      expect(learnableSkills(v5, s), falconessId).toEqual(learnableSkills(plain, s));
      expect(skillGroups(v5, s), falconessId).toEqual(skillGroups(plain, s));
      // another's unique stays in its moment, as before
      expect(ids(hers(s)).includes("scavenger-stride-v5"), falconessId).toBe(
        falconessId !== "caracara",
      );
      expect(inheritedRows(v5, s, parents), falconessId).toEqual([]);
    }
  });
});
