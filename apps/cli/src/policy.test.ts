import { loadContent, loadSeasonContent } from "@falconess/content";
import {
  courseLength,
  type Position,
  type RunInput,
  type SeasonState,
  type StatName,
} from "@falconess/schema";
import {
  advanceSeason,
  bestLetterPosition,
  distanceOfLength,
  firesIn,
  flightOf,
  learnCap,
  RULESET_V1,
  RULESET_V2,
  RULESET_V3,
  RULESET_V4,
  RULESET_V5,
  type SimContext,
  STAT_ORDER,
  seasonGoalsOf,
  skillCost,
  startSeason,
  trainingRisk,
  withRepertoire,
} from "@falconess/sim";
import { describe, expect, it } from "vitest";
import {
  agilityOnlyBuild,
  attentivePolicy,
  buildTraining,
  carefulPolicy,
  intendedBuild,
  longestGoalDistance,
  lowestStatPolicy,
  needsRepair,
  REFERENCE_HANGAR,
  REST_AT_FATIGUE,
  referencePolicy,
  referencePolicyKind,
  STAMINA_FOR_DISTANCE,
  skillsToLearn,
  usefulGenericActives,
} from "./policy.js";

const ctx: SimContext = { ruleset: RULESET_V1, content: loadContent() };
const start = (falconessId: string) =>
  startSeason(ctx, "policy", {
    kind: "start",
    falconessId,
    hangar: [...REFERENCE_HANGAR],
    parents: [],
  });
const worn = (s: SeasonState, durability: number): SeasonState => ({
  ...s,
  frameDurability: { ...s.frameDurability, [s.equippedFrame]: durability },
});

describe("reference policy (R8: repair once durability persists)", () => {
  it("repairs below half of the equipped build's maximum, not at half", () => {
    const s = start("peregrina"); // shiden, durability 100
    expect(needsRepair(ctx, s)).toBe(false);
    expect(needsRepair(ctx, worn(s, 50))).toBe(false);
    expect(needsRepair(ctx, worn(s, 49))).toBe(true);
    expect(lowestStatPolicy(ctx, worn(s, 49))).toEqual({
      kind: "workshop",
      ops: [{ op: "repair" }],
    });
    // the maximum includes the rolled quirks of a Boneyard frame
    const mule = start("caracara");
    expect(mule.equippedFrame).toBe("mule");
    const max = mule.frameDurability.mule ?? 0;
    expect(needsRepair(ctx, worn(mule, Math.ceil(max / 2)))).toBe(false);
    expect(needsRepair(ctx, worn(mule, Math.ceil(max / 2) - 1))).toBe(true);
  });

  it("answers an event first, repairs before resting, rests when tired, else trains", () => {
    const s = start("cernicala");
    const tired = { ...s, fatigue: REST_AT_FATIGUE };
    expect(
      lowestStatPolicy(ctx, { ...worn(tired, 0), pendingEvent: { eventId: "x", turn: 1 } }),
    ).toEqual({ kind: "event:choose", option: 0 });
    expect(lowestStatPolicy(ctx, worn(tired, 0)).kind).toBe("workshop");
    expect(lowestStatPolicy(ctx, tired)).toEqual({ kind: "rest" });
    expect(lowestStatPolicy(ctx, s).kind).toMatch(/^train:/);
  });

  it("brings a worn frame back to full at the workshop", () => {
    const s = worn(start("peregrina"), 10);
    const input = lowestStatPolicy(ctx, s);
    const next = advanceSeason(ctx, s, input);
    expect(next.frameDurability[s.equippedFrame]).toBe(100);
  });
});

describe("reference policy: generic actives (ADR-0005 Pasada 2, decision 2)", () => {
  const withPoints = (s: SeasonState, skillPoints: number, turn = s.turn): SeasonState => ({
    ...s,
    skillPoints,
    turn,
  });

  it("learns the cheapest useful generic actives the points pay for, ties by id", () => {
    const s = start("peregrina");
    const costs = usefulGenericActives(ctx, s).map((k) => k.cost);
    expect(costs).toEqual([...costs].sort((a, b) => a - b));
    expect(skillsToLearn(ctx, withPoints(s, 59))).toEqual([]);
    expect(skillsToLearn(ctx, withPoints(s, 60))).toEqual(["clean-start"]);
    // iron-wings and pack-shadow both cost 70: id order
    expect(skillsToLearn(ctx, withPoints(s, 130))).toEqual(["clean-start", "iron-wings"]);
    expect(skillsToLearn(ctx, withPoints(s, 199))).toEqual(["clean-start", "iron-wings"]);
    expect(skillsToLearn(ctx, withPoints(s, 200))).toEqual([
      "clean-start",
      "iron-wings",
      "pack-shadow",
    ]);
    expect(lowestStatPolicy(ctx, withPoints(s, 130))).toEqual({
      kind: "workshop",
      ops: [
        { op: "learn-skill", skillId: "clean-start" },
        { op: "learn-skill", skillId: "iron-wings" },
      ],
    });
    const next = advanceSeason(ctx, withPoints(s, 130), lowestStatPolicy(ctx, withPoints(s, 130)));
    expect(next.learnedSkills).toEqual(["stoop-strike", "clean-start", "iron-wings"]);
    expect(next.skillPoints).toBe(0);
  });

  it("stops at the learn cap, the unique skill included", () => {
    const s = withPoints(start("cernicala"), 2000);
    const cap = learnCap(ctx, s);
    expect(skillsToLearn(ctx, s)).toHaveLength(cap - s.learnedSkills.length);
    const full = { ...s, learnedSkills: skillsToLearn(ctx, s).concat(s.learnedSkills) };
    expect(full.learnedSkills).toHaveLength(cap);
    expect(skillsToLearn(ctx, full)).toEqual([]);
    expect(lowestStatPolicy(ctx, full).kind).toMatch(/^train:/);
  });

  it("only counts a segment trigger when a goal course still ahead has that segment", () => {
    // Peregrina: T12 sprint, T24 ridge, T36 canyon, T46 ridge
    const ids = (turn: number) =>
      usefulGenericActives(ctx, withPoints(start("peregrina"), 0, turn)).map((k) => k.id);
    expect(ids(36)).toEqual(
      expect.arrayContaining(["water-skimmer", "canyon-sense", "hill-lungs"]),
    );
    expect(ids(36)).not.toContain("corner-carver"); // curves: only the T12 sprint
    expect(ids(1)).toContain("corner-carver");
    const late = ids(37); // only the T46 ridge is ahead
    expect(late).toContain("gravity-friend");
    expect(late).toContain("last-gasp");
    for (const id of ["water-skimmer", "canyon-sense", "hill-lungs", "corner-carver"])
      expect(late).not.toContain(id);
    expect(ids(47)).toEqual([]); // no goal race left
  });

  it("learns on the repair visit and before resting", () => {
    const s = withPoints(worn({ ...start("peregrina"), fatigue: REST_AT_FATIGUE }, 10), 60);
    expect(lowestStatPolicy(ctx, s)).toEqual({
      kind: "workshop",
      ops: [{ op: "repair" }, { op: "learn-skill", skillId: "clean-start" }],
    });
  });
});

describe("careful policy: the reference of ruleset v2 (ADR-0006 «Métrica 7»)", () => {
  const v2: SimContext = { ruleset: RULESET_V2, content: ctx.content };
  const fresh = startSeason(v2, "careful", {
    kind: "start",
    falconessId: "peregrina",
    hangar: [...REFERENCE_HANGAR],
    parents: [],
  });
  /** A state whose lowest stat is `low` (its training is the target), at this vigor and mood. */
  const where = (low: StatName, fatigue: number, mood: SeasonState["mood"]): SeasonState => ({
    ...fresh,
    stats: { ...fresh.stats, ...Object.fromEntries(STAT_ORDER.map((k) => [k, 300])), [low]: 200 },
    fatigue,
    mood,
  });

  it("trains the lowest stat while its failure chance is still 0", () => {
    expect(trainingRisk(RULESET_V2, 40, "train:agility").failPm).toBe(0);
    expect(carefulPolicy(v2, where("agility", 40, 1))).toEqual({ kind: "train:agility" });
    expect(carefulPolicy(v2, where("intelligence", 0, 2))).toEqual({ kind: "train:simulator" });
  });

  it("recovers once the chance rises: an outing when it brings the chance back to 0, else a rest", () => {
    expect(trainingRisk(RULESET_V2, 45, "train:stamina").failPm).toBeGreaterThan(0);
    // 45 − 20 = 25: the outing is enough, and mood is not at the top
    expect(carefulPolicy(v2, where("stamina", 45, 1))).toEqual({ kind: "outing" });
    // at the top of the mood scale the outing adds nothing: rest
    expect(carefulPolicy(v2, where("stamina", 45, 2))).toEqual({ kind: "rest" });
    // 70 − 20 = 50 still fails sometimes: rest
    expect(carefulPolicy(v2, where("stamina", 70, 0))).toEqual({ kind: "rest" });
  });

  it("judges a risk flight against its fixed chance, not against 0", () => {
    const fixed = trainingRisk(RULESET_V2, 0, "train:risk-flight").failPm;
    expect(fixed).toBeGreaterThan(0);
    expect(carefulPolicy(v2, where("courage", 40, 1))).toEqual({ kind: "train:risk-flight" });
    expect(trainingRisk(RULESET_V2, 50, "train:risk-flight").failPm).toBeGreaterThan(fixed);
    expect(carefulPolicy(v2, where("courage", 50, 2))).toEqual({ kind: "rest" });
  });

  it("goes out when mood is below +1, and answers events and repairs first", () => {
    expect(carefulPolicy(v2, where("agility", 0, 0))).toEqual({ kind: "outing" });
    expect(carefulPolicy(v2, where("agility", 0, 1))).toEqual({ kind: "train:agility" });
    expect(
      carefulPolicy(v2, { ...where("agility", 90, -2), pendingEvent: { eventId: "x", turn: 1 } }),
    ).toEqual({ kind: "event:choose", option: 0 });
    expect(carefulPolicy(v2, worn(where("agility", 90, -2), 0))).toEqual({
      kind: "workshop",
      ops: [{ op: "repair" }],
    });
  });

  it("is the reference of v2; v1 keeps the lowest-stat policy", () => {
    const tired = where("technique", 70, 0);
    expect(referencePolicy(v2, tired)).toEqual(carefulPolicy(v2, tired));
    const s1 = { ...start("cernicala"), fatigue: 70 };
    expect(referencePolicy(ctx, s1)).toEqual(lowestStatPolicy(ctx, s1));
    expect(referencePolicy(ctx, start("caracara"))).toEqual(
      lowestStatPolicy(ctx, start("caracara")),
    );
  });
});

describe("attentive policy: the human-like player (owner's feedback 2026-11-10)", () => {
  const v3: SimContext = { ruleset: RULESET_V3, content: ctx.content };
  const fresh = (falconessId: string) =>
    startSeason(v3, "attentive", {
      kind: "start",
      falconessId,
      hangar: [...REFERENCE_HANGAR],
      parents: [],
    });
  const at = (s: SeasonState, fatigue: number, mood: SeasonState["mood"]): SeasonState => ({
    ...s,
    fatigue,
    mood,
  });

  it("trains the stat furthest below its share of Agility, Agility when none is", () => {
    const build = { stamina: 800, technique: 500, courage: 400 };
    const stats = { agility: 500, stamina: 300, technique: 300, courage: 250, intelligence: 100 };
    expect(buildTraining(stats, build)).toBe("train:stamina");
    expect(buildTraining({ ...stats, stamina: 450 }, build)).toBe("train:agility");
    expect(buildTraining({ ...stats, stamina: 450, technique: 200 }, build)).toBe(
      "train:technique",
    );
    // the off-build never trains Stamina
    expect(buildTraining({ ...stats, stamina: 1 }, agilityOnlyBuild())).not.toBe("train:stamina");
  });

  it("builds Stamina for the longest goal still ahead", () => {
    const s = fresh("caracara");
    expect(longestGoalDistance(v3, s)).toBe("long");
    expect(intendedBuild(v3, s).stamina).toBe(STAMINA_FOR_DISTANCE.long);
    // after her last goal she keeps the last build; v1 has no distances
    expect(intendedBuild(v3, { ...s, turn: 48 }).stamina).toBeGreaterThan(0);
    expect(longestGoalDistance(ctx, start("caracara"))).toBeUndefined();
  });

  it("rests when tired, goes out when moody, uses the simulator on a tired week, else trains", () => {
    const s = fresh("peregrina");
    expect(trainingRisk(RULESET_V3, 70, "train:agility").failPm).toBeGreaterThanOrEqual(100);
    expect(attentivePolicy(v3, at(s, 70, 1)).kind).toBe("rest");
    expect(attentivePolicy(v3, at(s, 0, -1)).kind).toBe("outing");
    expect(attentivePolicy(v3, at(s, 50, 1)).kind).toBe("train:simulator");
    expect(attentivePolicy(v3, at(s, 0, 1)).kind).toMatch(/^train:(agility|stamina)$/);
  });

  it("runs a goal race in her best letter", () => {
    const s = fresh("cernicala");
    expect(bestLetterPosition(v3, s)).toBe("stalk");
    const goal = v3.content.getFalconess("cernicala").seasonGoals[0];
    const week = { ...at(s, 0, 1), turn: goal?.turn ?? 1 };
    expect(attentivePolicy(v3, week)).toMatchObject({ position: "stalk" });
  });

  it("is the reference of v3 (B4 of ADR-0010); v2 keeps the careful one", () => {
    const s = at(fresh("caracara"), 50, 1);
    expect(referencePolicy(v3, s)).toEqual(attentivePolicy(v3, s));
    expect(referencePolicyKind(RULESET_V3)).toBe("attentive");
    expect(referencePolicyKind(RULESET_V2)).toBe("careful");
    expect(referencePolicyKind(RULESET_V1)).toBe("lowest-stat");
  });

  it("plays a whole season", () => {
    let s = fresh("caracara");
    while (s.status === "active") s = advanceSeason(v3, s, attentivePolicy(v3, s));
    expect(s.status).toBe("ended");
  });
});

describe("workshop visit on v3 (ADR-0018)", () => {
  const v3: SimContext = { ruleset: RULESET_V3, content: ctx.content };
  const fresh = startSeason(v3, "visit", {
    kind: "start",
    falconessId: "peregrina",
    hangar: [...REFERENCE_HANGAR],
    parents: [],
  });
  const paid = { ...fresh, skillPoints: 60 };

  it("the careful player visits as soon as she can pay, then plays her week", () => {
    const visit = carefulPolicy(v3, paid);
    expect(visit).toEqual({
      kind: "workshop:visit",
      ops: [{ op: "learn-skill", skillId: "clean-start" }],
    });
    const after = advanceSeason(v3, paid, visit);
    expect(after.turn).toBe(paid.turn);
    expect(carefulPolicy(v3, after).kind).toMatch(/^(train:|rest|outing)/);
  });

  it("visits only when there is something to learn, and once per week", () => {
    expect(carefulPolicy(v3, fresh).kind).not.toBe("workshop:visit");
    const after = advanceSeason(v3, paid, carefulPolicy(v3, paid));
    // points for one more skill in the same week: the cap keeps her from visiting again
    const richer = { ...after, skillPoints: 1000 };
    expect(skillsToLearn(v3, richer).length).toBeGreaterThan(0);
    expect(carefulPolicy(v3, richer).kind).not.toBe("workshop:visit");
    expect(lowestStatPolicy(v3, richer).kind).not.toBe("workshop:visit");
  });

  it("keeps the week-long workshop on v2", () => {
    const v2: SimContext = { ruleset: RULESET_V2, content: ctx.content };
    const s = startSeason(v2, "visit", {
      kind: "start",
      falconessId: "peregrina",
      hangar: [...REFERENCE_HANGAR],
      parents: [],
    });
    expect(carefulPolicy(v2, { ...s, skillPoints: 60 })).toEqual({
      kind: "workshop",
      ops: [{ op: "learn-skill", skillId: "clean-start" }],
    });
  });

  it("plays whole v3 seasons that visit, never swap wings and end", () => {
    for (const policy of [carefulPolicy, attentivePolicy, lowestStatPolicy]) {
      let s = fresh;
      let visits = 0;
      for (let n = 0; s.status === "active"; n++) {
        expect(n, policy.name).toBeLessThan(500);
        const input = policy(v3, s);
        if (input.kind === "workshop:visit") {
          visits += 1;
          expect(input.ops.every((op) => op.op === "learn-skill")).toBe(true);
        }
        expect(input.kind, policy.name).not.toBe("workshop");
        s = advanceSeason(v3, s, input);
      }
      expect(visits, policy.name).toBeGreaterThan(0);
      expect(s.equippedFrame, policy.name).toBe(fresh.equippedFrame);
    }
  });
});

describe("attentive policy on v3: learns as soon as she can pay (ADR-0018)", () => {
  const v3: SimContext = { ruleset: RULESET_V3, content: ctx.content };
  const v2: SimContext = { ruleset: RULESET_V2, content: ctx.content };
  const begin = (c: SimContext) =>
    startSeason(c, "attentive-visit", {
      kind: "start",
      falconessId: "peregrina",
      hangar: [...REFERENCE_HANGAR],
      parents: [],
    });

  it("visits in the week she can first afford one skill, on a fresh or a tired week", () => {
    const s = { ...begin(v3), skillPoints: 60, mood: 1 as const };
    expect(skillsToLearn(v3, s)).toEqual(["clean-start"]); // one skill: below learnAtOnce
    for (const fatigue of [0, 50])
      expect(attentivePolicy(v3, { ...s, fatigue })).toEqual({
        kind: "workshop:visit",
        ops: [{ op: "learn-skill", skillId: "clean-start" }],
      });
  });

  it("keeps her simulator week: after the visit she plays the week she would have", () => {
    const tired = { ...begin(v3), fatigue: 50, mood: 1 as const };
    expect(attentivePolicy(v3, tired)).toEqual({ kind: "train:simulator" });
    const paid = { ...tired, skillPoints: 60 };
    const after = advanceSeason(v3, paid, attentivePolicy(v3, paid));
    expect(after.learnedSkills).toContain("clean-start");
    expect(attentivePolicy(v3, after)).toEqual({ kind: "train:simulator" });
  });

  it("v2 keeps learnAtOnce: one skill waits, two take the light week", () => {
    const s = { ...begin(v2), fatigue: 50, mood: 1 as const };
    expect(attentivePolicy(v2, { ...s, skillPoints: 60 }).kind).toBe("train:simulator");
    const two = { ...s, skillPoints: 1000 };
    expect(skillsToLearn(v2, two).length).toBeGreaterThanOrEqual(2);
    expect(attentivePolicy(v2, two).kind).toBe("workshop");
  });
});

describe("the reference policy and the v5 kits (F-8c, ADR-0028 §8)", () => {
  const v5: SimContext = { ruleset: RULESET_V5, content: loadSeasonContent("v5") };
  const v4: SimContext = { ruleset: RULESET_V4, content: loadSeasonContent("v4") };
  const fresh = (c: SimContext, falconessId: string, skillPoints = 0): SeasonState => ({
    ...startSeason(c, "policy-kit", {
      kind: "start",
      falconessId,
      hangar: [...REFERENCE_HANGAR],
      parents: [],
    }),
    skillPoints,
  });
  const isGold = (c: SimContext, id: string) => c.content.getSkill(id).upgradeOf !== undefined;

  it("learns her kit's hinted skills first, then the cheapest others", () => {
    const s = fresh(v5, "peregrina", 400);
    const kit = v5.content.getFalconess("peregrina").skillKit ?? [];
    const learn = skillsToLearn(v5, s);
    expect(learn.slice(0, kit.length).sort()).toEqual([...kit].sort());
    const hinted = (id: string) => s.skillHints?.[id] !== undefined;
    const order = usefulGenericActives(v5, s).map((k) => hinted(k.id));
    expect(order).toEqual([...order].sort((a, b) => Number(b) - Number(a)));
  });

  it("never offers a gold she has no hint for", () => {
    const s = fresh(v5, "lanaria", 3000);
    const learned = { ...s, learnedSkills: [...s.learnedSkills, "medium-kick", "lead-kick"] };
    const offered = usefulGenericActives(v5, learned).map((k) => k.id);
    expect(offered).not.toContain("medium-kick-gold");
    expect(offered).not.toContain("lead-kick-gold");
    const gold = offered.filter((id) => isGold(v5, id));
    expect(gold.every((id) => learned.skillHints?.[id] !== undefined)).toBe(true);
  });

  it("plays whole v5 seasons of the ten, buying only golds she may learn", () => {
    for (const id of v5.content.falconess.keys()) {
      let s = fresh(v5, id);
      for (let n = 0; s.status === "active"; n++) {
        expect(n, id).toBeLessThan(500);
        s = advanceSeason(v5, s, referencePolicy(v5, s));
      }
      for (const k of s.learnedSkills.filter((k) => isGold(v5, k)))
        expect(s.skillHints?.[k], `${id} ${k}`).toBeDefined();
    }
  });

  it("in the last goal's week she buys what she can pay instead of saving (F-10 D3)", () => {
    const f = fresh(v5, "peregrina");
    const last = Math.max(...v5.content.getFalconess("peregrina").seasonGoals.map((g) => g.turn));
    // a single hint, on her dearest white: it goes first and the cheaper ones wait behind it
    const whites = usefulGenericActives(v5, f).filter((k) => !isGold(v5, k.id));
    const dear = whites.reduce((a, k) => (k.cost > a.cost ? k : a));
    const s0 = { ...f, skillHints: { [dear.id]: 0 } };
    const offered = usefulGenericActives(v5, s0);
    const first = offered[0];
    const cheaper = offered.find((k) => first !== undefined && k.cost < first.cost);
    expect(first?.id, "the hinted skill first").toBe(dear.id);
    expect(cheaper, "a cheaper one behind it").toBeDefined();
    const pts = cheaper?.cost ?? 0;
    // before the last goal she saves for the first one (the cheaper one waits)
    expect(skillsToLearn(v5, { ...s0, skillPoints: pts, turn: last - 1 })).toEqual([]);
    // in its week nothing is left to save for: the cheaper one is bought
    const atLast = skillsToLearn(v5, { ...s0, skillPoints: pts, turn: last });
    expect(atLast).toContain(cheaper?.id);
    expect(atLast.reduce((n, id) => n + skillCost(v5, s0, id), 0)).toBeLessThanOrEqual(pts);
  });

  it("keeps saving in the v4's last goal week: the rule is the v5's", () => {
    const s0 = fresh(v4, "peregrina");
    const last = Math.max(...v4.content.getFalconess("peregrina").seasonGoals.map((g) => g.turn));
    const s = { ...s0, turn: last, skillPoints: 0 };
    expect(skillsToLearn(v4, s)).toEqual([]);
  });

  it("keeps the v4's cheapest-first order: no kit there", () => {
    const s = fresh(v4, "peregrina", 400);
    const costs = usefulGenericActives(v4, s).map((k) => k.cost);
    expect(costs).toEqual([...costs].sort((a, b) => a - b));
    expect(usefulGenericActives(v4, s).map((k) => k.cost)).toEqual(
      usefulGenericActives(v4, s).map((k) => skillCost(v4, s, k.id)),
    );
  });
});

describe("the reference policy in a season with a repertoire (ADR-0042)", () => {
  const v5: SimContext = { ruleset: RULESET_V5, content: loadSeasonContent("v5") };
  const F = flightOf(RULESET_V5);
  if (F === null) throw new Error("the v5 flies");
  const begin = (falconessId: string, mark: boolean, hangar = REFERENCE_HANGAR): SeasonState => {
    const start = { kind: "start" as const, falconessId, hangar: [...hangar], parents: [] };
    return startSeason(v5, "policy-rep", mark ? withRepertoire(v5, start) : start);
  };
  const ids = (s: SeasonState) => usefulGenericActives(v5, s).map((k) => k.id);
  /** Whether the race lets it in at one of her goals from `turn` on, in `position`. */
  const fires = (s: SeasonState, id: string, position: Position) => {
    const skill = v5.content.getSkill(id);
    return (
      skill.kind === "active" &&
      seasonGoalsOf(v5, s)
        .filter((g) => g.turn >= s.turn)
        .some((g) => {
          const course = v5.content.getCourse(g.courseId);
          const { segment } = skill.trigger;
          return (
            firesIn(skill.trigger, position, distanceOfLength(F, courseLength(course) * 1000)) &&
            (segment === undefined || course.segments.some((x) => x.type === segment))
          );
        })
    );
  };

  it("lists what her workshop teaches her that can still fire, and all of it", () => {
    for (const id of v5.content.falconess.keys()) {
      const s = begin(id, true);
      const whites = v5.content.getFalconess(id).repertoire?.whites ?? [];
      const position = bestLetterPosition(v5, s);
      const expected = whites.filter((w) => !s.learnedSkills.includes(w) && fires(s, w, position));
      expect(expected.length, id).toBeGreaterThan(0);
      // the golds of the whites she has not learned stay out, as before
      const listed = ids(s).filter((k) => v5.content.getSkill(k).upgradeOf === undefined);
      expect(listed.sort(), id).toEqual([...expected].sort());
    }
  });

  it("without the mark she lists what she always did, a skill of another position too", () => {
    const s = begin("peregrina", false);
    const listed = ids(s);
    // a stalk's, a lead's and a long distance's: none fires for a closer on her goals
    for (const id of ["stalk-breath", "lead-kick", "long-kick"]) {
      expect(fires(s, id, bestLetterPosition(v5, s)), id).toBe(false);
      expect(listed).toContain(id);
    }
    expect(ids(begin("peregrina", true))).not.toContain("lead-kick");
  });

  it("asks for the position the policy runs: her best letter, or her wings'", () => {
    // Peregrina is a closer; with gliding wings alone the players that name no position run her in front
    const s = { ...begin("peregrina", true, ["falke"]), skillPoints: 80 };
    const paid = (input: RunInput) =>
      input.kind === "workshop:visit"
        ? input.ops.flatMap((o) => (o.op === "learn-skill" ? [o.skillId] : []))
        : [];
    const hinted = { ...s, skillHints: { "lead-kick": 0 } };
    expect(paid(carefulPolicy(v5, hinted))).toEqual(["lead-kick"]);
    expect(paid(lowestStatPolicy(v5, hinted))).toEqual(["lead-kick"]);
    expect(paid(attentivePolicy(v5, hinted))).not.toContain("lead-kick");
  });

  it("plays whole seasons of the ten: every skill it pays for is hers and can still fire", () => {
    let paid = 0;
    for (const id of v5.content.falconess.keys()) {
      let s = begin(id, true);
      const whites = v5.content.getFalconess(id).repertoire?.whites ?? [];
      for (let n = 0; s.status === "active"; n++) {
        expect(n, id).toBeLessThan(500);
        const input = referencePolicy(v5, s);
        if (input.kind === "workshop:visit")
          for (const op of input.ops) {
            if (op.op !== "learn-skill") throw new Error("the policy only learns");
            paid++;
            const white = v5.content.getSkill(op.skillId).upgradeOf ?? op.skillId;
            expect(whites, `${id} ${op.skillId}`).toContain(white);
            expect(fires(s, op.skillId, bestLetterPosition(v5, s)), `${id} ${op.skillId}`).toBe(
              true,
            );
          }
        s = advanceSeason(v5, s, input);
      }
    }
    expect(paid).toBeGreaterThan(0);
  });
});
